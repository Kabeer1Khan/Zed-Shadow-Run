import { OFF } from "./config.js";
import * as Phaser from "phaser";

export default {
  drone() {
    if (this.bot) return;
    const d = this.add.image(1060 + OFF, 240, "drone").setDepth(3);
    d.setScale(175 / d.width);
    const W = d.displayWidth, Hd = d.displayHeight;
    const rotors = [[-0.32, -0.26, 0.27], [-0.07, -0.45, 0.4], [0.32, -0.06, 0.34]]
      .map(([x, y, w]) => ({ x, y, f: this.add.ellipse(0, 0, W * w, 4, 0x0d0f10, 0.9).setDepth(3) }));
    const eye = this.add.image(0, 0, "fog").setDepth(5).setBlendMode("ADD");
    const aim = this.add.graphics().setDepth(2);
    const homeX = Phaser.Math.Between(720, 850);
    let t = 0, shots = 0, nextShot = 1400, shot = null;

    const run = (time, delta) => {
      if (this.state === "dead") { aim.clear(); return; }
      t += delta;
      const before = d.x;
      if (shots < 3) d.x = Math.max(homeX, d.x - delta * 0.35);
      else d.x += delta * 0.35;
      d.y = 240 + Math.sin(t / 300) * 22;
      d.angle += ((d.x - before) * 1.5 - d.angle) * 0.1;
      const cos = Math.cos(d.rotation), sin = Math.sin(d.rotation);
      const at = (x, y) => [d.x + x * W * cos - y * Hd * sin, d.y + x * W * sin + y * Hd * cos];
      rotors.forEach((r, i) => r.f.setPosition(...at(r.x, r.y)).setAngle(d.angle)
        .setScale(Math.abs(Math.cos(t / 17 + i * 2)) + 0.1, 1));
      const [mx, my] = at(-0.16, 0.2);

      if (shots < 3 && !shot && t > nextShot - 500) {
        const type = Phaser.Math.RND.pick(["low", "aim", "head"]);
        shot = { type, color: type === "head" ? 0xffd23f : 0xff3030 };
      }
      aim.clear();
      eye.setPosition(mx, my).setTint(shot ? shot.color : 0xff3030)
        .setScale(shot ? 0.3 + Math.sin(t / 40) * 0.08 : 0.1);
      if (shot) {
        const tx = shot.type === "low" ? 430 : 220;
        const ty = shot.type === "low" ? 446 : shot.type === "head" ? 300 : 420;
        aim.lineStyle(1, shot.color, 0.5).lineBetween(mx, my, tx, ty);
        if (shot.type === "low") aim.lineBetween(tx, ty, 220, ty);
        if (t > nextShot) {
          this.fireBolt(mx, my, shot.type, shot.color);
          shot = null;
          shots++;
          nextShot += Phaser.Math.Between(1200, 1700);
        }
      }
      if (shots >= 3 && d.x > 1080 + OFF) { this.removeDrone(); this.next = 900; }
    };

    this.events.on("update", run);
    this.bot = { run, parts: [d, eye, aim, ...rotors.map((r) => r.f)] };
    this.next = Infinity;
  },

  removeDrone() {
    if (!this.bot) return;
    this.events.off("update", this.bot.run);
    this.bot.parts.forEach((p) => p.destroy());
    this.bot = null;
  },

  fireBolt(x, y, type, color) {
    const tx = type === "low" ? 430 : 220;
    const ty = type === "low" ? 446 : type === "head" ? 300 : 420;
    const b = this.things.create(x, y, "bolt").setTint(color).setDepth(4);
    b.body.setSize(18, 10);
    const a = Phaser.Math.Angle.Between(x, y, tx, ty);
    b.setRotation(a + Math.PI).setVelocity(Math.cos(a) * 520, Math.sin(a) * 520);
    const core = this.add.image(x, y, "core").setDepth(4);
    this.flash(x, y, color);

    let bounced = false, timer = 0;
    const move = (time, delta) => {
      core.setPosition(b.x, b.y).setRotation(b.rotation);
      if (this.state === "dead") return;
      if (type === "low" && !bounced && b.y >= ty) {
        bounced = true;
        b.body.reset(b.x, ty);
        b.setRotation(0).setVelocity(-520, 0);
        this.flash(b.x, 456, color);
      }
      timer += delta;
      if (timer > 25) {
        timer = 0;
        const trail = this.add.image(b.x, b.y, "bolt").setTint(color)
          .setRotation(b.rotation).setAlpha(0.45).setDepth(2);
        this.tweens.add({ targets: trail, alpha: 0, scaleY: 0.2, duration: 140,
          onComplete: () => trail.destroy() });
      }
      if (b.x < -60 - OFF || b.y > 458) b.destroy();
    };
    this.events.on("update", move);
    b.once("destroy", () => { this.events.off("update", move); core.destroy(); });
  },

  flash(x, y, color) {
    const f = this.add.image(x, y, "bolt").setTint(color).setScale(0.6, 2.2)
      .setBlendMode("ADD").setDepth(4);
    this.tweens.add({ targets: f, scale: 0.1, alpha: 0, duration: 180, onComplete: () => f.destroy() });
  },
};
