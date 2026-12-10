import Phaser from 'phaser';
import { ERAS } from '../config/eras';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import { LEVELS } from '../config/levels';
import { isTutorialDone, loadGame, loadRun } from '../storage';
import { endlessId } from '../core/endless';
import { Button } from '../ui/Button';
import { BUTTON, css, FONT_SANS, fontPx, TYPE, UI } from '../ui/theme';
import { attachViewport } from '../ui/viewport';
import { enterImmersiveMode, useEraTheme } from '../ui/widgets';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    const save = loadGame();
    useEraTheme(this, save.era);

    this.add
      .text(cx, GAME_HEIGHT * 0.24, 'LAST BASTION', { fontFamily: UI.fontTitle, fontSize: fontPx('display'), color: css(UI.accent) })
      .setOrigin(0.5);
    this.add
      .text(cx, GAME_HEIGHT * 0.24 + 74, 'Verteidige deine Basis durch die Zeitalter', {
        fontFamily: UI.fontTitle,
        fontSize: fontPx('h3'),
        color: UI.text,
      })
      .setOrigin(0.5);
    this.add
      .text(cx, GAME_HEIGHT * 0.24 + 118, 'by Lucas Nagelsmann & Leander Mihm', {
        fontFamily: UI.fontTitle,
        fontSize: fontPx('body'),
        fontStyle: 'italic',
        color: UI.textMuted,
      })
      .setOrigin(0.5);

    // A level left between waves can be continued right from the menu.
    const run = loadRun();
    const endlessEra = ERAS.find((e) => run?.levelId === endlessId(e.id))?.id;
    const runIndex = endlessEra ? LEVELS.findLastIndex((l) => l.era === endlessEra) : LEVELS.findIndex((l) => l.id === run?.levelId);
    const runLevel = LEVELS[runIndex];
    if (run && runLevel) {
      new Button(this, {
        x: cx,
        y: GAME_HEIGHT * 0.58,
        width: 560,
        height: BUTTON.L,
        label: endlessEra ? `Fortsetzen: Endlos · Welle ${run.wave + 1}` : `Fortsetzen: ${runLevel.name} · Welle ${run.wave + 1}/${runLevel.waves.length}`,
        fontSize: TYPE.h3,
        onPress: () => {
          enterImmersiveMode();
          this.scene.start('Game', { levelIndex: runIndex, resume: true, endless: endlessEra });
        },
      });
    }

    // With a saved run, continuing it is the main action and the map becomes secondary.
    const hasRun = Boolean(run && runLevel);
    new Button(this, {
      x: cx,
      y: hasRun ? GAME_HEIGHT * 0.58 + 92 : GAME_HEIGHT * 0.58,
      width: 300,
      height: hasRun ? BUTTON.M : BUTTON.L,
      label: hasRun ? 'Zur Karte' : Object.keys(save.levels).length > 0 ? 'Weiterspielen' : 'Spielen',
      fontSize: hasRun ? TYPE.body : TYPE.h2,
      onPress: () => {
        enterImmersiveMode();
        // New players start with the tutorial; it can be replayed from the settings.
        if (Object.keys(save.levels).length === 0 && !isTutorialDone()) this.scene.start('Game', { tutorial: true });
        else this.scene.start('Levels');
      },
    });

    const spacing = 160;
    const startX = cx - ((ERAS.length - 1) * spacing) / 2;
    const current = ERAS.findIndex((era) => era.id === save.era);
    ERAS.forEach((era, i) => {
      const x = startX + i * spacing;
      const y = GAME_HEIGHT * 0.78;
      this.add.rectangle(x, y, 130, 8, era.color).setAlpha(i <= current ? 1 : 0.35);
      this.add
        .text(x, y + 20, era.name, { fontFamily: FONT_SANS, fontSize: fontPx('small'), color: i === current ? UI.text : UI.textMuted })
        .setOrigin(0.5, 0);
    });

    const settings = new Button(this, {
      x: 0,
      y: 0,
      width: 230,
      height: BUTTON.M,
      label: 'Einstellungen',
      fontSize: TYPE.body,
      onPress: () => this.scene.start('Settings'),
    });

    attachViewport(this, (view) => settings.setPosition(view.right - 135, view.top + 60));
  }
}
