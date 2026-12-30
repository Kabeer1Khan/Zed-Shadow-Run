import * as Phaser from "phaser";

const H = Math.max(540, Math.round((960 * window.innerHeight) / window.innerWidth));
const RUN = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => "run" + i);
const POSES = ["idle", "jump", "flip", "slide", "roll", "wall", ...RUN];

class Game extends Phaser.Scene {
  preload() {
    ["bg_city", "spikes", "drone"].forEach((n) => this.load.image(n, `assets/${n}.png`));
    POSES.forEach((n) => this.load.image(n, `assets/ninja/ninja_${n}.png`));
  }

  // safed kinare saaf, aur ghoomne wale pose beech mein
  clean(key, center) {
    const img = this.textures.get(key).getSourceImage();
    const w = img.width, h = img.height;
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0);
    const data = g.getImageData(0, 0, w, h);
    const p = data.data;
    const a = p.filter((_, i) => i % 4 === 3);
    const clear = (x, y) => x < 0 || y < 0 || x >= w || y >= h || a[y * w + x] < 40;
    let top = h, bottom = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (p[i + 3] < 40) { p[i + 3] = 0; continue; }
        top = Math.min(top, y); bottom = Math.max(bottom, y);
        let edge = false;
        for (let dy = -2; dy <= 2; dy++)
          for (let dx = -2; dx <= 2; dx++) if (clear(x + dx, y + dy)) edge = true;
        if (edge && (p[i] + p[i + 1] + p[i + 2]) / 3 > 75) {
          p[i] = 28; p[i + 1] = 30; p[i + 2] = 38; p[i + 3] *= 0.7;
        }
      }
    g.clearRect(0, 0, w, h);
    g.putImageData(data, 0, center ? Math.round(h / 2 - (top + bottom) / 2) : 0);
    this.textures.remove(key);
    this.textures.addCanvas(key, c);
  }

  create() {
    POSES.forEach((n) => this.clean(n, n === "flip" || n === "roll"));
    const bh = this.textures.get("bg_city").getSourceImage().height;
    this.city = this.add.tileSprite(0, 540 - H, 960, H, "bg_city")
      .setOrigin(0).setTileScale(H / bh).setAlpha(0.55);
    this.cameras.main.setScroll(0, 540 - H);

    const ground = this.add.rectangle(480, 500, 960, 80, 0x0c0f10);
    this.add.rectangle(480, 460, 960, 4, 0xebf0ee);
    this.physics.add.existing(ground, true);

    // player = chhupa hua box, art = dikhne wala ninja
    this.player = this.add.rectangle(220, 390, 42, 133).setVisible(false);
    this.physics.add.existing(this.player);
    this.physics.add.collider(this.player, ground);
    this.art = this.add.sprite(220, 383, "idle").setScale(0.7).setDepth(2);

    this.anims.create({ key: "run", frames: RUN.map((key) => ({ key })), frameRate: 14, repeat: -1 });

    this.things = this.physics.add.group({ allowGravity: false });
    this.physics.add.overlap(this.player, this.things, (p, t) => this.die(t));

    const style = { fontSize: "28px", color: "#fff", align: "center" };
    this.scoreText = this.add.text(20, 20, "", style).setScrollFactor(0);
    this.overText = this.add.text(480, 160, "GAME OVER\nTap to restart", style)
      .setOrigin(0.5).setScrollFactor(0).setVisible(false);

    this.input.on("pointerdown", () => this.tap());
    this.input.keyboard.on("keydown-SPACE", () => this.tap());
    this.reset();
  }

  reset() {
    this.tweens.killAll();
    this.timer?.remove();
    this.things.clear(true, true);
    this.physics.resume();
    this.player.body.reset(220, 390);
    this.art.setPosition(220, 383).setAngle(0).setScale(0.7).clearTint();
    this.overText.setVisible(false);
    Object.assign(this, { state: "run", jumps: 0, score: 0, next: 1500, canRestart: false });
  }

  tap() {
    if (this.state === "dead") { if (this.canRestart) this.reset(); return; }
    if (this.state === "charge" || this.jumps >= 2) return;
    this.timer?.remove();
    this.tweens.killTweensOf(this.art);
    this.art.setAngle(0).setScale(0.7).anims.stop();

    if (this.jumps === 0) {
      // jump se pehle chhota sa warm up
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
  }

  land() {
    const hard = this.state === "flip" || this.jumps === 2;
    this.jumps = 0;
    this.tweens.killTweensOf(this.art);
    this.art.setAngle(0).setScale(0.7);
    this.state = "land";
    let wait = 40;
    if (hard) {
      // double jump ke baad roll
      wait = 260;
      this.art.setTexture("roll");
      this.tweens.add({ targets: this.art, angle: 360, duration: wait });
      this.dust(8);
    } else if (Math.random() < 0.5) {
      // kabhi kabhi ghutne mor kar landing
      wait = 130;
      this.art.setTexture("slide").setScale(0.76, 0.62);
      this.tweens.add({ targets: this.art, scaleX: 0.7, scaleY: 0.7, duration: wait });
      this.dust(6);
    }
    this.timer = this.time.delayedCall(wait, () => {
      this.state = "run";
      this.art.setAngle(0);
    });
  }

  dust(count) {
    for (let i = 0; i < count; i++) {
      const d = this.add.circle(220, 458, Phaser.Math.Between(3, 7), 0xd8dedc, 0.7);
      this.tweens.add({ targets: d, x: 220 + Phaser.Math.Between(-70, 30),
        y: 458 - Phaser.Math.Between(5, 35), alpha: 0, duration: 350,
        onComplete: () => d.destroy() });
    }
  }

  spike(x, scale) {
    const s = this.things.create(x, 465, "spikes").setOrigin(0.5, 1).setScale(scale);
    s.setFlipX(Math.random() < 0.5);
    s.body.setSize(s.width * 0.5, s.height * 0.6).setOffset(s.width * 0.25, s.height * 0.4);
    s.setVelocityX(-340);
  }

  addObstacle() {
    const type = Phaser.Math.Between(0, 3);
    if (type === 0) this.spike(1050, 0.22);        // chhota
    if (type === 1) this.spike(1050, 0.3);         // bara
    if (type === 2) { this.spike(1030, 0.2); this.spike(1090, 0.24); } // jora
    if (type === 3) {                              // drone: neeche se guzro
      const d = this.things.create(1060, 285, "drone");
      d.setScale(130 / d.width).setVelocityX(-400);
      d.body.setSize(d.width * 0.7, d.height * 0.4);
      this.tweens.add({ targets: d, angle: { from: -4, to: 4 }, yoyo: true, repeat: -1, duration: 300 });
    }
    this.next = Phaser.Math.Between(1300, 2300);
  }

  die(thing) {
    if (this.state === "dead") return;
    const fromTop = this.player.body.velocity.y > 100 &&
      this.player.body.bottom < thing.body.top + 35;
    this.state = "dead";
    this.timer?.remove();
    this.physics.pause();
    this.tweens.killTweensOf(this.art);
    this.art.anims.stop();
    this.art.setScale(0.7).setTint(0xff7777);
    this.cameras.main.shake(180, 0.012);

    if (fromTop) {
      // upar se gira: uchhal kar aage palti
      this.art.setTexture("roll").setAngle(0);
      this.tweens.add({ targets: this.art, x: 300, angle: 540, duration: 650 });
      this.tweens.chain({ targets: this.art, tweens: [
        { y: this.art.y - 90, duration: 260, ease: "Quad.out" },
        { y: 430, duration: 390, ease: "Quad.in" },
      ] });
    } else {
      // saamne se laga: peeche girna
      this.art.setTexture("wall").setAngle(0);
      this.tweens.add({ targets: this.art, x: 130, y: 432, angle: -90, duration: 450, ease: "Quad.in" });
    }
    this.time.delayedCall(700, () => {
      this.canRestart = true;
      this.overText.setVisible(true);
    });
  }

  update(time, delta) {
    if (this.state === "dead") return;
    this.score += delta * 0.01;
    this.scoreText.setText(Math.floor(this.score) + " m");
    this.next -= delta;
    if (this.next <= 0) this.addObstacle();
    this.city.tilePositionX += delta * 0.15;

    const b = this.player.body;
    const down = b.blocked.down && b.velocity.y >= 0;
    if (down && (this.state === "air" || this.state === "flip")) this.land();
    if (this.state === "run") this.art.play("run", true);

    const offset = this.art.texture.key === "roll" ? 45 : 77 * this.art.scaleY / 0.7;
    this.art.y = b.bottom - offset;
  }
}

