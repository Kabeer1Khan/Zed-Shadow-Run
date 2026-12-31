import { setupDevice } from "./device.js";
import * as Phaser from "phaser";
import { loadAll, buildTextures } from "./textures.js";
import { H, W, OFF } from "./config.js";
import player from "./player.js";
import obstacles from "./obstacles.js";
import drone from "./drone.js";
import effects from "./effects.js";
import coins from "./coins.js";
import { addSound } from "./sound.js";
import { addMenu } from "./menu.js";
import { addLevel } from "./level.js";
import { addStory } from "./story.js";
import { addGuards } from "./guards.js";

class Game extends Phaser.Scene {
  preload() {
    loadAll(this);
    this.load.spritesheet("coinsheet", "assets/coins.png", { frameWidth: 128, frameHeight: 128 });
  }

  create() {
    buildTextures(this);
    this.cameras.main.setScroll(-OFF, 540 - H);
    this.buildWorld();
    this.buildPlayer();
    this.things = this.physics.add.group({ allowGravity: false });
    this.physics.add.overlap(this.player, this.things, (p, t) => {
      if (this.state === "dead") return;
      this.die(t);
      this.saveBest();
    });
    this.buildCoins();
    this.buildHud();
    this.buildInput();
    this.reset();
  }

  buildHud() {
    const style = { fontSize: "28px", color: "#fff", align: "center" };
    this.scoreText = this.add.text(20, 20, "", style).setScrollFactor(0).setDepth(10);
    this.overText = this.add.text(480, 160, "GAME OVER\nTap to restart", style)
      .setOrigin(0.5).setScrollFactor(0).setDepth(10);
  }

  buildInput() {
    let startY = null;
    this.input.on("pointerdown", (p) => {
      if (!p.wasTouch || this.state === "dead") this.tap();
      else startY = p.y;
    });
    this.input.on("pointermove", (p) => {
      if (startY !== null && p.y - startY > 40) { startY = null; this.slide(); }
    });
    this.input.on("pointerup", () => {
      if (startY !== null) this.tap();
      startY = null;
    });
    this.input.keyboard.on("keydown-SPACE", () => this.tap());
    this.input.keyboard.on("keydown-DOWN", () => this.slide());
  }

  reset() {
    this.removeDrone();
    this.tweens.killTweensOf(this.art);
    this.timer?.remove();
    this.things.clear(true, true);
    this.resetCoins();
    this.physics.resume();
    this.wantSlide = false;
    this.setHitbox(false);
    this.player.body.reset(220, 390);
    this.art.setPosition(220, 383).setAngle(0).setScale(0.7).clearTint();
    this.overText.setVisible(false);
    Object.assign(this, { state: "run", jumps: 0, score: 0, next: 1500, canRestart: false });
  }

  update(time, delta) {
    if (this.state === "dead") return;
    this.score += delta * 0.01;
    this.scoreText.setText(
      `${Math.floor(this.score)} m\nSilver ${this.coinCount}  Gold ${this.goldCount}\nBest ${this.best} m`);
    this.next -= delta;
    if (this.next <= 0) {
      this.addObstacle();
      // drone ke waqt coins nahi
      this.coinWait = this.next === Infinity ? null : this.next / 2;
    }
    this.updateCoins(delta);
    if (this.bot) this.coinWait = null;
    this.city.tilePositionX += delta * 0.15;
    this.updatePlayer();
  }
}
Object.assign(Game.prototype, player, obstacles, drone, effects, coins);
addSound(Game);
addStory(Game);
addGuards(Game);
addLevel(Game);
addMenu(Game);

const app = new Phaser.Game({
  type: Phaser.AUTO,
  width: W,
  height: H,
  parent: "app",
  backgroundColor: "#8a959a",
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: "arcade", arcade: { gravity: { y: 1800 }, fixedStep: false } },
  scene: Game,
});
setupDevice(app);
