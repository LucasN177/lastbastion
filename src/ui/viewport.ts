import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/game';

/**
 * The visible part of the world. The 1280×720 design area is always fully
 * visible and centred; wider or taller screens see more of the surroundings
 * instead of black bars.
 */
export interface View {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
  /** World-to-canvas-pixel scale. */
  zoom: number;
}

const RESIZE_EVENT = 'viewport-resize';
/** Cap the pixel ratio: 3× phones gain little visually but cost a lot of fill rate. */
const MAX_PIXEL_RATIO = 2.5;

function pixelRatio(): number {
  return Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
}

/** Size of the parent's content box in CSS pixels (excludes safe-area padding). */
function parentSize(parent: HTMLElement): { width: number; height: number } {
  const style = getComputedStyle(parent);
  const width = parent.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const height = parent.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
  return { width: Math.max(1, width), height: Math.max(1, height) };
}

/**
 * Renders the canvas at the device's real pixel resolution so everything stays
 * sharp on large and high-DPI screens, and keeps it sized to the window.
 * Use together with `Phaser.Scale.NONE`.
 */
export function installViewport(game: Phaser.Game, parent: HTMLElement): void {
  const apply = () => {
    const ratio = pixelRatio();
    const { width, height } = parentSize(parent);
    game.scale.setZoom(1 / ratio);
    game.scale.resize(Math.round(width * ratio), Math.round(height * ratio));
    // Phaser skips the CSS size when it equals the pixel size (ratio 1), leaving a stale value behind.
    game.canvas.style.width = `${width}px`;
    game.canvas.style.height = `${height}px`;
    game.scale.refresh();
    game.events.emit(RESIZE_EVENT);
  };

  let pending = 0;
  const schedule = () => {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(apply);
  };
  window.addEventListener('resize', schedule);
  window.visualViewport?.addEventListener('resize', schedule);
  screen.orientation?.addEventListener('change', schedule);
  game.events.once(Phaser.Core.Events.READY, apply);
}

export function computeView(scene: Phaser.Scene): View {
  const { width, height } = scene.scale.gameSize;
  const zoom = Math.min(width / GAME_WIDTH, height / GAME_HEIGHT);
  const viewWidth = width / zoom;
  const viewHeight = height / zoom;
  const left = GAME_WIDTH / 2 - viewWidth / 2;
  const top = GAME_HEIGHT / 2 - viewHeight / 2;
  return { left, top, right: left + viewWidth, bottom: top + viewHeight, width: viewWidth, height: viewHeight, zoom };
}

/**
 * Centres the camera on the design area, keeps text crisp at the current zoom
 * and calls `onLayout` now and after every resize.
 */
export function attachViewport(scene: Phaser.Scene, onLayout: (view: View) => void): void {
  let textResolution = 1;

  const setTextResolution = (object: Phaser.GameObjects.GameObject) => {
    if (object instanceof Phaser.GameObjects.Text && object.style.resolution !== textResolution) object.setResolution(textResolution);
    if (object instanceof Phaser.GameObjects.Container) object.list.forEach(setTextResolution);
  };

  const layout = () => {
    const view = computeView(scene);
    const camera = scene.cameras.main;
    camera.setSize(scene.scale.gameSize.width, scene.scale.gameSize.height);
    camera.setZoom(view.zoom);
    camera.centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    // Text is rasterised into a texture; render it at the zoomed size so it isn't upscaled.
    textResolution = Math.min(4, Math.max(1, Math.ceil(view.zoom * 4) / 4));
    scene.children.list.forEach(setTextResolution);
    onLayout(view);
  };

  scene.events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, setTextResolution);
  scene.game.events.on(RESIZE_EVENT, layout);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.game.events.off(RESIZE_EVENT, layout);
    scene.events.off(Phaser.Scenes.Events.ADDED_TO_SCENE, setTextResolution);
  });
  layout();
}