// ===== UPGRADES =====
function makeTex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const g = scene.add.graphics();
  draw(g);
  g.generateTexture(key, w, h);
  g.destroy();
}

// seedhe, tez lohay ke kaante
Game.prototype.spike = function (x, scale) {
  makeTex(this, "trap", 200, 80, (g) => {
    for (let i = 0; i < 5; i++) {
      const l = i * 40;
      g.fillStyle(0x15191b).fillTriangle(l, 70, l + 20, 0, l + 40, 70);
      g.fillStyle(0xcfd8d8).fillTriangle(l + 20, 0, l + 20, 70, l + 30, 70);
    }
    g.fillStyle(0x0c0f10).fillRect(0, 68, 200, 12);
  });
  const s = this.things.create(x, 462, "trap").setOrigin(0.5, 1).setScale(scale * 2);
  s.body.setSize(170, 55).setOffset(15, 20);
  s.setVelocityX(-340);
};

const oldObstacle = Game.prototype.addObstacle;
Game.prototype.addObstacle = function () {
  if (Math.random() < 0.3) this.drone();
  else {
    const count = this.things.getLength();
    oldObstacle.call(this);
    // purane drone ko naye se badal do
    const last = this.things.getChildren()[count];
    if (last && last.texture.key === "drone") { last.destroy(); this.drone(); }
  }
};

// ghoomte par aur laser wala drone
Game.prototype.drone = function () {
  makeTex(this, "bot", 100, 40, (g) => {
    g.lineStyle(5, 0x15191b).lineBetween(8, 10, 92, 10);
    g.fillStyle(0x15191b).fillRoundedRect(26, 8, 48, 24, 10);
    g.fillRect(6, 4, 8, 12).fillRect(86, 4, 8, 12);
    g.fillStyle(0xff3030).fillCircle(38, 22, 5);
  });
  makeTex(this, "bolt", 44, 8, (g) => {
    g.fillStyle(0xff3030).fillRoundedRect(0, 0, 44, 8, 4);
    g.fillStyle(0xffffff).fillRect(6, 3, 32, 2);
  });

  const d = this.things.create(1060, 270, "bot").setDepth(3);
  d.body.setSize(60, 24).setOffset(20, 8);
  d.setVelocityX(-170);

  const fans = [-40, 40].map((dx) => ({
    dx, f: this.add.ellipse(0, 0, 44, 5, 0x15191b).setDepth(3),
  }));
  let t = 0, fired = false;
  const spin = (time, delta) => {
    if (this.state === "dead") return;
    t += delta;
    fans.forEach(({ dx, f }) =>
      f.setPosition(d.x + dx, d.y - 18).setScale(Math.abs(Math.sin(t / 25)) + 0.15, 1));
    if (!fired && d.x < 820) {
      fired = true;
      d.setTint(0xff8080); // fire se pehle warning
      this.time.delayedCall(400, () => {
        if (!d.active || this.state === "dead") return;
        d.clearTint();
        const b = this.things.create(d.x - 20, d.y + 10, "bolt").setDepth(3);
        b.body.setSize(20, 8);
        b.setRotation(Phaser.Math.Angle.Between(b.x, b.y, 220, 410));
        this.physics.moveTo(b, 220, 410, 520);
      });
    }
    if (d.x < -80) d.destroy();
  };
  this.events.on("update", spin);
  d.once("destroy", () => {
    this.events.off("update", spin);
    fans.forEach(({ f }) => f.destroy());
  });
  this.next = 2600;
};

// girne ki animation
Game.prototype.die = function (thing) {
  if (this.state === "dead") return;
  const fromTop = this.player.body.velocity.y > 100 &&
    this.player.body.bottom < thing.body.top + 35;
  this.state = "dead";
  this.timer?.remove();
  this.physics.pause();
  this.tweens.killTweensOf(this.art);
  this.art.anims.stop();
  this.art.setTexture(fromTop ? "jump" : "wall").setScale(0.7).setAngle(0).setTint(0xff7777);
  this.cameras.main.shake(150, 0.01);

  // upar se: aage munh ke bal. saamne se: peeche kamar ke bal
  const x = this.art.x + (fromTop ? 45 : -70);
  const angle = fromTop ? 95 : -90;
  this.tweens.add({ targets: this.art, x, angle, duration: 480, ease: "Sine.in" });
  this.tweens.chain({ targets: this.art, tweens: [
    { y: this.art.y - (fromTop ? 15 : 35), duration: 140, ease: "Quad.out" },
    { y: 432, duration: 340, ease: "Quad.in" },
    { y: 420, duration: 90, yoyo: true },
  ] });
  this.time.delayedCall(750, () => {
    this.canRestart = true;
    this.overText.setVisible(true);
  });
};

