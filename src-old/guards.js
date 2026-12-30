const START_AT = 100;   // itne meter par peecha shuru
const SECOND_AT = 300;  // doosra guard

export function addGuards(Game) {
  const { preload, create, reset, update, die } = Game.prototype;

  Game.prototype.preload = function () {
    preload.call(this);
    this.load.spritesheet("guards", "assets/guard_sheet.png", { frameWidth: 260, frameHeight: 200 });
  };

  Game.prototype.create = function () {
    this.guards = [];
    create.call(this);
    this.anims.create({ key: "guardrun", frameRate: 11, repeat: -1,
      frames: this.anims.generateFrameNumbers("guards", { start: 0, end: 5 }) });
    this.guards = [0, 1].map(() =>
      this.add.sprite(-200, 461, "guards", 0).setOrigin(0.5, 0.99).setScale(0.85).setDepth(1.8));
  };

  Game.prototype.reset = function () {
    this.guards.forEach((g) => {
      this.tweens.killTweensOf(g);
      g.setPosition(-200, 461).setScale(0.85);
      g.jumping = false;
    });
    this.chaseTime = 0;
    reset.call(this);
  };

  Game.prototype.update = function (time, delta) {
    update.call(this, time, delta);
    if (this.state === "dead" || !this.guards.length) return;
    if (this.score > START_AT) this.chaseTime += delta;
    const chasing = this.score > START_AT && this.chaseTime % 22000 < 13000;

    this.guards.forEach((g, i) => {
      const active = chasing && (i === 0 || this.score > SECOND_AT);
      const target = active ? 85 - i * 85 : -200;
      g.x += (target - g.x) * Math.min(1, delta * 0.0018);
      if (g.x < -120) return;
      g.play("guardrun", true);
      // rukawat aaye to guard khud jump ya jhukta hai
      const near = this.things.getChildren().find((t) =>
        t.texture.key !== "bolt" && t.x > g.x - 30 && t.x < g.x + 90);
      const hanging = near?.texture.key.startsWith("gate");
      g.scaleY += ((hanging ? 0.6 : 0.85) - g.scaleY) * 0.3;
      if (near && !hanging && !g.jumping) {
        g.jumping = true;
        this.tweens.add({ targets: g, y: 350, yoyo: true, duration: 300, ease: "Quad.out",
          onComplete: () => { g.jumping = false; } });
      }
    });
  };

  // chot lagne par guards aa kar pakarte hain
  Game.prototype.die = function (thing) {
    if (this.state === "dead") return;
    die.call(this, thing);
    this.guards.forEach((g, i) => {
      this.tweens.killTweensOf(g);
      g.setPosition(Math.max(g.x, -100), 461).setScale(0.85).play("guardrun", true);
      this.tweens.add({ targets: g, x: 110 - i * 95, delay: 500 + i * 250, duration: 1100,
        onComplete: () => { g.anims.stop(); g.setFrame(i === 0 ? 7 : 6); } });
    });
  };
}
