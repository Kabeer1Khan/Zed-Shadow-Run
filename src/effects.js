import * as Phaser from "phaser";
import { H, SPEED, W } from "./config.js";

export default {
  buildWorld() {
    const bh = this.textures.get("bg_city").getSourceImage().height;
    this.city = this.add.tileSprite(-240, 340 - H, 1440, H + 200, "bg_city")
      .setOrigin(0).setTileScale((H + 200) / bh).setAlpha(0.55);
    this.floor = this.add.rectangle(480, 500, 960, 80, 0x0c0f10);
    this.physics.add.existing(this.floor, true);
    this.add.rectangle(480, 660, 1600, 400, 0x0c0f10);
    this.add.rectangle(480, 460, 1600, 4, 0xebf0ee);
    let ground = null;
    if (this.textures.exists("groundtex"))
      ground = this.add.tileSprite(480, 541, 1600, 158, "groundtex")
        .setTileScale(0.25).setTint(0x4d575a).setDepth(0.5);

    [520, 700, 860].forEach((x, i) => {
      const ray = this.add.image(x, 540 - H, "ray").setOrigin(0.7, 0)
        .setDisplaySize(300, H - 60).setAlpha(0.25).setBlendMode("ADD").setDepth(1);
      this.tweens.add({ targets: ray, alpha: 0.55, yoyo: true, repeat: -1, duration: 2200 + i * 700 });
    });
    const fog = [0, 1, 2, 3, 4].map((i) =>
      this.add.image(i * 260, 440, "fog").setScale(2, 1).setAlpha(0.3).setDepth(4));
    const motes = Array.from({ length: 35 }, () =>
      this.add.circle(Phaser.Math.Between(0, 960), Phaser.Math.Between(540 - H, 450),
        Phaser.Math.Between(1, 2), 0xffffff, 0.45).setDepth(4));
    const vig = this.add.image(480, H / 2, "vig").setScrollFactor(0).setDepth(8);

    const cam = this.cameras.main;
    const zooms = { air: 0.94, flip: 0.86, land: 1.06, dead: 1.12 };
    let ghostTimer = 0;
    this.events.on("postupdate", (time, delta) => {
      const target = zooms[this.state] || 1;
      cam.setZoom(cam.zoom + (target - cam.zoom) * Math.min(1, delta * 0.006));
      const z = cam.zoom;
      const fix = (o, x, y) =>
        o.setPosition(W / 2 + (x - W / 2) / z, H / 2 + (y - H / 2) / z).setScale(1 / z);
      fix(this.scoreText, 20, 20);
      fix(this.overText, W / 2, 160);
      vig.setPosition(W / 2, H / 2).setScale(W / 960 / z, 1 / z);

      const run = this.state === "dead" || this.state === "finish" ? 0 : 1;
      if (ground) ground.tilePositionX += (delta * SPEED * run) / 250;
      fog.forEach((f) => { f.x -= delta * (0.03 + 0.08 * run); if (f.x < -300) f.x += 1500; });
      motes.forEach((m) => {
        m.x -= delta * (0.02 + 0.05 * run);
        m.y += Math.sin((time + m.x * 9) / 600) * 0.2;
        if (m.x < -10) m.x = 970;
      });

      ghostTimer += delta;
      if (this.state === "slide" && ghostTimer > 60) {
        ghostTimer = 0;
        this.slideTrail();
      }
    });
  },

  slideTrail() {
    const art = this.art;
    const ghost = this.add.image(art.x, art.y, art.texture.key)
      .setScale(art.scaleX, art.scaleY).setAlpha(0.3).setDepth(1);
    this.tweens.add({ targets: ghost, x: art.x - 70, alpha: 0, duration: 220,
      onComplete: () => ghost.destroy() });
    if (this.lastSlide === 2) return;
    const spark = this.add.rectangle(art.x + 20, 458, 10, 2, 0xffd27a).setDepth(3);
    this.tweens.add({ targets: spark, x: art.x - Phaser.Math.Between(30, 90),
      y: 458 - Phaser.Math.Between(4, 26), alpha: 0, duration: 260, onComplete: () => spark.destroy() });
  },

  dust(count) {
    for (let i = 0; i < count; i++) {
      const d = this.add.circle(220, 458, Phaser.Math.Between(3, 7), 0xd8dedc, 0.7).setDepth(3);
      this.tweens.add({ targets: d, x: 220 + Phaser.Math.Between(-70, 30),
        y: 458 - Phaser.Math.Between(5, 35), alpha: 0, duration: 350, onComplete: () => d.destroy() });
    }
  },
};