// ===== DRONE FIX =====
Game.prototype.drone = function () {
  if (this.bot) return;
  makeTex(this, "bot", 100, 40, (g) => {
    g.lineStyle(5, 0x15191b).lineBetween(8, 10, 92, 10);
    g.fillStyle(0x15191b).fillRoundedRect(26, 8, 48, 24, 10);
    g.fillRect(6, 4, 8, 12).fillRect(86, 4, 8, 12);
    g.fillStyle(0xff3030).fillCircle(38, 22, 5);
  });
  makeTex(this, "bolt", 44, 8, (g) => {
    g.fillStyle(0xff3030).fillRoundedRect(0, 0, 44, 8, 4);
    g.fillStyle(0xffffff).fillRect(6, 3, 32, 2);
  });

  const d = this.add.image(1060, 250, "bot").setScale(1.2).setDepth(3);
  const fans = [-48, 48].map((dx) => ({
    dx, f: this.add.ellipse(0, 0, 52, 6, 0x15191b).setDepth(3),
  }));
  let t = 0, shots = 0, nextShot = 1400;

  const run = (time, delta) => {
    if (this.state === "dead") return;
    t += delta;
    if (shots < 3) d.x = Math.max(800, d.x - delta * 0.35);
    else d.x += delta * 0.35;
    d.y = 250 + Math.sin(t / 250) * 12;
    fans.forEach(({ dx, f }) =>
      f.setPosition(d.x + dx, d.y - 22).setScale(Math.abs(Math.sin(t / 25)) + 0.15, 1));

    if (shots < 3) {
      if (t > nextShot - 400) d.setTint(0xff8080); // warning
      if (t > nextShot) {
        d.clearTint();
        const b = this.things.create(d.x - 40, 430, "bolt").setDepth(3);
        b.body.setSize(28, 8);
        b.setVelocityX(-480);
        const beam = this.add.line(0, 0, d.x, d.y + 15, b.x, b.y, 0xff3030)
          .setOrigin(0).setLineWidth(2);
        this.tweens.add({ targets: beam, alpha: 0, duration: 180,
          onComplete: () => beam.destroy() });
        shots++;
        nextShot += 1300;
      }
    } else if (d.x > 1080) {
      this.removeDrone();
      this.next = 900;
    }
  };

  this.events.on("update", run);
  this.bot = { d, fans, run };
  this.next = Infinity;
};

Game.prototype.removeDrone = function () {
  if (!this.bot) return;
  const { d, fans, run } = this.bot;
  this.events.off("update", run);
  d.destroy();
  fans.forEach(({ f }) => f.destroy());
  this.bot = null;
};

const oldReset = Game.prototype.reset;
Game.prototype.reset = function () {
  this.removeDrone();
  oldReset.call(this);
};

// ===== RANDOM DRONE FIRE =====
Game.prototype.drone = function () {
  if (this.bot) return;
  makeTex(this, "bot", 100, 40, (g) => {
    g.lineStyle(5, 0x15191b).lineBetween(8, 10, 92, 10);
    g.fillStyle(0x15191b).fillRoundedRect(26, 8, 48, 24, 10);
    g.fillRect(6, 4, 8, 12).fillRect(86, 4, 8, 12);
    g.fillStyle(0xff3030).fillCircle(38, 22, 5);
  });
  makeTex(this, "bolt", 44, 8, (g) => {
    g.fillStyle(0xffffff).fillRoundedRect(0, 0, 44, 8, 4);
  });

  const d = this.add.image(1060, 240, "bot").setScale(1.2).setDepth(3);
  const fans = [-48, 48].map((dx) => ({
    dx, f: this.add.ellipse(0, 0, 52, 6, 0x15191b).setDepth(3),
  }));
  const homeX = Phaser.Math.Between(720, 850);
  let t = 0, shots = 0, nextShot = 1400, shot = null;

  const run = (time, delta) => {
    if (this.state === "dead") return;
    t += delta;
    if (shots < 3) d.x = Math.max(homeX, d.x - delta * 0.35);
    else d.x += delta * 0.35;
    d.y = 240 + Math.sin(t / 300) * 25;
    fans.forEach(({ dx, f }) =>
      f.setPosition(d.x + dx, d.y - 22).setScale(Math.abs(Math.sin(t / 25)) + 0.15, 1));

    // pehle nishana (line), phir goli
    if (shots < 3 && !shot && t > nextShot - 500) {
      const type = Phaser.Math.RND.pick(["low", "aim", "head"]);
      const color = type === "head" ? 0xffd23f : 0xff3030;
      const x = d.x - 40;
      const y = type === "low" ? 440 : type === "head" ? 300 : d.y + 15;
      const endY = type === "aim" ? 440 : y;
      const line = this.add.line(0, 0, x, y, 220, endY, color, 0.45)
        .setOrigin(0).setLineWidth(1);
      this.time.delayedCall(500, () => line.destroy());
      shot = { type, color, x, y, endY };
      d.setTint(color);
    }

    if (shot && t > nextShot) {
      const b = this.things.create(shot.x, shot.y, "bolt").setTint(shot.color).setDepth(3);
      b.body.setSize(28, 8);
      b.setRotation(Phaser.Math.Angle.Between(220, shot.endY, shot.x, shot.y));
      this.physics.moveTo(b, 220, shot.endY, 480);
      this.time.delayedCall(shot.type === "aim" ? (shot.x - 180) / 0.45 : 2500,
        () => b.destroy());
      d.clearTint();
      shot = null;
      shots++;
      nextShot += Phaser.Math.Between(1100, 1600);
    }

    if (shots >= 3 && d.x > 1080) {
      this.removeDrone();
      this.next = 900;
    }
  };

  this.events.on("update", run);
  this.bot = { d, fans, run };
  this.next = Infinity;
};

// ===== REALISTIC LASER =====
function glowTex(scene, key, w, h, rx, ry, alpha) {
  if (scene.textures.exists(key)) return;
  const t = scene.textures.createCanvas(key, w, h);
  const g = t.getContext();
  g.translate(w / 2, h / 2);
  g.scale(rx, ry);
  const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.4, `rgba(255,255,255,${alpha})`);
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.beginPath();
  g.arc(0, 0, 1, 0, Math.PI * 2);
  g.fill();
  t.refresh();
}

const oldCreate = Game.prototype.create;
Game.prototype.create = function () {
  glowTex(this, "bolt", 96, 28, 48, 14, 0.6);   // bahar ki roshni
  glowTex(this, "core", 64, 10, 32, 4, 0.95);   // andar ki safed lakeer
  oldCreate.call(this);

  const make = this.things.create.bind(this.things);
  this.things.create = (x, y, key, ...rest) => {
    const b = make(x, y, key, ...rest);
    if (key !== "bolt") return b;

    const core = this.add.image(x, y, "core").setDepth(4);
    let color = null, timer = 0;
    const follow = (time, delta) => {
      core.setPosition(b.x, b.y).setRotation(b.rotation);
      if (color === null) {
        color = b.tintTopLeft;
        const flash = this.add.image(b.x, b.y, "bolt").setTint(color)
          .setScale(0.6, 2.2).setBlendMode("ADD").setDepth(4);
        this.tweens.add({ targets: flash, scale: 0.1, alpha: 0, duration: 160,
          onComplete: () => flash.destroy() });
      }
      if (this.state === "dead") return;
      timer += delta;
      if (timer < 25) return;
      timer = 0;
      const trail = this.add.image(b.x, b.y, "bolt").setTint(color)
        .setRotation(b.rotation).setAlpha(0.45).setDepth(2);
      this.tweens.add({ targets: trail, alpha: 0, scaleY: 0.2, duration: 140,
        onComplete: () => trail.destroy() });
    };
    this.events.on("postupdate", follow);
    b.once("destroy", () => {
      this.events.off("postupdate", follow);
      core.destroy();
    });
    return b;
  };
};

