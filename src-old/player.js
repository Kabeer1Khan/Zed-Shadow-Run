import * as Phaser from "phaser";
import { RUN } from "./textures.js";

export default {
  buildPlayer() {
    // player = chhupa hua box, art = dikhne wala ninja
    this.player = this.add.rectangle(220, 390, 42, 133).setVisible(false);
    this.physics.add.existing(this.player);
    this.physics.add.collider(this.player, this.floor);
    this.art = this.add.sprite(220, 383, "idle").setScale(0.7).setDepth(2);
    this.anims.create({ key: "run", frames: RUN.map((key) => ({ key })), frameRate: 14, repeat: -1 });
  },

  setHitbox(low) {
    this.player.body.setSize(42, low ? 70 : 133, false);
    this.player.body.setOffset(0, low ? 63 : 0);
  },

  tap() {
    if (this.state === "dead") { if (this.canRestart) this.reset(); return; }
    if (this.state === "slide") this.endSlide();
    this.wantSlide = false;
    if (this.state === "charge" || this.jumps >= 2) return;
    this.timer?.remove();
    this.tweens.killTweensOf(this.art);
    this.art.setAngle(0).setScale(0.7).anims.stop();
    if (this.jumps === 0) {
      this.state = "charge";
      this.art.setTexture("slide").setScale(0.74, 0.62);
      this.timer = this.time.delayedCall(70, () => {
        this.jumps = 1;
        this.state = "air";
        this.player.body.setVelocityY(-650);
        this.art.setTexture("jump").setScale(0.64, 0.78).setAngle(Phaser.Math.Between(-10, 8));
        this.tweens.add({ targets: this.art, scaleX: 0.7, scaleY: 0.7, duration: 220 });
        this.dust(4);
      });
      return;
    }
    this.jumps = 2;
    this.state = "flip";
    this.player.body.setVelocityY(-650);
    const back = Math.random() < 0.6;
    this.art.setTexture(back ? "flip" : "roll").setAngle(back ? 180 : 0);
    this.tweens.add({ targets: this.art, angle: back ? -180 : 360, duration: 500,
      onComplete: () => this.art.setTexture("jump").setAngle(0) });
  },

  land() {
    const hard = this.jumps === 2;
    this.jumps = 0;
    this.tweens.killTweensOf(this.art);
    this.art.setAngle(0).setScale(0.7);
    this.state = "land";
    let wait = 40;
    if (hard) {
      wait = 260;
      this.art.setTexture("roll");
      this.tweens.add({ targets: this.art, angle: 360, duration: wait });
      this.dust(8);
    } else if (Math.random() < 0.5) {
      wait = 130;
      this.art.setTexture("slide").setScale(0.76, 0.62);
      this.tweens.add({ targets: this.art, scaleX: 0.7, scaleY: 0.7, duration: wait });
      this.dust(6);
    }
    this.timer = this.time.delayedCall(wait, () => { this.state = "run"; this.art.setAngle(0); });
    if (this.wantSlide) { this.wantSlide = false; this.slide(); }
  },

  slide() {
    if (["air", "flip", "charge"].includes(this.state)) {
      if (this.state !== "charge") this.player.body.setVelocityY(900);
      this.wantSlide = true;
      return;
    }
    if (this.state !== "run" && this.state !== "land") return;
    this.timer?.remove();
    this.tweens.killTweensOf(this.art);
    this.state = "slide";
    this.setHitbox(true);
    this.art.anims.stop();
    // 0 feet-first, 1 knee, 2 dive, 3 hip
    const n = Phaser.Math.RND.pick([0, 1, 2, 3].filter((i) => i !== this.lastSlide));
    this.lastSlide = n;
    const key = this.textures.exists("sl" + n) ? "sl" + n : "slide";
    this.art.setTexture(key).setScale(0.55, 0.7).setAngle(0);
    this.tweens.add({ targets: this.art, scaleX: 0.66, scaleY: 0.66, duration: 130, ease: "Back.out" });
    this.dust(8);
    this.timer = this.time.delayedCall(800, () => this.endSlide());
  },

  endSlide() {
    this.setHitbox(false);
    if (this.state !== "slide") return;
    this.tweens.killTweensOf(this.art);
    this.state = "run";
    this.art.setScale(0.7).setAngle(0);
  },

  updatePlayer() {
    const b = this.player.body;
    const down = b.blocked.down && b.velocity.y >= 0;
    if (down && (this.state === "air" || this.state === "flip")) this.land();
    if (this.state === "run") this.art.play("run", true);
    if (this.state === "slide") this.art.y = 461 - (this.art.displayHeight / 2) * 0.96;
    else this.art.y = b.bottom - (this.art.texture.key === "roll" ? 45 : (77 * this.art.scaleY) / 0.7);
  },

  die(thing) {
    if (this.state === "dead") return;
    const b = this.player.body, key = thing.texture.key;
    let part = "leg";
    if (key.startsWith("gate")) part = "head";
    else if (key === "bolt") {
      const rel = (thing.y - b.top) / b.height;
      part = rel > 0.68 ? "leg" : rel < 0.3 ? "head" : "chest";
    }
    this.state = "dead";
    this.timer?.remove();
    this.physics.pause();
    this.tweens.killTweensOf(this.art);
    this.art.anims.stop();
    this.art.setTexture("wall").setScale(0.7).setAngle(-20).setTint(0xff6666);
    this.cameras.main.shake(160, 0.01);
    this.tweens.add({
      targets: this.art, x: this.art.x - 45, y: 384, angle: 0, duration: 400, ease: "Quad.in",
      onComplete: () => {
        const hurt = this.textures.exists("hurt_" + part) ? "hurt_" + part : "slide";
        this.art.setTexture(hurt).clearTint();
        this.dust(10);
        this.tweens.add({ targets: this.art, scaleY: 0.68, y: 386, yoyo: true, repeat: -1, duration: 500 });
      },
    });
    this.time.delayedCall(900, () => { this.canRestart = true; this.overText.setVisible(true); });
  },
};
