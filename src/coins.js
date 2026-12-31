import * as Phaser from "phaser";
import { SPEED, OFF } from "./config.js";

const LEVEL = { goldEvery: 6, goldGap: 55 }; // level 2+ mein mushkil barhana

export default {
  buildCoins() {
    [["silverSpin", 0], ["goldSpin", 6]].forEach(([key, start]) =>
      this.anims.create({ key, frameRate: 9, repeat: -1,
        frames: this.anims.generateFrameNumbers("coinsheet", { start, end: start + 5 }) }));
    this.best = 0;
    try { this.best = Number(localStorage.getItem("ninjaBest")) || 0; } catch {}
    this.coins = this.physics.add.group({ allowGravity: false });
    this.physics.add.overlap(this.player, this.coins, (p, c) => this.collect(c));
  },

  resetCoins() {
    this.coins.clear(true, true);
    this.coinCount = 0;
    this.goldCount = 0;
    this.coinGroups = 0;
    this.coinWait = 700;
    this.overText.setText("GAME OVER\nTap to restart");
  },

  // coins do rukawaton ke beech mein aate hain
  updateCoins(delta) {
    this.coins.getChildren().slice().forEach((c) => { if (c.x < -50 - OFF) c.destroy(); });
    if (this.coinWait === null) return;
    this.coinWait -= delta;
    if (this.coinWait > 0) return;
    this.coinWait = null;
    this.coinGroups++;
    if (this.coinGroups % LEVEL.goldEvery === 4) { this.goldTrap(); return; }
    const heights = Phaser.Math.RND.pick([
      [420, 420, 420, 420, 420],
      [360, 290, 260, 290, 360],
    ]);
    heights.forEach((y, i) => this.addCoin("silver", 980 + i * 48 + OFF, y, 44));
  },

  addCoin(key, x, y, size) {
    const c = this.coins.create(x, y, "coinsheet").setDepth(2).setData("gold", key === "gold");
    c.setScale(size / 124);
    c.body.setSize(90, 90);
    c.setVelocityX(-SPEED);
    c.play({ key: key + "Spin", startFrame: Math.floor(x / 45) % 6 });
  },

  // gold: ooncha coin, neeche do kaante
  goldTrap() {
    const x = 1280;
    this.addCoin("gold", x + OFF, 150, 62);
    this.spike(x - LEVEL.goldGap, 0.18);
    this.spike(x + LEVEL.goldGap, 0.2);
    this.next += 1100; // utarne ki jaga
  },

  collect(coin) {
    if (this.state === "dead") return;
    const gold = coin.getData("gold");
    const pop = this.add.image(coin.x, coin.y, "fog").setTint(gold ? 0xffd23f : 0xdfe8ee)
      .setScale(0.25).setBlendMode("ADD").setDepth(4);
    this.tweens.add({ targets: pop, scale: gold ? 1.3 : 0.6, alpha: 0, duration: 220,
      onComplete: () => pop.destroy() });
    coin.destroy();
    if (gold) this.goldCount++;
    else this.coinCount++;
  },

  saveBest() {
    const run = Math.floor(this.score);
    const record = run > this.best;
    if (record) {
      this.best = run;
      try { localStorage.setItem("ninjaBest", run); } catch {}
    }
    this.overText.setText(
      `${record ? "NEW RECORD!" : "GAME OVER"}\n${run} m  |  Silver ${this.coinCount}  |  Gold ${this.goldCount}\nTap to restart`);
  },
};