// ===== DEATH + CAMERA =====
Game.prototype.die = function () {
  if (this.state === "dead") return;
  this.state = "dead";
  this.timer?.remove();
  this.physics.pause();
  this.tweens.killTweensOf(this.art);
  this.art.anims.stop();
  this.art.setTexture("wall").setScale(0.7).setAngle(0).setTint(0xff5555);
  this.cameras.main.shake(160, 0.012);
  this.time.delayedCall(140, () => this.art.clearTint());

  const x = this.art.x - 80;
  this.tweens.add({ targets: this.art, x, angle: -55, duration: 420 });
  this.tweens.chain({
    targets: this.art,
    tweens: [
      { y: this.art.y - 45, duration: 170, ease: "Quad.out" },
      { y: 430, duration: 250, ease: "Quad.in",
        onComplete: () => {
          this.art.setTexture("idle").setAngle(-90);
          this.cameras.main.shake(100, 0.008);
          for (let i = 0; i < 14; i++) {
            const d = this.add.circle(x + Phaser.Math.Between(-60, 60), 455,
              Phaser.Math.Between(4, 9), 0xd8dedc, 0.7).setDepth(3);
            this.tweens.add({ targets: d, x: d.x + Phaser.Math.Between(-40, 40),
              y: 455 - Phaser.Math.Between(10, 40), alpha: 0, duration: 550,
              onComplete: () => d.destroy() });
          }
        } },
      { x: x - 18, y: 414, duration: 110, ease: "Quad.out" },
      { x: x - 30, y: 430, duration: 130, ease: "Quad.in" },
    ],
  });
  this.time.delayedCall(900, () => {
    this.canRestart = true;
    this.overText.setVisible(true);
  });
};

const createBeforeCam = Game.prototype.create;
Game.prototype.create = function () {
  createBeforeCam.call(this);

  // zoom out par kinare khali na dikhein
  const bh = this.textures.get("bg_city").getSourceImage().height;
  this.city.setPosition(-240, 340 - H).setSize(1440, H + 200)
    .setTileScale((H + 200) / bh);
  this.add.rectangle(480, 660, 1600, 400, 0x0c0f10);
  this.add.rectangle(480, 460, 1600, 4, 0xebf0ee);

  const cam = this.cameras.main;
  this.events.on("postupdate", (time, delta) => {
    let target = 1;
    if (this.state === "air") target = 0.94;
    if (this.state === "flip") target = 0.86;
    if (this.state === "land") target = 1.06;
    if (this.state === "dead") target = 1.12;
    cam.setZoom(cam.zoom + (target - cam.zoom) * Math.min(1, delta * 0.006));

    // score aur game over screen par apni jaga rahein
    const z = cam.zoom;
    const fix = (o, x, y) =>
      o.setPosition(480 + (x - 480) / z, H / 2 + (y - H / 2) / z).setScale(1 / z);
    fix(this.scoreText, 20, 20);
    fix(this.overText, 480, 160);
  });
};

// ===== DEATH PHYSICS =====
// jism ke mote hisson ke points (patli talwar shamil nahi)
function solidPoints(scene, key) {
  const c = scene.textures.get(key).getSourceImage();
  const w = c.width, h = c.height;
  const p = c.getContext("2d").getImageData(0, 0, w, h).data;
  const on = (x, y) => p[(y * w + x) * 4 + 3] > 120;
  const pts = [];
  for (let y = 6; y < h - 6; y += 2)
    for (let x = 6; x < w - 6; x += 2)
      if (on(x, y) && on(x - 5, y) && on(x + 5, y) && on(x, y - 5) && on(x, y + 5))
        pts.push({ x: x - w / 2, y: y + 5 - h / 2 });
  return pts;
}

Game.prototype.die = function () {
  if (this.state === "dead") return;
  this.state = "dead";
  this.timer?.remove();
  this.physics.pause();
  this.tweens.killTweensOf(this.art);
  this.art.anims.stop();
  this.art.setTexture("wall").setScale(0.7).setAngle(0).setTint(0xff5555);
  this.cameras.main.shake(160, 0.012);
  this.time.delayedCall(140, () => this.art.clearTint());

  let pts = solidPoints(this, "wall");
  let vx = -240, vy = -320, hit = false;

  const fall = (time, delta) => {
    if (this.state !== "dead") { this.events.off("postupdate", fall); return; }
    const dt = Math.min(delta, 32) / 1000;
    vy += 1800 * dt;
    this.art.x += vx * dt;
    this.art.y += vy * dt;
    this.art.angle = Math.max(-90, this.art.angle - (hit ? 420 : 170) * dt);

    const a = this.art.rotation;
    let low = 0;
    for (const q of pts)
      low = Math.max(low, q.x * Math.sin(a) + q.y * Math.cos(a));
    const floor = 461 - low * this.art.scaleY;

    if (this.art.y >= floor || (hit && vy >= 0 && floor - this.art.y < 6)) {
      this.art.y = floor;
      if (!hit) {
        hit = true;
        this.art.setTexture("idle");
        pts = solidPoints(this, "idle");
        this.cameras.main.shake(100, 0.008);
        for (let i = 0; i < 12; i++) {
          const d = this.add.circle(this.art.x + Phaser.Math.Between(-60, 60), 456,
            Phaser.Math.Between(4, 8), 0xd8dedc, 0.7).setDepth(3);
          this.tweens.add({ targets: d, y: d.y - Phaser.Math.Between(10, 35),
            alpha: 0, duration: 500, onComplete: () => d.destroy() });
        }
      }
      vy = vy > 150 ? -vy * 0.25 : 0;
      vx *= Math.pow(0.02, dt);
    }
  };
  this.events.on("postupdate", fall);

  this.time.delayedCall(900, () => {
    this.canRestart = true;
    this.overText.setVisible(true);
  });
};

// ===== HURT, NOT DEAD =====
Game.prototype.die = function (thing) {
  if (this.state === "dead") return;
  const b = this.player.body;
  const rel = thing ? (thing.y - b.top) / b.height : 0.5;
  const part = thing?.texture.key !== "bolt" || rel > 0.68 ? "leg"
    : rel < 0.3 ? "head" : "chest";

  this.state = "dead";
  this.timer?.remove();
  this.physics.pause();
  this.tweens.killTweensOf(this.art);
  this.art.anims.stop();
  this.art.setTexture("wall").setScale(0.7).setAngle(-15).setTint(0xff6666);
  this.cameras.main.shake(160, 0.01);

  const x = this.art.x - 45;
  this.tweens.add({
    targets: this.art, x, y: 383, angle: 0, duration: 380, ease: "Quad.out",
    onComplete: () => {
      this.art.setTexture("slide").clearTint();
      // saans lena (pair zameen par hi rehte hain)
      this.tweens.add({ targets: this.art, scaleY: 0.675, y: 385,
        yoyo: true, repeat: -1, duration: 450 });

      const spot = { head: [20, -5], chest: [8, 25], leg: [2, 55] }[part];
      this.wound = this.add.circle(x + spot[0], 383 + spot[1], 6, 0xff2a2a)
        .setDepth(5);
      this.tweens.add({ targets: this.wound, alpha: 0.35, scale: 1.5,
        yoyo: true, repeat: -1, duration: 450 });
    },
  });

  this.time.delayedCall(800, () => {
    this.canRestart = true;
    this.overText.setVisible(true);
  });
};

