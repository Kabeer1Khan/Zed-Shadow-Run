import { H } from "./config.js";

const TEAL = 0x7fe9f2, RED = 0xff4d4d, PANEL = 0x16232b;

export function text(scene, x, y, str, size, color = "#eef6f8") {
  return scene.add.text(x, y, str, { fontFamily: "Arial, sans-serif",
    fontSize: size + "px", fontStyle: "bold", color }).setOrigin(0.5);
}

// mouse upar aaye to bara ho, click par dabe
export function hover(scene, box, w, h, action, grow = 1.08) {
  const base = box.scale;
  const to = (s) => scene.tweens.add({ targets: box, scale: base * s, duration: 140, ease: "Sine.out" });
  box.setSize(w, h).setInteractive({ useHandCursor: true })
    .on("pointerover", () => to(grow))
    .on("pointerout", () => to(1))
    .on("pointerdown", () => { to(0.95); action(); });
}

export function card(scene, w, h) {
  return scene.add.graphics().fillStyle(PANEL, 0.92).fillRoundedRect(-w / 2, -h / 2, w, h, 10)
    .lineStyle(2, TEAL, 0.45).strokeRoundedRect(-w / 2, -h / 2, w, h, 10);
}

function popup(scene, title, body) {
  const box = scene.add.container(480, H / 2).setDepth(20);
  const shade = scene.add.rectangle(0, 0, 960, H, 0x000000, 0.7).setInteractive();
  box.add([shade, card(scene, 420, 220), text(scene, 0, -70, title, 32, "#7fe9f2"),
    text(scene, 0, 5, body, 22).setAlign("center"), text(scene, 0, 82, "Tap to close", 16, "#8aa0a8")]);
  shade.on("pointerdown", () => box.destroy());
}

// sound on/off ki asli value hum khud yaad rakhte hain
export function toggleMute(scene) {
  const muted = !scene.registry.get("muted");
  scene.registry.set("muted", muted);
  scene.sound.mute = muted;
}

export function backdrop(scene, alpha) {
  scene.add.rectangle(480, H / 2, 960, H, 0x0a1218, alpha).setInteractive();
  const ground = H * 0.88;
  scene.add.rectangle(480, (ground + H) / 2, 960, H - ground, 0x0b1014);
  scene.add.rectangle(480, ground, 960, 3, 0x6d8088);

  // udte angaare
  for (let i = 0; i < 28; i++) {
    const e = scene.add.circle(Math.random() * 960, ground, 1 + Math.random() * 2,
      i % 3 ? 0xff7a3d : TEAL, 0.8);
    scene.tweens.add({ targets: e, y: ground - 80 - Math.random() * 300, x: e.x + 60, alpha: 0,
      duration: 2500 + Math.random() * 3000, delay: Math.random() * 3000, repeat: -1 });
  }

  return ground;
}

export function drawTitle(scene, str, u, size) {
  // title
  const ty = H * 0.23;
  const deco = scene.add.graphics().fillStyle(RED);
  for (const d of [-1, 1]) {
    deco.fillTriangle(480 + d * 30, ty - 46 * u, 480 + d * 200 * u, ty - 42 * u, 480 + d * 40, ty - 38 * u);
    deco.fillTriangle(480 + d * 8, ty + 50 * u, 480 + d * 190 * u, ty + 38 * u, 480 + d * 30, ty + 40 * u);
  }
  deco.lineStyle(5, 0xeef6f8).lineBetween(466, ty - 66 * u, 494, ty - 38 * u)
    .lineBetween(494, ty - 66 * u, 466, ty - 38 * u);
  const title = text(scene, 480, ty, str, Math.round(size * u))
    .setShadow(0, 4, "#000000", 8, true, true);
  const metal = title.context.createLinearGradient(0, 0, 0, title.height);
  metal.addColorStop(0, "#ffffff");
  metal.addColorStop(0.55, "#aebcc4");
  metal.addColorStop(1, "#f4fbff");
  title.setFill(metal);
  scene.tweens.add({ targets: title, y: ty - 4, yoyo: true, repeat: -1, duration: 1400, ease: "Sine.inOut" });

}

