import type Phaser from 'phaser';
import type * as T from 'three';
import { eraIndex, type EraId, type EraTheme } from '../config/eras';

/**
 * The base in a level as a live 3D model (art/bastion, one GLB per era), drawn
 * with three.js into its own canvas and shown in Phaser as a texture. Flags
 * wave, fires flicker and smoke; the model flashes and shakes on a hit and
 * smokes, then burns as the base loses health.
 */

type Three = typeof import('three');

/** Eras with their own model; later eras use the last one. */
const MODEL_ERAS: readonly EraId[] = ['stone', 'bronze', 'medieval'];
/** Game pixels per metre of the model. */
const PX_PER_M = 15;
/** Size of the window around the model, game pixels: room for smoke and shadow. */
const VIEW_W = 300;
const VIEW_H = 320;
const ELEVATION = (52 * Math.PI) / 180;
/** Turns the gate a little towards the viewer so two sides of the bastion show (3/4 view). */
const YAW_TO_VIEWER = 0.5;
const FPS = 30;
/**
 * Look of the bastion. realistic: textured PBR; lowpoly: flat-shaded faces;
 * toon: three-step cel shading with dark outlines. The GLB is exported in the
 * matching style by art/bastion/bastion.py.
 */
const STYLE = 'realistic' as 'realistic' | 'lowpoly' | 'toon';

export function modelEra(era: EraId): EraId {
  return [...MODEL_ERAS].reverse().find((e) => eraIndex(e) <= eraIndex(era)) ?? MODEL_ERAS[0]!;
}

/** Yaw of the model so its gate faces against the direction the path arrives in (screen dx, dy). */
export function gateYaw(dx: number, dy: number): number {
  return Math.atan2(-dx, -dy) + Math.sign(dx || 1) * YAW_TO_VIEWER;
}

let runtime: Promise<{ THREE: Three; load: (url: string) => Promise<T.Group>; renderer: T.WebGLRenderer }> | undefined;

function getRuntime() {
  runtime ??= (async () => {
    const [THREE, { GLTFLoader }] = await Promise.all([import('three'), import('three/examples/jsm/loaders/GLTFLoader.js')]);
    // One renderer for every level: browsers allow only a few WebGL contexts.
    // Premultiplied output (three's blending), which is what drawImage expects.
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const loader = new GLTFLoader();
    return { THREE, renderer, load: async (url: string) => (await loader.loadAsync(url)).scene };
  })();
  runtime.catch(() => (runtime = undefined));
  return runtime;
}

interface Particle {
  sprite: T.Sprite;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  max: number;
  size0: number;
  size1: number;
  alpha: number;
}

type EmitterKind = 'smoke' | 'darkSmoke' | 'ember' | 'flame';

interface Emitter {
  at: T.Vector3;
  kind: EmitterKind;
  rate: number;
  carry: number;
}

interface Flag {
  position: T.BufferAttribute;
  base: Float32Array;
  normal: T.BufferAttribute;
  uv: T.BufferAttribute;
  amp: number;
  phase: number;
}

interface Fire {
  meshes: T.Object3D[];
  light: T.PointLight;
  base: number;
  phase: number;
}

export class Bastion3D {
  /** Offset of the image centre from the gate, game pixels; place the container there. */
  readonly offset: { x: number; y: number };
  /** Screen extent of the model around the gate, game pixels (left/top negative). */
  readonly bounds: { left: number; right: number; top: number; bottom: number };
  readonly image: Phaser.GameObjects.Image;

  private readonly world: T.Scene;
  private readonly camera: T.OrthographicCamera;
  private readonly model: T.Group;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly texture: Phaser.Textures.CanvasTexture;
  private readonly flags: Flag[] = [];
  private readonly fires: Fire[] = [];
  private readonly emitters: Emitter[] = [];
  private readonly damageEmitters: Emitter[] = [];
  private readonly particles: Particle[] = [];
  private readonly pool: T.Sprite[] = [];
  private readonly flashMaterials: { emissive: T.Color }[] = [];
  private readonly roofPoints: T.Vector3[];
  private readonly puff: T.Texture;
  private time = 0;
  private sinceFrame = 1;
  private flash = 0;
  private shake = 0;
  private stage = 0;