const resetBeforeHurt = Game.prototype.reset;
Game.prototype.reset = function () {
  this.wound?.destroy();
  resetBeforeHurt.call(this);
};

// ===== HURT POSES =====
const preloadBeforeHurt = Game.prototype.preload;
Game.prototype.preload = function () {
  preloadBeforeHurt.call(this);
  this.load.image("hurtsheet", "assets/ninja_hurt.jpeg");
};

function cutHurt(scene) {
  if (!scene.textures.exists("hurtsheet") || scene.textures.exists("hurt_leg")) return;
  const img = scene.textures.get("hurtsheet").getSourceImage();
  const w = img.width, h = img.height;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, w, h);
  const p = data.data;
  const bg = [p[0], p[1], p[2]];
  const cols = new Array(w).fill(0);
  for (let i = 0; i < p.length; i += 4) {
    const dist = Math.hypot(p[i] - bg[0], p[i + 1] - bg[1], p[i + 2] - bg[2]);
    p[i + 3] = Math.max(0, Math.min(255, (dist - 25) * 10));
    if (p[i + 3] > 200) cols[(i / 4) % w]++;
  }
  g.putImageData(data, 0, 0);

  const parts = [];
  let start = -1;
  for (let x = 0; x <= w; x++) {
    if (x < w && cols[x] > 2) { if (start < 0) start = x; }
    else if (start >= 0) { parts.push([start, x - start]); start = -1; }
  }
  const three = parts.sort((a, b) => b[1] - a[1]).slice(0, 3).sort((a, b) => a[0] - b[0]);

  three.forEach(([x, width], n) => {
    const col = g.getImageData(x, 0, width, h).data;
    let top = h, bottom = 0;
    for (let i = 3; i < col.length; i += 4)
      if (col[i] > 200) {
        const y = Math.floor(i / 4 / width);
        top = Math.min(top, y); bottom = Math.max(bottom, y);
      }
    const height = bottom - top + 1;
    const s = 145 / height;
    const fw = Math.ceil(Math.max(172, width * s));
    const t = scene.textures.createCanvas("hurt_" + ["head", "chest", "leg"][n], fw, 224);
    t.getContext().drawImage(c, x, top, width, height,
      (fw - width * s) / 2, 222 - 145, width * s, 145);
    t.refresh();
  });
}

const createBeforeHurtArt = Game.prototype.create;
Game.prototype.create = function () {
  cutHurt(this);
  createBeforeHurtArt.call(this);
};

Game.prototype.die = function (thing) {
  if (this.state === "dead") return;
  const b = this.player.body;
  const rel = thing ? (thing.y - b.top) / b.height : 1;
  const part = thing?.texture.key !== "bolt" || rel > 0.68 ? "leg"
    : rel < 0.3 ? "head" : "chest";

  this.state = "dead";
  this.timer?.remove();
  this.physics.pause();
  this.tweens.killTweensOf(this.art);
  this.art.anims.stop();
  this.art.setTexture("wall").setScale(0.7).setAngle(-20).setTint(0xff6666);
  this.cameras.main.shake(160, 0.01);

  this.tweens.add({
    targets: this.art, x: this.art.x - 45, y: 384, angle: 0,
    duration: 400, ease: "Quad.in",
    onComplete: () => {
      const key = this.textures.exists("hurt_" + part) ? "hurt_" + part : "slide";
      this.art.setTexture(key).clearTint();
      this.cameras.main.shake(90, 0.006);
      this.dust(10);
      this.tweens.add({ targets: this.art, scaleY: 0.68, y: 386,
        yoyo: true, repeat: -1, duration: 500 });
    },
  });
  this.time.delayedCall(900, () => {
    this.canRestart = true;
    this.overText.setVisible(true);
  });
};

// ===== ATMOSPHERE + NEW SPIKES =====
const preloadBeforeAtmo = Game.prototype.preload;
Game.prototype.preload = function () {
  preloadBeforeAtmo.call(this);
  this.load.image("groundtex", "assets/ground.jpg");
};

function canvasTex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const t = scene.textures.createCanvas(key, w, h);
  draw(t.getContext());
  t.refresh();
}

const createBeforeAtmo = Game.prototype.create;
Game.prototype.create = function () {
  createBeforeAtmo.call(this);
  glowTex(this, "fog", 256, 128, 128, 64, 0.5);
  canvasTex(this, "ray", 300, 700, (g) => {
    const fade = g.createLinearGradient(0, 0, 0, 700);
    fade.addColorStop(0, "rgba(220,235,235,0.5)");
    fade.addColorStop(1, "rgba(220,235,235,0)");
    g.fillStyle = fade;
    g.filter = "blur(14px)";
    g.beginPath();
    g.moveTo(200, 0); g.lineTo(260, 0); g.lineTo(130, 700); g.lineTo(20, 700);
    g.fill();
  });
  canvasTex(this, "vig", 960, H, (g) => {
    const r = g.createRadialGradient(480, H / 2, H * 0.3, 480, H / 2, 700);
    r.addColorStop(0, "rgba(0,0,0,0)");
    r.addColorStop(1, "rgba(0,0,0,0.7)");
    g.fillStyle = r;
    g.fillRect(0, 0, 960, H);
  });

  // roshni ki lakeerein
  [520, 700, 860].forEach((x, i) => {
    const ray = this.add.image(x, 540 - H, "ray").setOrigin(0.7, 0)
      .setAlpha(0.25).setBlendMode("ADD").setDepth(1);
    ray.setDisplaySize(300, H - 60);
    this.tweens.add({ targets: ray, alpha: 0.55, yoyo: true, repeat: -1,
      duration: 2200 + i * 700 });
  });

  let ground = null;
  if (this.textures.exists("groundtex"))
    ground = this.add.tileSprite(480, 541, 1600, 158, "groundtex")
      .setTileScale(0.25).setTint(0x4d575a).setDepth(0.5);

  const fog = [0, 1, 2, 3, 4].map((i) =>
    this.add.image(i * 260, 440, "fog").setScale(2, 1).setAlpha(0.3).setDepth(4));
  const motes = Array.from({ length: 35 }, () =>
    this.add.circle(Phaser.Math.Between(0, 960), Phaser.Math.Between(540 - H, 450),
      Phaser.Math.Between(1, 2), 0xffffff, 0.45).setDepth(4));

  const vig = this.add.image(480, H / 2, "vig").setScrollFactor(0).setDepth(8);
  this.scoreText.setDepth(10);
  this.overText.setDepth(10);

  this.events.on("postupdate", (time, delta) => {
    vig.setScale(1 / this.cameras.main.zoom);
    const run = this.state === "dead" ? 0 : 1;
    if (ground) ground.tilePositionX += (delta * 0.34 * run) / 0.25;
    fog.forEach((f) => {
      f.x -= delta * (0.03 + 0.08 * run);
      if (f.x < -300) f.x += 1500;
    });
    motes.forEach((m) => {
      m.x -= delta * (0.02 + 0.05 * run);
      m.y += Math.sin((time + m.x * 9) / 600) * 0.2;
      if (m.x < -10) m.x = 970;
    });
  });
};

