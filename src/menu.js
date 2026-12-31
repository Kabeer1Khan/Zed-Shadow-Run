import * as Phaser from "phaser";
import { H, OFF } from "./config.js";
import { drawMenu, drawPause } from "./mainmenu.js";
import { drawStory } from "./story.js";
import { drawComplete, drawMap, textButton } from "./screens.js";
import { loadSave, writeSave } from "./progress.js";
import { LEVEL_END } from "./level.js";

// game ke upar alag screen: menu, map, story, pause, level complete, HUD
class Overlay extends Phaser.Scene {
  create({ mode, result }) {
    const game = this.scene.get("default");
    this.cameras.main.setScroll(-OFF, 0);
    game.scoreText.setVisible(mode === "hud");
    const show = (next) => this.scene.restart({ mode: next });
    const resume = () => { this.sound.resumeAll(); game.scene.resume(); show("hud"); };
    const restart = () => { game.reset(); resume(); };
    const toMenu = () => { game.reset(); show("menu"); };
    const play = () => show(loadSave().story ? "start" : "story");
    const pause = () => {
      if (game.state === "dead" || game.state === "finish") return;
      game.scene.pause();
      this.sound.pauseAll();
      show("pause");
    };

    if (mode === "start") return resume();
    if (mode === "menu") drawMenu(this, play, () => show("map"));
    else if (mode === "map") drawMap(this, () => show("menu"), play);
    else if (mode === "story") drawStory(this, () => { writeSave({ story: true }); resume(); });
    else if (mode === "complete") drawComplete(this, result, toMenu, restart);
    else if (mode === "pause") {
      drawPause(this, game, resume, restart);
      textButton(this, 800, H * 0.6, "☰  MENU", toMenu, 150);
    } else {
      const b = this.add.image(910, 50, "btn_pause").setDisplaySize(70, 70)
        .setInteractive({ useHandCursor: true });
      const size = b.scale;
      b.on("pointerover", () => b.setScale(size * 1.12));
      b.on("pointerout", () => b.setScale(size));
      b.on("pointerdown", pause);
      this.input.keyboard.on("keydown-ESC", pause);

      // level kitna baqi hai
      this.add.rectangle(480, 26, 300, 10, 0x0a1218, 0.8).setStrokeStyle(1, 0x7fe9f2);
      const bar = this.add.rectangle(332, 26, 296, 6, 0x7fe9f2).setOrigin(0, 0.5);
      const label = this.add.text(480, 46, "", { fontFamily: "Arial", fontSize: "15px",
        color: "#eef6f8" }).setOrigin(0.5);
      const track = () => {
        const done = Math.min(1, game.score / LEVEL_END);
        bar.scaleX = Math.max(0.01, done);
        label.setText(`Level 1  •  ${Math.floor(done * LEVEL_END)} / ${LEVEL_END} m`);
      };
      this.events.on("update", track);
      this.events.once("shutdown", () => this.events.off("update", track));
    }
  }
}

export function addMenu(Game) {
  const { preload, create } = Game.prototype;
  Game.prototype.preload = function () {
    preload.call(this);
    this.load.image("btn_pause", "assets/btn_pause.png");
  };
  Game.prototype.create = function () {
    create.call(this);
    this.scene.add("overlay", Overlay, false);
    this.scene.launch("overlay", { mode: "menu" });
    this.scene.pause();
  };
}