function bigButton(scene, u, label, accent, action) {
  // bara PLAY button
  const py = H * 0.5;
  const ring = (r, color, width, gaps) => {
    const g = scene.add.graphics().lineStyle(width, color, 0.85);
    for (let i = 0; i < gaps; i++) {
      const a = (i / gaps) * Math.PI * 2;
      g.beginPath();
      g.arc(0, 0, r, a, a + (Math.PI * 2) / gaps - (gaps > 1 ? 0.35 : 0));
      g.strokePath();
    }
    return g;
  };
  const outer = ring(116, TEAL, 2, 3), middle = ring(102, TEAL, 6, 5);
  const glow = scene.add.circle(0, 0, 90, TEAL, 0.18);
  const play = scene.add.container(480, py, [outer, middle, glow,
    scene.add.circle(0, 0, 78, 0x10222b).setStrokeStyle(5, accent),
    scene.add.circle(0, 0, 64, 0x153341).setStrokeStyle(5, TEAL),
    scene.add.triangle(0, 0, 0, 0, 40, 24, 0, 48, 0xffffff).setPosition(4, -16),
    text(scene, 0, 34, label, label.length > 4 ? 22 : 26)]).setScale(u);
  hover(scene, play, 180, 180, action, 1.1);
  scene.tweens.add({ targets: glow, scale: 1.15, alpha: 0.05, yoyo: true, repeat: -1, duration: 900 });
  const spin = (t, delta) => {
    const fast = scene.input.hitTestPointer(scene.input.activePointer).includes(play) ? 4 : 1;
    outer.angle += delta * 0.02 * fast;
    middle.angle -= delta * 0.035 * fast;
  };
  scene.events.on("update", spin);
  scene.events.once("shutdown", () => scene.events.off("update", spin));
}

function soundSwitch(scene, y) {
  // sound switch
  const label = text(scene, -26, 0, "", 18);
  const track = scene.add.rectangle(66, 0, 44, 20);
  const knob = scene.add.circle(66, 0, 9, 0xffffff);
  const paint = () => {
    const on = !scene.registry.get("muted");
    label.setText(on ? "SOUND: ON" : "SOUND: OFF");
    track.setFillStyle(on ? 0x2fb8c6 : 0xa83a3a);
    scene.tweens.add({ targets: knob, x: on ? 77 : 55, duration: 150 });
  };
  const flip = () => { toggleMute(scene); paint(); };
  const toggle = scene.add.container(480, y, [card(scene, 220, 40), label, track, knob]);
  hover(scene, toggle, 220, 40, flip, 1.06);
  scene.input.keyboard.on("keydown-M", flip);
  paint();
}

export function drawPause(scene, game, resume, restart) {
  const u = Math.min(1, H / 674);
  const ground = backdrop(scene, 0.8);
  drawTitle(scene, "PAUSED", u, 62);
  bigButton(scene, u, "RESUME", TEAL, resume);
  scene.input.keyboard.on("keydown-SPACE", resume);
  scene.input.keyboard.on("keydown-ESC", resume);

  // restart
  const y = Math.max(H * 0.715, H * 0.5 + 162 * u);
  const arrow = scene.add.graphics().lineStyle(7, 0xeef6f8);
  arrow.beginPath();
  arrow.arc(0, 0, 18, -0.4, 4.9);
  arrow.strokePath();
  arrow.fillStyle(0xeef6f8).fillTriangle(1, -28, 1, -8, 21, -16);
  const round = scene.add.container(480, y, [
    scene.add.circle(0, 0, 46, 0x10222b).setStrokeStyle(2, TEAL, 0.6),
    scene.add.circle(0, 0, 37, 0x153341).setStrokeStyle(4, TEAL), arrow]).setScale(u);
  hover(scene, round, 96, 96, restart, 1.14);
  round.on("pointerover", () => scene.tweens.add({ targets: arrow, angle: 360, duration: 450,
    onComplete: () => arrow.setAngle(0) }));
  text(scene, 480, y + 62 * u, "RESTART", Math.round(21 * u));

  // ninja wahin daudta hua
  scene.add.sprite(220, ground + 1, "run1").setOrigin(0.5, 1).setScale(0.75 * u).play("run");

  // upar baayein score
  const stat = (x, sy, str, color = "#dfe9ec") => text(scene, x, sy, str, 22, color).setOrigin(0, 0.5);
  const runner = scene.add.graphics().lineStyle(4, 0xdfe9ec).fillStyle(0xdfe9ec).fillCircle(122, 24, 5);
  runner.lineBetween(119, 32, 113, 43).lineBetween(113, 43, 122, 52).lineBetween(113, 43, 103, 50)
    .lineBetween(118, 34, 128, 39).lineBetween(118, 34, 108, 33);
  stat(140, 38, `${Math.floor(game.score)} m`);
  scene.add.sprite(28, 68, "coinsheet", 0).setScale(0.18);
  stat(46, 68, `Silver: ${game.coinCount}`);
  scene.add.sprite(188, 68, "coinsheet", 6).setScale(0.18);
  stat(206, 68, `Gold: ${game.goldCount}`, "#f2c14e");
  scene.add.triangle(70, 108, 0, 0, 18, 0, 9, 14, 0xb8452f);
  scene.add.circle(70, 97, 9, 0xf2c14e);
  stat(92, 100, `Best: ${game.best} m`);

  soundSwitch(scene, (ground + H) / 2);
}