// har dafa random shape ke kaante
Game.prototype.spike = function (x, scale) {
  const n = Phaser.Math.Between(0, 8);
  const key = "sp" + n;
  makeTex(this, key, 200, 80, (g) => {
    const style = n % 3; // 0 blades, 1 crystal, 2 sariya
    const count = style === 2 ? 8 : Phaser.Math.Between(4, 6);
    const w = 180 / count;
    for (let i = 0; i < count; i++) {
      const l = 10 + i * w;
      const top = Phaser.Math.Between(2, 30);
      const tip = l + w / 2 + (style === 0 ? 0 : Phaser.Math.Between(-12, 12));
      if (style === 2) {
        g.lineStyle(7, 0x15191b).lineBetween(l + w / 2, 72, tip, top);
        g.lineStyle(2, 0xbfc8c8).lineBetween(l + w / 2 + 1, 70, tip + 1, top);
        continue;
      }
      const wide = style === 1 ? w * 0.3 : 0;
      g.fillStyle(0x15191b)
        .fillTriangle(l - wide, 72, tip, top, l + w + wide, 72);
      g.fillStyle(style === 1 ? 0x6f8588 : 0xcfd8d8)
        .fillTriangle(tip, top, l + w / 2, 72, l + w * 0.8, 72);
    }
    g.fillStyle(0x0c0f10).fillRoundedRect(0, 68, 200, 12, 5);
  });
  const s = this.things.create(x, 462, key).setOrigin(0.5, 1).setScale(scale * 2);
  s.body.setSize(170, 55).setOffset(15, 20);
  s.setVelocityX(-340);
};

// ===== REAL DRONE =====
const droneBeforeFinal = Game.prototype.drone;
Game.prototype.drone = function () {
  if (this.bot) return;
  droneBeforeFinal.call(this);
  const { d, fans } = this.bot;
  fans.forEach(({ f }) => f.setVisible(false));
  d.setTexture("drone").setScale(1).setScale(175 / d.width);
  const W = d.displayWidth, Hd = d.displayHeight;

  // [x, y, chaurai] image ke hisaab se
  const rotors = [[-0.32, -0.26, 0.27], [-0.07, -0.45, 0.4], [0.32, -0.06, 0.34]]
    .map(([x, y, w]) => ({
      x, y,
      blur: this.add.ellipse(0, 0, W * w, 7, 0xc5d0d0, 0.18).setDepth(3),
      blade: this.add.ellipse(0, 0, W * w, 3, 0x0d0f10, 0.9).setDepth(3),
    }));
  const light = this.add.image(0, 0, "ray").setOrigin(0.7, 0).setDepth(2)
    .setDisplaySize(110, 210).setAlpha(0.28).setBlendMode("ADD");
  const eye = this.add.image(0, 0, "fog").setDepth(4).setBlendMode("ADD");

  let t = 0, lastX = d.x;
  const dress = (time, delta) => {
    t += delta;
    const warn = d.isTinted && d.tintTopLeft !== 0xffffff;
    if (warn) this.bot.color = d.tintTopLeft;
    const color = warn ? this.bot?.color : 0xff3030;
    d.clearTint();

    const tilt = Phaser.Math.Clamp((d.x - lastX) * 4, -12, 12);
    lastX = d.x;
    d.angle += (tilt + Math.sin(t / 180) * 2 - d.angle) * 0.1;

    const cos = Math.cos(d.rotation), sin = Math.sin(d.rotation);
    const at = (x, y) => [d.x + x * W * cos - y * Hd * sin,
      d.y + x * W * sin + y * Hd * cos];

    rotors.forEach((r, i) => {
      const [x, y] = at(r.x, r.y);
      r.blur.setPosition(x, y).setAngle(d.angle)
        .setAlpha(Phaser.Math.FloatBetween(0.1, 0.25));
      r.blade.setPosition(x, y).setAngle(d.angle)
        .setScale(Math.abs(Math.cos(t / 17 + i * 2)), 1);
    });
    eye.setPosition(...at(-0.07, -0.05)).setTint(color)
      .setScale(warn ? 0.45 + Math.sin(t / 40) * 0.1 : 0.14);
    light.setPosition(...at(-0.15, 0.3)).setAngle(Math.sin(t / 700) * 14);
  };

  this.events.on("postupdate", dress);
  d.once("destroy", () => {
    this.events.off("postupdate", dress);
    rotors.forEach((r) => { r.blur.destroy(); r.blade.destroy(); });
    light.destroy();
    eye.destroy();
  });
};

// ===== MUZZLE FIRE =====
Game.prototype.fireBolt = function (x, y, type, color) {
  const tx = type === "low" ? 430 : 220;
  const ty = type === "low" ? 446 : type === "head" ? 300 : 420;
  const b = this.things.create(x, y, "bolt").setTint(color).setDepth(4);
  b.body.setSize(18, 10);
  const a = Phaser.Math.Angle.Between(x, y, tx, ty);
  b.setRotation(a + Math.PI).setVelocity(Math.cos(a) * 520, Math.sin(a) * 520);

  let bounced = false;
  const move = () => {
    if (this.state === "dead") return;
    if (type === "low" && !bounced && b.y >= ty) {
      bounced = true;
      b.body.reset(b.x, ty);
      b.setRotation(0).setVelocity(-520, 0);
      const s = this.add.image(b.x, 456, "fog").setTint(color)
        .setScale(0.4).setBlendMode("ADD").setDepth(4);
      this.tweens.add({ targets: s, scale: 0.05, alpha: 0, duration: 220,
        onComplete: () => s.destroy() });
    }
    if (b.x < -60 || b.y > 458) b.destroy();
  };
  this.events.on("update", move);
  b.once("destroy", () => this.events.off("update", move));
};

Game.prototype.drone = function () {
  if (this.bot) return;
  const d = this.add.image(1060, 240, "drone").setDepth(3);
  d.setScale(175 / d.width);
  const W = d.displayWidth, Hd = d.displayHeight;
  const rotors = [[-0.32, -0.26, 0.27], [-0.07, -0.45, 0.4], [0.32, -0.06, 0.34]]
    .map(([x, y, w]) => ({ x, y,
      f: this.add.ellipse(0, 0, W * w, 4, 0x0d0f10, 0.9).setDepth(3) }));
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
    const at = (x, y) => [d.x + x * W * cos - y * Hd * sin,
      d.y + x * W * sin + y * Hd * cos];
    rotors.forEach((r, i) => r.f.setPosition(...at(r.x, r.y)).setAngle(d.angle)
      .setScale(Math.abs(Math.cos(t / 17 + i * 2)) + 0.1, 1));
    const [mx, my] = at(-0.16, 0.2); // camera = mooh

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
    if (shots >= 3 && d.x > 1080) {
      this.removeDrone();
      this.next = 900;
    }
  };

  this.events.on("update", run);
  d.once("destroy", () => {
    rotors.forEach((r) => r.f.destroy());
    eye.destroy();
    aim.destroy();
  });
  this.bot = { d, fans: [], run };
  this.next = Infinity;
};

