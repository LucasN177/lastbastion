import Phaser from 'phaser';
import { haptics } from '../audio/haptics';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { GAME_WIDTH } from '../config/game';
import { newSave } from '../core/campaign';
import { loadSettings, updateSettings, type Settings } from '../settings';
import { formatPlayTime, loadStats } from '../stats';
import { clearRun, loadGame, saveGame } from '../storage';
import { Button } from '../ui/Button';
import { addPanel } from '../ui/Panel';
import { BUTTON, css, FONT_SANS, fontPx, SIGNAL, TYPE, UI } from '../ui/theme';
import { attachViewport } from '../ui/viewport';
import { addTitle, useEraTheme } from '../ui/widgets';

interface Toggle {
  key: keyof Settings;
  label: string;
  /** Text for on and off. */
  states: [string, string];
  apply: (value: boolean) => void;
}

const TOGGLES: Toggle[] = [
  { key: 'sound', label: 'Soundeffekte', states: ['An', 'Aus'], apply: (v) => (sfx.enabled = v) },
  { key: 'music', label: 'Musik', states: ['An', 'Aus'], apply: (v) => (music.enabled = v) },
  { key: 'vibration', label: 'Vibration', states: ['An', 'Aus'], apply: (v) => (haptics.enabled = v) },
  { key: 'reducedEffects', label: 'Effekte', states: ['Reduziert', 'Voll'], apply: () => undefined },
];

/** Sound, vibration and effect settings, lifetime statistics and resetting the campaign. */
export class SettingsScene extends Phaser.Scene {
  constructor() {
    super('Settings');
  }

  create(): void {
    useEraTheme(this, loadGame().era);
    const title = addTitle(this, GAME_WIDTH / 2, 70, 'Einstellungen');
    const back = new Button(this, { x: 0, y: 70, width: 150, height: BUTTON.M, label: '‹ Menü', onPress: () => this.scene.start('Menu') });

    // Toggles on the left.
    TOGGLES.forEach((toggle, i) => {
      const label = () => `${toggle.label}: ${toggle.states[loadSettings()[toggle.key] ? 0 : 1]}`;
      const button: Button = new Button(this, {
        x: 330,
        y: 200 + i * 104,
        width: 440,
        height: BUTTON.L,
        label: label(),
        onPress: () => {
          const value = !loadSettings()[toggle.key];
          updateSettings({ [toggle.key]: value });
          toggle.apply(value);
          button.setLabel(label());
        },
      });
    });
    this.add
      .text(330, 576, 'Reduzierte Effekte schonen den Akku', { fontFamily: FONT_SANS, fontSize: fontPx('small'), color: UI.textMuted })
      .setOrigin(0.5);
    new Button(this, {
      x: 330,
      y: 640,
      width: 440,
      height: BUTTON.M,
      label: 'Tutorial spielen',
      fontSize: TYPE.body,
      onPress: () => this.scene.start('Game', { tutorial: true }),
    });

    this.createStats(890, 330);
    this.createReset(890, 616);

    attachViewport(this, (view) => {
      title.setY(view.top + 60);
      back.setPosition(view.left + 100, view.top + 60);
    });
  }

  private createStats(x: number, y: number): void {
    const stats = loadStats();
    addPanel(this, x, y, 560, 360);
    this.add.text(x, y - 150, 'Statistik', { fontFamily: UI.fontTitle, fontSize: fontPx('h2'), color: UI.textAccent }).setOrigin(0.5);
    const rows: [string, string][] = [
      ['Gegner besiegt', `${stats.enemiesDefeated}`],
      ['davon Bosse', `${stats.bossesDefeated}`],
      ['Wellen überstanden', `${stats.wavesCleared}`],
      ['Level gewonnen / verloren', `${stats.levelsWon} / ${stats.levelsLost}`],
      ['Türme gebaut', `${stats.towersBuilt}`],
      ['Fähigkeiten eingesetzt', `${stats.abilitiesUsed}`],
      ['Spielzeit', formatPlayTime(stats.playSeconds)],
    ];
    rows.forEach(([label, value], i) => {
      const rowY = y - 96 + i * 38;
      this.add.text(x - 240, rowY, label, { fontFamily: FONT_SANS, fontSize: fontPx('body'), color: UI.text }).setOrigin(0, 0.5);
      this.add.text(x + 240, rowY, value, { fontFamily: FONT_SANS, fontSize: fontPx('body'), color: UI.textAccent }).setOrigin(1, 0.5);
    });
  }

  /** Two presses within a few seconds reset the campaign; statistics and settings stay. */
  private createReset(x: number, y: number): void {
    let armed = false;
    let timer: Phaser.Time.TimerEvent | undefined;
    const button: Button = new Button(this, {
      x,
      y,
      width: 560,
      height: BUTTON.M,
      label: 'Fortschritt löschen',
      fontSize: TYPE.body,
      onPress: () => {
        if (!armed) {
          armed = true;
          button.setLabel('Wirklich alles löschen? Nochmal tippen');
          timer = this.time.delayedCall(3000, () => {
            armed = false;
            button.setLabel('Fortschritt löschen');
          });
          return;
        }
        timer?.remove();
        saveGame(newSave());
        clearRun();
        this.scene.start('Menu');
      },
    });
    this.add
      .text(x, y + 50, 'Level, Coins, Bastion und Forschung werden zurückgesetzt', {
        fontFamily: FONT_SANS,
        fontSize: fontPx('small'),
        color: css(SIGNAL.danger),
      })
      .setOrigin(0.5);
  }
}
