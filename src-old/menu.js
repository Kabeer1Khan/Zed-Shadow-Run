import * as Phaser from "phaser";
import { drawMenu, drawPause } from "./mainmenu.js";
import { drawStory } from "./story.js";

// game ke upar alag screen: menu, pause button, pause
class Overlay extends Phaser.Scene {
  create({ mode }) {
    const game = this.scene.get("default");
    game.scoreText.setVisible(mode === "hud");
    const show = (next) => this.scene.restart({ mode: next });
    const pause = () => {
      if (game.state === "dead") return;
      game.scene.pause();
      this.sound.pauseAll();
      show("pause");
    };
    const resume = () => {
      this.sound.resumeAll();
      game.scene.resume();
      show("hud");
    };

    if (mode === "menu") drawMenu(this, () => show("story"));
    else if (mode === "story") drawStory(this, resume);
    else if (mode === "pause") drawPause(this, game, resume, () => { game.reset(); resume(); });
    else {
      const b = this.add.image(910, 50, "btn_pause").setDisplaySize(70, 70)
        .setInteractive({ useHandCursor: true });
      const size = b.scale;
      b.on("pointerover", () => b.setScale(size * 1.12));
      b.on("pointerout", () => b.setScale(size));
      b.on("pointerdown", pause);
      this.input.keyboard.on("keydown-ESC", pause);
    }
  }
}

export function addMenu(Game) {
  const { preload, create } = Game.prototype;
  Game.prototype.preload = function () {
    preload.call(this);
    ["btn_play", "btn_pause", "btn_restart"].forEach((k) => this.load.image(k, `assets/${k}.png`));
  };
  Game.prototype.create = function () {
    create.call(this);
    this.scene.add("overlay", Overlay, false);
    this.scene.launch("overlay", { mode: "menu" });
    this.scene.pause();
  };
}