// ===== SLIDE =====
Game.prototype.slide = function () {
  if (this.state === "air" || this.state === "flip" || this.state === "charge") {
    if (this.state !== "charge") this.player.body.setVelocityY(900);
    this.wantSlide = true;
    return;
  }
  if (this.state !== "run" && this.state !== "land") return;
  this.timer?.remove();
  this.tweens.killTweensOf(this.art);
  this.state = "slide";
  this.player.body.setSize(42, 70, false);
  this.player.body.setOffset(0, 63);
  this.art.anims.stop();
  this.art.setTexture("slide").setScale(0.72, 0.64).setAngle(-8);
  this.dust(8);
  this.time.delayedCall(220, () => this.state === "slide" && this.dust(5));
  this.timer = this.time.delayedCall(650, () => this.endSlide());
};

Game.prototype.endSlide = function () {
  this.player.body.setSize(42, 133, false);
  this.player.body.setOffset(0, 0);
  if (this.state !== "slide") return;
  this.state = "run";
  this.art.setScale(0.7).setAngle(0);
};

const tapBeforeSlide = Game.prototype.tap;
Game.prototype.tap = function () {
  const p = this.input.activePointer;
  if (this.state !== "dead" && p.isDown && p.x < 220 && p.y > H - 220) {
    this.slide();
    return;
  }
  if (this.state === "slide") this.endSlide();
  this.wantSlide = false;
  tapBeforeSlide.call(this);
};

const landBeforeSlide = Game.prototype.land;
Game.prototype.land = function () {
  landBeforeSlide.call(this);
  if (this.wantSlide) {
    this.wantSlide = false;
    this.slide();
  }
};

const resetBeforeSlide = Game.prototype.reset;
Game.prototype.reset = function () {
  this.wantSlide = false;
  this.endSlide();
  resetBeforeSlide.call(this);
};

// latakta hua beam
Game.prototype.gate = function () {
  const tall = H - 540 + 475;
  makeTex(this, "gate", 70, tall, (g) => {
    g.fillStyle(0x15191b).fillRect(12, 0, 46, tall);
    g.lineStyle(3, 0x5d6a6d);
    for (let y = 0; y < tall - 50; y += 40)
      g.lineBetween(14, y, 56, y + 40).lineBetween(56, y, 14, y + 40);
    g.fillStyle(0x0c0f10).fillRect(0, tall - 30, 70, 30);
    g.fillStyle(0xff3030).fillRect(4, tall - 7, 62, 5);
  });
  const s = this.things.create(1050, 375, "gate").setOrigin(0.5, 1).setDepth(1);
  s.setVelocityX(-340);
  this.next = 1700;
};

const obstacleBeforeSlide = Game.prototype.addObstacle;
Game.prototype.addObstacle = function () {
  if (!this.bot && Math.random() < 0.25) this.gate();
  else obstacleBeforeSlide.call(this);
};

const dieBeforeSlide = Game.prototype.die;
Game.prototype.die = function (thing) {
  if (this.state === "dead") return;
  if (thing?.texture.key === "gate")
    thing = { y: this.player.body.top, texture: { key: "bolt" } };
  dieBeforeSlide.call(this, thing);
};

const createBeforeSlide = Game.prototype.create;
Game.prototype.create = function () {
  createBeforeSlide.call(this);
  this.input.keyboard.on("keydown-DOWN", () => this.slide());
  this.input.keyboard.on("keydown-S", () => this.slide());

  const btn = this.add.container(90, H - 90, [
    this.add.circle(0, 0, 55, 0x0c0f10, 0.6).setStrokeStyle(3, 0xebf0ee),
    this.add.triangle(30, 30, 0, 0, 50, 0, 25, 34, 0xebf0ee),
  ]).setDepth(10).setScrollFactor(0);
  this.events.on("postupdate", () => {
    const z = this.cameras.main.zoom;
    btn.setPosition(480 + (90 - 480) / z, H / 2 + (H / 2 - 90) / z).setScale(1 / z);
  });
};

// ===== SWIPE + VARIETY =====
Game.prototype.tap = function () {
  if (this.state === "slide") this.endSlide();
  this.wantSlide = false;
  tapBeforeSlide.call(this);
};

const slideBeforeSwipe = Game.prototype.slide;
Game.prototype.slide = function () {
  const was = this.state;
  slideBeforeSwipe.call(this);
  if (was !== "slide" && this.state === "slide") {
    this.timer.remove();
    this.timer = this.time.delayedCall(800, () => this.endSlide());
  }
};

const createBeforeSwipe = Game.prototype.create;
Game.prototype.create = function () {
  createBeforeSwipe.call(this);
  this.children.list.filter((o) => o.type === "Container")
    .forEach((o) => o.destroy());
  this.input.keyboard.off("keydown-S");
  this.input.off("pointerdown");

  let startY = null;
  this.input.on("pointerdown", (p) => {
    if (!p.wasTouch || this.state === "dead") this.tap();
    else startY = p.y;
  });
  this.input.on("pointermove", (p) => {
    if (startY !== null && p.y - startY > 40) {
      startY = null;
      this.slide();
    }
  });
  this.input.on("pointerup", () => {
    if (startY !== null) this.tap(); // swipe nahi, sirf tap
    startY = null;
  });
};

// latakne wali rukawatein
Game.prototype.hanger = function (kind) {
  const bottom = Phaser.Math.RND.pick([350, 362, 374, 385]);
  const [w, h] = { beam: [70, 30], sign: [120, 60], pipe: [150, 36] }[kind];
  const tall = bottom - (540 - H) + 150;
  const key = `gate_${kind}_${bottom}`;
  makeTex(this, key, w, tall, (g) => {
    const top = tall - h;
    if (kind === "beam") {
      g.fillStyle(0x15191b).fillRect(14, 0, 42, tall);
      g.lineStyle(3, 0x5d6a6d);
      for (let y = 0; y < top - 40; y += 40)
        g.lineBetween(16, y, 54, y + 40).lineBetween(54, y, 16, y + 40);
    } else {
      g.lineStyle(3, 0x2b3235)
        .lineBetween(15, 0, 15, top).lineBetween(w - 15, 0, w - 15, top);
    }
    g.fillStyle(0x0c0f10).fillRoundedRect(0, top, w, h, kind === "pipe" ? 16 : 4);
    if (kind === "sign")
      g.lineStyle(3, 0xcfd8d8).strokeRect(8, top + 8, w - 16, h - 20);
    if (kind === "pipe")
      g.fillStyle(0x7d8b8e).fillRect(10, top + 7, w - 20, 5);
    g.fillStyle(0xff3030).fillRect(6, tall - 6, w - 12, 4);
  });
  const s = this.things.create(1080, bottom, key).setOrigin(0.5, 1).setDepth(1);
  s.body.setSize(w, h).setOffset(0, tall - h);
  s.setVelocityX(-340);
};

