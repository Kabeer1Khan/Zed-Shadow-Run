import { H, SPEED, OFF } from "./config.js";
import { loadSave, writeSave } from "./progress.js";

export const LEVEL_END = 350;
const SILVER_GOAL = 15; // dusra star
const STOP_X = 540;

export function addLevel(Game) {
  const { reset, update, tap, slide, die } = Game.prototype;

  Game.prototype.reset = function () {
    this.door?.destroy();
    this.door = null;
    this.art.setAlpha(1);
    reset.call(this);
  };
  Game.prototype.tap = function () { if (this.state !== "finish") tap.call(this); };
  Game.prototype.slide = function () { if (this.state !== "finish") slide.call(this); };
  Game.prototype.die = function (t) { if (this.state !== "finish") die.call(this, t); };

  Game.prototype.update = function (time, delta) {
    if (this.state === "finish") return;
    update.call(this, time, delta);
    // screen se bahar nikli cheezein hatao (lag na ho)
    this.things.getChildren().slice().forEach((t) => { if (t.x < -200) t.destroy(); });
    if (this.state === "dead") return;

    if (!this.door && this.score >= LEVEL_END - 45) {
      this.removeDrone();
      this.buildDoor(STOP_X + SPEED * 3.5 + OFF);
    }
    if (!this.door) return;
    this.next = Infinity;
    this.coinWait = null;
    this.score = Math.min(this.score, LEVEL_END);
    this.door.x = Math.max(STOP_X, this.door.x - (SPEED * delta) / 1000);
    if (this.door.x === STOP_X && ["run", "land", "slide"].includes(this.state)) this.enterDoor();
  };

  // deewar + darwaza
  Game.prototype.buildDoor = function (x) {
    const top = 540 - H - 100;
    const wall = this.add.graphics();
    wall.fillStyle(0x151b1f).fillRect(-120, top, 1100, 460 - top);
    wall.lineStyle(2, 0x252f35);
    for (let y = 460; y > top; y -= 34) wall.lineBetween(-120, y, 980, y);
    wall.fillStyle(0x2e3d45).fillRect(-120, top, 14, 460 - top);
    for (let wx = 130; wx < 900; wx += 120)
      for (let y = 70; y < 260; y += 110) wall.fillStyle(0x8fa9b3, 0.35).fillRect(wx, y, 60, 70);
    wall.fillStyle(0x56666d).fillRect(-90, 240, 180, 220);
    wall.fillStyle(0x020303).fillRect(-75, 255, 150, 205);
    wall.fillStyle(0xbfeef5, 0.18).fillRect(-45, 275, 90, 185);
    wall.fillStyle(0xff3b3b).fillRect(-30, 224, 60, 8);
    this.leftPanel = this.add.rectangle(-75, 357, 75, 205, 0x3a474e).setOrigin(0, 0.5)
      .setStrokeStyle(2, 0x7fe9f2);
    this.rightPanel = this.add.rectangle(75, 357, 75, 205, 0x3a474e).setOrigin(1, 0.5)
      .setStrokeStyle(2, 0x7fe9f2);
    this.door = this.add.container(x, 0, [wall, this.leftPanel, this.rightPanel]).setDepth(1.5);
  };

  Game.prototype.enterDoor = function () {
    this.endSlide();
    this.state = "finish";
    this.timer?.remove();
    this.tweens.killTweensOf(this.art);
    this.things.clear(true, true);
    this.player.body.setVelocity(0, 0);
    this.art.setPosition(220, 383).setAngle(0).setScale(0.7).play("run", true);
    this.guards.forEach((g) => this.tweens.add({ targets: g, x: -250, duration: 900 }));

    const panels = [this.leftPanel, this.rightPanel];
    this.tweens.add({ targets: panels, scaleX: 0.05, duration: 500 });
    this.tweens.add({ targets: this.art, x: STOP_X, delay: 400, duration: 1100,
      onComplete: () => {
        this.art.anims.stop();
        this.tweens.add({ targets: this.art, alpha: 0, scale: 0.55, duration: 450,
          onComplete: () => {
            this.tweens.add({ targets: panels, scaleX: 1, duration: 350 });
            this.time.delayedCall(600, () => this.completeLevel());
          } });
      } });
  };

  Game.prototype.completeLevel = function () {
    const goals = [true, this.coinCount >= SILVER_GOAL, this.goldCount >= 1];
    const stars = goals.filter(Boolean).length;
    const saved = loadSave().stars;
    saved[0] = Math.max(saved[0] || 0, stars);
    writeSave({ stars: saved });
    this.saveBest();
    const result = { stars, goals, silver: this.coinCount, gold: this.goldCount, goal: SILVER_GOAL };
    this.scene.pause();
    this.scene.get("overlay").scene.restart({ mode: "complete", result });
  };
}
