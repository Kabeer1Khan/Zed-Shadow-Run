import { H, W } from "./config.js";

// image "assets/story/s1.jpg" waghera. na ho to assets se scene banta hai
const SCENES = [
  ["Neo City. A powerful company is stealing people's memories.", "idle"],
  ["Zed, the last shadow ninja, breaks into their tower to take back the Memory Core.", "idle"],
  ["ALARM! The guards have found him.", "wall"],
  ["Only one way out: the rooftops. RUN, ZED!", "jump"],
];
const VIDEO = "assets/story/intro.mp4"; // ye file ho to panels ki jagah video

// video maujood ho to chalao, warna panels
function playVideo(scene, done, hidden) {
  fetch(VIDEO, { method: "HEAD" }).then((r) => {
    if (!scene.scene.isActive() || !r.headers.get("content-type")?.startsWith("video")) return;
    hidden();
    const video = scene.add.video(480, H / 2).setDepth(5.5);
    video.on("created", (v, w, h) => v.setScale(Math.min(960 / w, H / h)));
    video.on("complete", done);
    video.loadURL(VIDEO);
    video.play();
  }).catch(() => {});
}

export function drawStory(scene, done) {
  let index = 0, shown = [], typing = null, video = false;
  scene.add.rectangle(480, H / 2, W, H, 0x000000).setInteractive();
  const mid = H * 0.43;
  const line = scene.add.text(480, H * 0.86, "", { fontFamily: "Arial", fontSize: "24px",
    color: "#eef6f8", align: "center", wordWrap: { width: 820 } }).setOrigin(0.5).setDepth(5);

  const show = () => {
    shown.forEach((o) => { scene.tweens.killTweensOf(o); o.destroy(); });
    const [words, pose] = SCENES[index];
    const key = "story" + (index + 1);
    const zoom = (o) => scene.tweens.add({ targets: o, scale: o.scale * 1.08, duration: 6000 });
    if (scene.textures.exists(key)) {
      const img = scene.add.image(480, mid, key);
      img.setScale(Math.min(960 / img.width, (H * 0.74) / img.height));
      shown = [img];
      zoom(img);
    } else {
      const back = scene.add.image(480, mid, "bg_city").setDisplaySize(960, H * 0.7).setTint(0x66767e);
      const hero = scene.add.image(400, mid + 90, pose).setScale(1.2);
      shown = [back, hero];
      zoom(hero);
      if (index === 1) {
        const core = scene.add.image(580, mid + 60, "memory_core").setScale(0.6);
        shown.push(core);
        scene.tweens.add({ targets: core, y: core.y - 18, yoyo: true, repeat: -1, duration: 700 });
      }
    }
    shown.forEach((o) => { o.setAlpha(0); scene.tweens.add({ targets: o, alpha: 1, duration: 500 }); });

    // text ek ek harf karke
    typing?.remove();
    let n = 0;
    line.setText("");
    typing = scene.time.addEvent({ delay: 28, repeat: words.length - 1,
      callback: () => line.setText(words.slice(0, ++n)) });
  };

  const next = () => {
    if (video) return;
    const words = SCENES[index][0];
    if (line.text.length < words.length) { typing.remove(); line.setText(words); return; }
    if (++index >= SCENES.length) done();
    else show();
  };

  scene.add.text(480, H - 24, "Tap / Space to continue", { fontFamily: "Arial", fontSize: "15px",
    color: "#7d929b" }).setOrigin(0.5).setDepth(5);
  const skip = scene.add.text(930, 30, "SKIP ▶▶", { fontFamily: "Arial", fontSize: "22px",
    fontStyle: "bold", color: "#eef6f8", backgroundColor: "#16232b", padding: { x: 14, y: 8 } })
    .setOrigin(1, 0.5).setDepth(6).setInteractive({ useHandCursor: true });
  skip.on("pointerover", () => skip.setColor("#7fe9f2"));
  skip.on("pointerout", () => skip.setColor("#eef6f8"));
  skip.on("pointerdown", done);
  scene.input.on("pointerdown", (p, over) => { if (!over.includes(skip)) next(); });
  scene.input.keyboard.on("keydown-SPACE", next);
  scene.input.keyboard.on("keydown-ESC", done);
  show();
  playVideo(scene, done, () => {
    video = true;
    typing?.remove();
    shown.forEach((o) => o.setVisible(false));
    line.setVisible(false);
  });
}

export function addStory(Game) {
  const { preload } = Game.prototype;
  Game.prototype.preload = function () {
    preload.call(this);
    [1, 2, 3, 4].forEach((i) => this.load.image("story" + i, `assets/story/s${i}.jpg`));
    this.load.image("memory_core", "assets/memory_core.png");
  };
}