export function drawMenu(scene, start, openMap) {
  const u = Math.min(1, H / 674); // chhoti screen par sab chhota
  let best = 0;
  try { best = Number(localStorage.getItem("ninjaBest")) || 0; } catch {}

  const ground = backdrop(scene, 0.86);

  // level badge (best score se banta hai)
  const badge = scene.add.graphics().fillStyle(PANEL).lineStyle(3, TEAL, 0.8);
  const hex = [0, 1, 2, 3, 4, 5].map((i) => ({
    x: 44 + 28 * Math.sin((i * Math.PI) / 3), y: 42 - 28 * Math.cos((i * Math.PI) / 3) }));
  badge.fillPoints(hex, true).strokePoints(hex, true);
  scene.add.image(44, 44, "idle").setCrop(44, 0, 84, 70).setScale(0.55).setOrigin(0.5, 0.16);
  text(scene, 82, 30, "NINJA LEVEL", 17).setOrigin(0, 0.5);
  text(scene, 82, 54, "LVL " + (1 + Math.floor(best / 200)), 14, "#d9a94a").setOrigin(0, 0.5);
  scene.add.rectangle(136, 55, 110, 9, 0x22353d).setOrigin(0, 0.5);
  const xp = scene.add.rectangle(136, 55, Math.max(1, (110 * (best % 200)) / 200), 9, TEAL).setOrigin(0, 0.5);
  scene.tweens.add({ targets: xp, scaleX: { from: 0, to: 1 }, duration: 900 });

  // upar ke teen button
  const icons = {
    Settings: (g) => {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        g.fillCircle(Math.cos(a) * 12, Math.sin(a) * 12 - 8, 4);
      }
      g.fillCircle(0, -8, 11).fillStyle(0x0a1218).fillCircle(0, -8, 5);
    },
    Leaderboard: (g) => g.fillRect(-18, -6, 11, 14).fillRect(-5, -18, 11, 26).fillRect(8, 0, 11, 8),
    Shop: (g) => {
      g.lineStyle(3, 0xcfdde2).lineBetween(-18, -18, -11, -16).lineBetween(-11, -16, -6, 0);
      g.fillRect(-9, -13, 24, 11).fillCircle(-4, 6, 3).fillCircle(10, 6, 3);
    },
  };
  const info = {
    Settings: () => popup(scene, "SETTINGS", "M = sound on/off\nEsc = pause"),
    Leaderboard: () => popup(scene, "LEADERBOARD", `Tumhara best: ${best} m`),
    Shop: () => popup(scene, "SHOP", "Ninja skins\njald aa rahi hain"),
  };
  Object.keys(icons).forEach((name, i) => {
    const g = scene.add.graphics().fillStyle(0xcfdde2);
    icons[name](g);
    const box = scene.add.container(710 + i * 90, 42, [g, text(scene, 0, 24, name, 13, "#b7c9cf")]);
    hover(scene, box, 80, 62, info[name], 1.18);
  });

  const map = scene.add.container(200, H * 0.5, [card(scene, 160, 64), text(scene, 0, 0, "🗺  MAP", 26)]).setDepth(3);
  hover(scene, map, 160, 64, openMap, 1.12);
  drawTitle(scene, "ZED: SHADOW RUN", u, 60);

  const py = H * 0.5;
  bigButton(scene, u, "PLAY", RED, start);
  const tap = text(scene, 480, py + 136 * u, "TAP TO START", Math.round(24 * u));
  scene.tweens.add({ targets: tap, alpha: 0.35, yoyo: true, repeat: -1, duration: 700 });
  scene.input.keyboard.on("keydown-SPACE", start);

  // controls wale card
  [[355, "TAP / SPACE ↑", "JUMP"], [605, "SWIPE DOWN / ↓", "SLIDE"]].forEach(([x, label, action], i) => {
    const box = scene.add.container(x, H * 0.785, [card(scene, 232, 74),
      text(scene, 0, -13, label, 18), text(scene, 0, 17, action, 16, "#7fe9f2")]).setScale(u);
    hover(scene, box, 232, 74, () => {}, 1.07);
    scene.tweens.add({ targets: box, y: { from: H * 0.785 + 30, to: H * 0.785 },
      alpha: { from: 0, to: 1 }, delay: 150 * i, duration: 450, ease: "Back.out" });
  });

  const ninja = scene.add.image(180, ground + 1, "idle").setOrigin(0.5, 1).setScale(0.8 * u);
  scene.tweens.add({ targets: ninja, scaleY: 0.782 * u, yoyo: true, repeat: -1, duration: 900 });

  soundSwitch(scene, (ground + H) / 2);
}