  /** (dx, dy): direction the path arrives in; `theme`: map colours the ground blends into. */
  static async create(scene: Phaser.Scene, era: EraId, dx: number, dy: number, theme: EraTheme): Promise<Bastion3D> {
    const rt = await getRuntime();
    const model = await rt.load(`models/bastion-${modelEra(era)}.glb`);
    return new Bastion3D(scene, theme, gateYaw(dx, dy), rt.THREE, rt.renderer, model);
  }

  private constructor(
    private readonly scene: Phaser.Scene,
    theme: EraTheme,
    yaw: number,
    private readonly THREE: Three,
    private readonly renderer: T.WebGLRenderer,
    model: T.Group,
  ) {
    this.world = new THREE.Scene();
    this.model = model;
    model.rotation.y = yaw;
    this.world.add(model);
    this.puff = this.puffTexture();

    this.prepareModel();
    model.updateMatrixWorld(true);
    for (const e of this.emitters) model.localToWorld(e.at);
    const box = new THREE.Box3().setFromObject(model);
    const target = box.getCenter(new THREE.Vector3());
    const radius = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2;

    // Light from the top left of the screen, shadows to the bottom right (DESIGN.md 7.1).
    this.world.add(new THREE.HemisphereLight(0xe6eeff, theme.grass, 1.6));
    const sun = new THREE.DirectionalLight(0xfff0d8, 3.2);
    sun.position.set(target.x - 8, 14, target.z - 6);
    sun.target.position.copy(target);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const s = radius + 4;
    Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 50 });
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.03;
    this.world.add(sun, sun.target);
    const fill = new THREE.DirectionalLight(0xbfd4ff, 0.6);
    fill.position.set(target.x + 6, 4, target.z + 8);
    this.world.add(fill);

    this.addGround(target, radius, theme.pathEdge);

    this.camera = new THREE.OrthographicCamera(
      -VIEW_W / 2 / PX_PER_M,
      VIEW_W / 2 / PX_PER_M,
      VIEW_H / 2 / PX_PER_M,
      -VIEW_H / 2 / PX_PER_M,
      0.1,
      200,
    );
    // Aim a little above the centre: smoke rises out of the top of the window.
    const aim = target.clone().add(new THREE.Vector3(0, 0.6, 0));
    this.camera.position.copy(aim).add(new THREE.Vector3(0, Math.sin(ELEVATION), Math.cos(ELEVATION)).multiplyScalar(60));
    this.camera.lookAt(aim);
    this.camera.updateMatrixWorld();
    // Where the gate (world origin) lands relative to the window centre.
    const toScreen = (v: T.Vector3) => {
      const p = v.clone().project(this.camera);
      return { x: (p.x * VIEW_W) / 2, y: (-p.y * VIEW_H) / 2 };
    };
    const gate = toScreen(new THREE.Vector3());
    this.offset = { x: -gate.x, y: -gate.y };
    const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
      toScreen(new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z)),
    );
    this.bounds = {
      left: Math.min(...corners.map((c) => c.x)) - gate.x,
      right: Math.max(...corners.map((c) => c.x)) - gate.x,
      top: Math.min(...corners.map((c) => c.y)) - gate.y,
      bottom: Math.max(...corners.map((c) => c.y)) - gate.y,
    };

    this.roofPoints = this.findRoofPoints();

    const zoom = scene.cameras.main.zoom;
    this.canvas = document.createElement('canvas');
    this.canvas.width = Math.round(VIEW_W * zoom);
    this.canvas.height = Math.round(VIEW_H * zoom);
    this.ctx = this.canvas.getContext('2d')!;
    const key = `bastion3d-${Math.random().toString(36).slice(2)}`;
    this.texture = scene.textures.addCanvas(key, this.canvas)!;
    this.image = scene.add.image(0, 0, key).setScale(1 / zoom);
  }

  /** Re-pivots animated parts, collects flags, fires and materials. */
  private prepareModel(): void {
    const { THREE } = this;
    const fireMeshes = new Map<string, T.Mesh[]>();
    const outlined: T.Mesh[] = [];
    this.model.traverse((node) => {
      const mesh = node as T.Mesh;
      if (!mesh.isMesh) return;
      const name = mesh.name.toLowerCase();
      let material = mesh.material as T.MeshStandardMaterial;
      if (material.map) material.map.anisotropy = 4;
      if (name.startsWith('fire') || name.startsWith('flame')) {
        material.toneMapped = false;
        const g = mesh.geometry;
        g.computeBoundingBox();
        const pivot = new THREE.Vector3();
        g.boundingBox!.getCenter(pivot);
        pivot.y = g.boundingBox!.min.y;
        g.translate(-pivot.x, -pivot.y, -pivot.z);
        mesh.position.add(pivot);
        // fire and flame of one site share a centre
        const key = `${Math.round(pivot.x * 10)},${Math.round(pivot.z * 10)}`;
        fireMeshes.set(key, [...(fireMeshes.get(key) ?? []), mesh]);
        return;
      }
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (STYLE === 'lowpoly') material.flatShading = true;
      if (STYLE === 'toon') {
        const toon = new THREE.MeshToonMaterial({ color: material.color, map: material.map, gradientMap: this.toonRamp() });
        material.dispose();
        mesh.material = material = toon as unknown as T.MeshStandardMaterial;
        if (!name.startsWith('floor')) outlined.push(mesh);
      }
      this.flashMaterials.push(material);
      if (/^(flag|pennant|hide)/.test(name)) {
        material.side = THREE.DoubleSide;
        const g = mesh.geometry;
        const position = g.getAttribute('position') as T.BufferAttribute;
        g.computeBoundingBox();
        const size = g.boundingBox!.getSize(new THREE.Vector3());
        this.flags.push({
          position,
          base: Float32Array.from(position.array as Float32Array),
          normal: g.getAttribute('normal') as T.BufferAttribute,
          uv: g.getAttribute('uv') as T.BufferAttribute,
          amp: Math.max(size.x, size.z) * (name.startsWith('hide') ? 0.04 : 0.12),
          phase: Math.random() * 6,
        });
      }
    });
    if (outlined.length > 0) {
      // Inverted hull: back faces pushed out along the normal, drawn dark. About 1.5 game px.
      const ink = new THREE.MeshBasicMaterial({ color: 0x24170d, side: THREE.BackSide });
      ink.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += normal * 0.07;');
      };
      for (const mesh of outlined) mesh.add(new THREE.Mesh(mesh.geometry, ink));
    }
    for (const meshes of fireMeshes.values()) {
      const at = meshes[0]!.position;
      const big = Math.max(...meshes.map((m) => m.geometry.boundingBox!.max.y - m.geometry.boundingBox!.min.y));
      const light = new THREE.PointLight(0xff8a3a, 0, 3 + big * 6, 2);
      light.position.set(at.x, at.y + big * 0.8, at.z);
      this.model.add(light);
      this.fires.push({ meshes, light, base: 6 + big * 20, phase: Math.random() * 10 });
      const top = new THREE.Vector3(at.x, at.y + big, at.z);
      this.emitters.push({ at: top, kind: 'smoke', rate: big > 0.5 ? 2.5 : 0.8, carry: 0 });
      this.emitters.push({ at: top, kind: 'ember', rate: big > 0.5 ? 4 : 1.5, carry: 0 });
    }
  }

  private addGround(center: T.Vector3, radius: number, dirt: number): void {
    const { THREE } = this;
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d')!;
    const color = `rgb(${(dirt >> 16) & 255},${(dirt >> 8) & 255},${dirt & 255})`;
    // Trodden yard in the path colour: overlapping blobs give a ragged edge, a light blur softens it.
    const blobs = document.createElement('canvas');
    blobs.width = blobs.height = size;
    const b = blobs.getContext('2d')!;
    b.fillStyle = color;
    for (let i = 0; i < 90; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * size * 0.3;
      const blob = size * (0.06 + Math.random() * 0.06) * (1 - r / (size * 0.45));
      b.beginPath();
      b.ellipse(size / 2 + Math.cos(a) * r, size / 2 + Math.sin(a) * r, blob * 1.3, blob, a, 0, Math.PI * 2);
      b.fill();
    }
    b.beginPath();
    b.arc(size / 2, size / 2, size * 0.27, 0, Math.PI * 2);
    b.fill();
    g.filter = 'blur(1.5px)';
    g.drawImage(blobs, 0, 0);
    g.filter = 'none';
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 160; i++) {
      const shade = Math.random() < 0.6 ? 0 : 255;
      g.fillStyle = `rgba(${shade},${shade},${shade},0.07)`;
      g.beginPath();
      g.ellipse(Math.random() * size, Math.random() * size, 1 + Math.random() * 6, 1 + Math.random() * 3, Math.random() * 3, 0, Math.PI * 2);
      g.fill();
    }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const clearing = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 3, radius * 3),
      new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }),
    );
    clearing.rotation.x = -Math.PI / 2;
    clearing.position.set(center.x, -0.02, center.z);
    clearing.renderOrder = -2;
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.3, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(center.x, -0.01, center.z);
    shadow.receiveShadow = true;
    shadow.renderOrder = -1;
    this.world.add(clearing, shadow);
  }

  /** A few high points spread over the roofs, where damage smoke and fire start. */
  private findRoofPoints(): T.Vector3[] {
    const { THREE } = this;
    const points: T.Vector3[] = [];
    const v = new THREE.Vector3();
    this.model.traverse((node) => {
      const mesh = node as T.Mesh;
      if (!mesh.isMesh || /^(fire|flame|flag|pennant|hide|floor)/i.test(mesh.name)) return;
      const position = mesh.geometry.getAttribute('position');
      for (let i = 0; i < position.count; i += 7) points.push(v.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).clone());
    });
    points.sort((a, b) => b.y - a.y);
    const high = points.slice(0, Math.max(12, Math.floor(points.length * 0.25)));
    const picked = [high[0]!];
    while (picked.length < 4) {
      let best = high[0]!;
      let bestDistance = -1;
      for (const p of high) {
        const d = Math.min(...picked.map((q) => Math.hypot(p.x - q.x, p.z - q.z)));
        if (d > bestDistance) [best, bestDistance] = [p, d];
      }
      picked.push(best);
    }
    return picked.map((p) => p.clone().add(new THREE.Vector3(0, 0.15, 0)));
  }

  private ramp?: T.DataTexture;

  /** Three light steps for MeshToonMaterial. */
  private toonRamp(): T.DataTexture {
    const { THREE } = this;
    if (!this.ramp) {
      this.ramp = new THREE.DataTexture(new Uint8Array([110, 185, 255]), 3, 1, THREE.RedFormat);
      this.ramp.minFilter = this.ramp.magFilter = THREE.NearestFilter;
      this.ramp.needsUpdate = true;
    }
    return this.ramp;
  }

  private puffTexture(): T.Texture {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new this.THREE.CanvasTexture(c);
  }

  /** Base was hit: flash, shake and a burst of dust. */
  hit(): void {
    this.flash = 1;
    this.shake = 1;
    const gate = new this.THREE.Vector3(0, 0.8, 0);
    for (let i = 0; i < 10; i++) this.spawn(gate, 'darkSmoke', 2.5);
  }

  /** 1 = full health. Below 60 % the bastion smokes, below 30 % it burns. */
  setHealth(fraction: number): void {
    const stage = fraction < 0.3 ? 2 : fraction < 0.6 ? 1 : 0;
    if (stage === this.stage) return;
    this.stage = stage;
    this.damageEmitters.length = 0;
    if (stage >= 1) for (const p of this.roofPoints.slice(0, 2)) this.damageEmitters.push({ at: p, kind: 'darkSmoke', rate: 6, carry: 0 });
    if (stage >= 2) {
      for (const p of this.roofPoints) {
        this.damageEmitters.push({ at: p, kind: 'flame', rate: 22, carry: 0 });
        this.damageEmitters.push({ at: p, kind: 'darkSmoke', rate: 5, carry: 0 });
      }
    }
  }

  update(deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.1);
    this.time += dt;
    this.sinceFrame += dt;
    if (this.sinceFrame < 1 / FPS) return;
    const step = this.sinceFrame;
    this.sinceFrame = 0;
    this.animate(step);
    this.renderer.setSize(this.canvas.width, this.canvas.height, false);
    this.renderer.render(this.world, this.camera);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.drawImage(this.renderer.domElement, 0, 0);
    this.texture.refresh();
  }

  private animate(dt: number): void {
    const t = this.time;
    for (const flag of this.flags) {
      const { position, base, normal, uv, amp, phase } = flag;
      for (let i = 0; i < position.count; i++) {
        const u = uv.getX(i);
        const d = amp * u * Math.sin(u * 5.5 - t * 6 + phase) + amp * 0.3 * u * Math.sin(t * 2.3 + phase);
        position.setXYZ(i, base[i * 3]! + normal.getX(i) * d, base[i * 3 + 1]! + normal.getY(i) * d, base[i * 3 + 2]! + normal.getZ(i) * d);
      }
      position.needsUpdate = true;
    }
    for (const fire of this.fires) {
      const n = Math.sin(t * 13 + fire.phase) * 0.5 + Math.sin(t * 23.7 + fire.phase * 2) * 0.3 + Math.sin(t * 7.1) * 0.2;
      for (const mesh of fire.meshes) mesh.scale.set(1 - n * 0.08, 1 + n * 0.22, 1 - n * 0.08);
      fire.light.intensity = fire.base * (1 + n * 0.3);
    }
    this.flash = Math.max(0, this.flash - dt * 8);
    for (const m of this.flashMaterials) {
      m.emissive.setRGB(0.35 * this.flash, 0.03 * this.flash, 0.02 * this.flash);
    }
    this.shake = Math.max(0, this.shake - dt * 5);
    this.model.position.x = Math.sin(t * 70) * 0.12 * this.shake;
    this.model.position.z = Math.cos(t * 53) * 0.08 * this.shake;

    for (const e of [...this.emitters, ...this.damageEmitters]) {
      e.carry += e.rate * dt;
      for (; e.carry >= 1; e.carry--) this.spawn(e.at, e.kind);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]!;
      p.life += dt;
      const k = p.life / p.max;
      if (k >= 1) {
        p.sprite.visible = false;
        this.pool.push(p.sprite);
        this.particles.splice(i, 1);
        continue;
      }
      p.sprite.position.x += (p.vx + 0.35) * dt; // a light breeze to the right
      p.sprite.position.y += p.vy * dt;
      p.sprite.position.z += p.vz * dt;
      const size = p.size0 + (p.size1 - p.size0) * k;
      p.sprite.scale.set(size, size, 1);
      (p.sprite.material as T.SpriteMaterial).opacity = p.alpha * Math.sin(Math.PI * Math.min(1, k * 1.6 + 0.05)) * (1 - k);
    }
  }

  private spawn(at: T.Vector3, kind: EmitterKind, speed = 1): void {
    const { THREE } = this;
    let sprite = this.pool.pop();
    if (!sprite) {
      if (this.particles.length > 160) return;
      sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.puff, transparent: true, depthWrite: false }));
      this.world.add(sprite);
    }
    const material = sprite.material as T.SpriteMaterial;
    const r = () => Math.random() - 0.5;
    sprite.visible = true;
    sprite.position.set(at.x + r() * 0.3, at.y, at.z + r() * 0.3);
    let p: Omit<Particle, 'sprite'>;
    switch (kind) {
      case 'smoke':
        material.color.setHex(0xcfc8bd);
        material.blending = THREE.NormalBlending;
        p = { vx: r() * 0.3, vy: 1.1, vz: r() * 0.3, life: 0, max: 2.6, size0: 0.35, size1: 1.8, alpha: 0.45 };
        break;
      case 'darkSmoke':
        material.color.setHex(0x2a2420);
        material.blending = THREE.NormalBlending;
        p = { vx: r() * 0.6 * speed, vy: 1.4 * speed, vz: r() * 0.6 * speed, life: 0, max: 2.8, size0: 0.7, size1: 3.0, alpha: 0.9 };
        break;
      case 'ember':
        material.color.setHex(0xffa040);
        material.blending = THREE.AdditiveBlending;
        p = { vx: r() * 0.8, vy: 1.8 + Math.random(), vz: r() * 0.8, life: 0, max: 0.9, size0: 0.12, size1: 0.05, alpha: 1 };
        break;
      case 'flame':
        material.color.setHex(Math.random() < 0.5 ? 0xff7a1a : 0xffc040);
        material.blending = THREE.AdditiveBlending;
        p = { vx: r() * 0.5, vy: 1.8, vz: r() * 0.5, life: 0, max: 0.7, size0: 1.5, size1: 0.4, alpha: 1 };
        break;
    }
    this.particles.push({ sprite, ...p });
  }

  destroy(): void {
    this.world.traverse((node) => {
      const mesh = node as T.Mesh;
      mesh.geometry?.dispose();
      const materials = mesh.material ? ([] as T.Material[]).concat(mesh.material) : [];
      for (const m of materials) {
        for (const value of Object.values(m)) if ((value as T.Texture)?.isTexture) (value as T.Texture).dispose();
        m.dispose();
      }
    });
    this.puff.dispose();
    this.ramp?.dispose();
    this.image.destroy();
    this.scene.textures.remove(this.texture);
  }
}