Game.prototype.addObstacle = function () {
  const all = ["low", "tall", "pair", "beam", "sign", "pipe", "drone"];
  this.recent = this.recent || [];
  const kind = Phaser.Math.RND.pick(all.filter((k) => !this.recent.includes(k)));
  this.recent = [kind, ...this.recent].slice(0, 2);
  this.next = Phaser.Math.Between(1500, 2300);

  if (kind === "drone") this.drone();
  else if (kind === "low") this.spike(1060, Phaser.Math.FloatBetween(0.18, 0.24));
  else if (kind === "tall") {
    this.spike(1060, 0.26);
    this.things.getChildren().at(-1).setScale(0.5, 0.85);
  } else if (kind === "pair") {
    this.spike(1040, 0.18);
    this.spike(1105, 0.22);
  } else this.hanger(kind);
};

const dieBeforeSwipe = Game.prototype.die;
Game.prototype.die = function (thing) {
  if (thing?.texture.key.startsWith("gate_"))
    thing = { texture: { key: "gate" } };
  dieBeforeSwipe.call(this, thing);
};

// ===== SLIDE STYLES =====
const slideBeforeStyles = Game.prototype.slide;
Game.prototype.slide = function () {
  const was = this.state;
  slideBeforeStyles.call(this);
  if (was === "slide" || this.state !== "slide") return;

  const style = Phaser.Math.RND.pick(
    ["low", "feet", "roll", "dive"].filter((s) => s !== this.slideStyle));
  this.slideStyle = style;
  const id = (this.slideId = (this.slideId || 0) + 1);
  const art = this.art.setScale(0.68).setAngle(0);
  const spin = (angle, duration) =>
    this.tweens.add({ targets: art, angle, duration });

  if (style === "low") {
    art.setTexture("slide").setAngle(-4);
    this.tweens.add({ targets: art, angle: -12, yoyo: true, repeat: 2, duration: 130 });
  } else if (style === "feet") {
    art.setTexture("jump");
    spin(-72, 140);
  } else if (style === "roll") {
    art.setTexture("roll");
    spin(720, 780);
  } else {
    art.setTexture("run1");
    spin(75, 180);
    this.time.delayedCall(360, () => {
      if (this.state !== "slide" || this.slideId !== id) return;
      this.tweens.killTweensOf(art);
      art.setTexture("roll").setAngle(0);
      spin(360, 420);
    });
  }
};

const endBeforeStyles = Game.prototype.endSlide;
Game.prototype.endSlide = function () {
  if (this.state === "slide") this.tweens.killTweensOf(this.art);
  endBeforeStyles.call(this);
};

const createBeforeStyles = Game.prototype.create;
Game.prototype.create = function () {
  createBeforeStyles.call(this);
  const cache = {};
  let timer = 0;

  this.events.on("postupdate", (time, delta) => {
    if (this.state !== "slide") return;
    const art = this.art;
    const key = art.texture.key;
    const pts = cache[key] || (cache[key] = solidPoints(this, key));
    const a = art.rotation;
    let low = 0;
    for (const q of pts)
      low = Math.max(low, q.x * Math.sin(a) + q.y * Math.cos(a));
    art.y = 461 - low * art.scaleY; // zameen se chipka rahe

    timer += delta;
    if (timer < 60) return;
    timer = 0;
    const ghost = this.add.image(art.x, art.y, key).setScale(art.scaleX, art.scaleY)
      .setAngle(art.angle).setAlpha(0.3).setDepth(1);
    this.tweens.add({ targets: ghost, x: art.x - 70, alpha: 0, duration: 220,
      onComplete: () => ghost.destroy() });
    if (this.slideStyle === "low" || this.slideStyle === "feet") {
      const spark = this.add.rectangle(art.x + 20, 458, 10, 2, 0xffd27a).setDepth(3);
      this.tweens.add({ targets: spark, x: art.x - Phaser.Math.Between(30, 90),
        y: 458 - Phaser.Math.Between(4, 26), alpha: 0, duration: 260,
        onComplete: () => spark.destroy() });
    }
  });
};

// ===== CLEAN SLIDES =====
Game.prototype.slide = function () {
  const was = this.state;
  slideBeforeStyles.call(this); // purane ajeeb andaz skip
  if (was === "slide" || this.state !== "slide") return;

  this.slideStyle = this.slideStyle === "low" ? "roll" : "low";
  this.art.setScale(0.68).setAngle(0);
  if (this.slideStyle === "low") {
    this.art.setTexture("slide").setAngle(-6);
  } else {
    this.art.setTexture("roll");
    this.tweens.add({ targets: this.art, angle: 720, duration: 800 });
  }
};

// ===== NEW SLIDE ART =====
const preloadBeforeSlideArt = Game.prototype.preload;
Game.prototype.preload = function () {
  preloadBeforeSlideArt.call(this);
  this.load.image("slidesheet", "assets/slides.png");
};

const createBeforeSlideArt = Game.prototype.create;
Game.prototype.create = function () {
  // sheet ko 4 alag poses mein baanto
  if (this.textures.exists("slidesheet") && !this.textures.exists("sl0")) {
    const img = this.textures.get("slidesheet").getSourceImage();
    for (let i = 0; i < 4; i++) {
      const t = this.textures.createCanvas("sl" + i, 260, 160);
      t.getContext().drawImage(img, i * 260, 0, 260, 160, 0, 0, 260, 160);
      t.refresh();
    }
  }
  createBeforeSlideArt.call(this);
};

Game.prototype.slide = function () {
  const was = this.state;
  slideBeforeStyles.call(this);
  if (was === "slide" || this.state !== "slide") return;
  if (!this.textures.exists("sl0")) return;

  // 0 feet-first, 1 knee, 2 dive, 3 hip
  const n = Phaser.Math.RND.pick([0, 1, 2, 3].filter((i) => i !== this.lastSlide));
  this.lastSlide = n;
  this.slideStyle = n === 2 ? "dive" : "low"; // dive mein chingari nahi
  this.art.setTexture("sl" + n).setScale(0.55, 0.7).setAngle(0);
  this.tweens.add({ targets: this.art, scaleX: 0.66, scaleY: 0.66,
    duration: 130, ease: "Back.out" });
};

// lataktay obstacles thore upar, taake naye poses na takrayen
const hangerBeforeArt = Game.prototype.hanger;
Game.prototype.hanger = function (kind) {
  hangerBeforeArt.call(this, kind);
  const s = this.things.getChildren().at(-1);
  s.setY(s.y - 14);
};

new Phaser.Game({
  type: Phaser.AUTO,
  width: 960,
  height: H,
  parent: "app",
  backgroundColor: "#8a959a",
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: "arcade", arcade: { gravity: { y: 1800 } } },
  scene: Game,
});