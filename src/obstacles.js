import * as Phaser from "phaser";
import { H, SPEED, OFF } from "./config.js";
import { shapeTex } from "./textures.js";

export default {
  addObstacle() {
    const all = ["low", "tall", "pair", "beam", "sign", "pipe", "drone"];
    this.recent = this.recent || [];
    const kind = Phaser.Math.RND.pick(all.filter((k) => !this.recent.includes(k)));
    this.recent = [kind, ...this.recent].slice(0, 2);
    this.next = Phaser.Math.Between(1500, 2300);
    if (kind === "drone") this.drone();
    else if (kind === "low") this.spike(1060, Phaser.Math.FloatBetween(0.18, 0.24));
    else if (kind === "tall") this.spike(1060, 0.26).setScale(0.5, 0.85);
    else if (kind === "pair") { this.spike(1040, 0.18); this.spike(1105, 0.22); }
    else this.hanger(kind);
  },

  spike(x, scale) {
    const n = Phaser.Math.Between(0, 8);
    shapeTex(this, "sp" + n, 200, 80, (g) => {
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
        g.fillStyle(0x15191b).fillTriangle(l - wide, 72, tip, top, l + w + wide, 72);
        g.fillStyle(style === 1 ? 0x6f8588 : 0xcfd8d8).fillTriangle(tip, top, l + w / 2, 72, l + w * 0.8, 72);
      }
      g.fillStyle(0x0c0f10).fillRoundedRect(0, 68, 200, 12, 5);
    });
    const s = this.things.create(x + OFF, 462, "sp" + n).setOrigin(0.5, 1).setScale(scale * 2);
    s.body.setSize(170, 55).setOffset(15, 20);
    s.setVelocityX(-SPEED);
    return s;
  },

  hanger(kind) {
    const bottom = Phaser.Math.RND.pick([350, 362, 374, 385]) - 14;
    const [w, h] = { beam: [70, 30], sign: [120, 60], pipe: [150, 36] }[kind];
    const tall = bottom - (540 - H) + 150;
    const key = `gate_${kind}_${bottom}`;
    shapeTex(this, key, w, tall, (g) => {
      const top = tall - h;
      if (kind === "beam") {
        g.fillStyle(0x15191b).fillRect(14, 0, 42, tall);
        g.lineStyle(3, 0x5d6a6d);
        for (let y = 0; y < top - 40; y += 40)
          g.lineBetween(16, y, 54, y + 40).lineBetween(54, y, 16, y + 40);
      } else g.lineStyle(3, 0x2b3235).lineBetween(15, 0, 15, top).lineBetween(w - 15, 0, w - 15, top);
      g.fillStyle(0x0c0f10).fillRoundedRect(0, top, w, h, kind === "pipe" ? 16 : 4);
      if (kind === "sign") g.lineStyle(3, 0xcfd8d8).strokeRect(8, top + 8, w - 16, h - 20);
      if (kind === "pipe") g.fillStyle(0x7d8b8e).fillRect(10, top + 7, w - 20, 5);
      g.fillStyle(0xff3030).fillRect(6, tall - 6, w - 12, 4);
    });
    const s = this.things.create(1080 + OFF, bottom, key).setOrigin(0.5, 1).setDepth(1);
    s.body.setSize(w, h).setOffset(0, tall - h);
    s.setVelocityX(-SPEED);
  },
};
