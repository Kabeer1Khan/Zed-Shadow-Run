import { H } from "./config.js";

export const RUN = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => "run" + i);
const POSES = ["idle", "jump", "flip", "slide", "roll", "wall", ...RUN];

export function loadAll(scene) {
  ["bg_city", "drone"].forEach((n) => scene.load.image(n, `assets/${n}.png`));
  POSES.forEach((n) => scene.load.image(n, `assets/ninja/ninja_${n}.png`));
  scene.load.image("hurtsheet", "assets/ninja_hurt.jpeg");
  scene.load.image("slidesheet", "assets/slides.png");
  scene.load.image("groundtex", "assets/ground.jpg");
}

export function canvasTex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const t = scene.textures.createCanvas(key, w, h);
  draw(t.getContext());
  t.refresh();
}

export function shapeTex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const g = scene.add.graphics();
  draw(g);
  g.generateTexture(key, w, h);
  g.destroy();
}

function glow(scene, key, w, h, alpha) {
  canvasTex(scene, key, w, h, (g) => {
    g.translate(w / 2, h / 2);
    g.scale(w / 2, h / 2);
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.4, `rgba(255,255,255,${alpha})`);
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(-1, -1, 2, 2);
  });
}

// ninja ke safed kinare saaf karta hai
function clean(scene, key, center) {
  const img = scene.textures.get(key).getSourceImage();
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
  scene.textures.remove(key);
  scene.textures.addCanvas(key, c);
}

function cutHurt(scene) {
  if (!scene.textures.exists("hurtsheet")) return;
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
  parts.sort((a, b) => b[1] - a[1]).slice(0, 3).sort((a, b) => a[0] - b[0])
    .forEach(([x, width], n) => {
      const col = g.getImageData(x, 0, width, h).data;
      let top = h, bottom = 0;
      for (let i = 3; i < col.length; i += 4)
        if (col[i] > 200) {
          const y = Math.floor(i / 4 / width);
          top = Math.min(top, y); bottom = Math.max(bottom, y);
        }
      const height = bottom - top + 1, s = 145 / height;
      const fw = Math.ceil(Math.max(172, width * s));
      canvasTex(scene, "hurt_" + ["head", "chest", "leg"][n], fw, 224, (t) =>
        t.drawImage(c, x, top, width, height, (fw - width * s) / 2, 77, width * s, 145));
    });
}

export function buildTextures(scene) {
  POSES.forEach((n) => clean(scene, n, n === "flip" || n === "roll"));
  cutHurt(scene);
  if (scene.textures.exists("slidesheet")) {
    const img = scene.textures.get("slidesheet").getSourceImage();
    for (let i = 0; i < 4; i++)
      canvasTex(scene, "sl" + i, 260, 160, (g) =>
        g.drawImage(img, i * 260, 0, 260, 160, 0, 0, 260, 160));
  }
  glow(scene, "bolt", 96, 28, 0.6);
  glow(scene, "core", 64, 10, 0.95);
  glow(scene, "fog", 256, 128, 0.5);
  canvasTex(scene, "ray", 300, 700, (g) => {
    const fade = g.createLinearGradient(0, 0, 0, 700);
    fade.addColorStop(0, "rgba(220,235,235,0.5)");
    fade.addColorStop(1, "rgba(220,235,235,0)");
    g.fillStyle = fade;
    g.filter = "blur(14px)";
    g.beginPath();
    g.moveTo(200, 0); g.lineTo(260, 0); g.lineTo(130, 700); g.lineTo(20, 700);
    g.fill();
  });
  canvasTex(scene, "vig", 960, H, (g) => {
    const r = g.createRadialGradient(480, H / 2, H * 0.3, 480, H / 2, 700);
    r.addColorStop(0, "rgba(0,0,0,0)");
    r.addColorStop(1, "rgba(0,0,0,0.7)");
    g.fillStyle = r;
    g.fillRect(0, 0, 960, H);
  });
}
