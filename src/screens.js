import { H } from "./config.js";
import { text, hover, card, backdrop, drawTitle } from "./mainmenu.js";
import { loadSave } from "./progress.js";

export function textButton(scene, x, y, label, action, w = 190) {
  const box = scene.add.container(x, y, [card(scene, w, 56), text(scene, 0, 0, label, 22)]);
  hover(scene, box, w, 56, action);
  return box;
}

const star = (scene, x, y, r, on) =>
  scene.add.star(x, y, 5, r * 0.45, r, on ? 0xf2c14e : 0x2a363d).setStrokeStyle(2, 0x0a1218);

export function drawComplete(scene, result, menu, restart) {
  const u = Math.min(1, H / 674);
  backdrop(scene, 0.85);
  drawTitle(scene, "LEVEL 1 COMPLETE", u, 48);
  [-110, 0, 110].forEach((dx, i) => {
    const s = star(scene, 480 + dx, H * 0.45, i === 1 ? 58 : 46, i < result.stars).setScale(0);
    scene.tweens.add({ targets: s, scale: u, angle: 360, delay: 300 + i * 300,
      duration: 500, ease: "Back.out" });
  });
  const tick = (ok) => (ok ? "✔" : "✘");
  text(scene, 480, H * 0.62, [`${tick(result.goals[0])}  Level finished`,
    `${tick(result.goals[1])}  Silver ${result.silver} / ${result.goal}`,
    `${tick(result.goals[2])}  Gold coin ${result.gold} / 1`].join("\n"), Math.round(21 * u))
    .setAlign("left").setLineSpacing(8);
  textButton(scene, 370, H * 0.79, "☰  MENU", menu);
  textButton(scene, 590, H * 0.79, "↻  RESTART", restart);
}

export function drawMap(scene, back, play) {
  const u = Math.min(1, H / 674);
  backdrop(scene, 0.92);
  drawTitle(scene, "CHAPTER 1: ESCAPE", u, 40);
  const stars = loadSave().stars;
  const spots = [[140, 0.56], [310, 0.44], [480, 0.6], [650, 0.46], [820, 0.57]];
  const path = scene.add.graphics().lineStyle(6, 0x34505b);
  spots.slice(1).forEach(([x, y], i) => path.lineBetween(spots[i][0], spots[i][1] * H, x, y * H));

  spots.forEach(([x, fy], i) => {
    const open = i === 0;
    const dot = scene.add.circle(0, 0, 44, open ? 0x153341 : 0x1b2328)
      .setStrokeStyle(5, open ? 0x7fe9f2 : 0x4a585f);
    const box = scene.add.container(x, fy * H, [dot]);
    if (open) box.add(text(scene, 0, 0, "1", 34));
    else box.add([scene.add.circle(0, -7, 10).setStrokeStyle(4, 0x8a9aa1),
      scene.add.rectangle(0, 7, 30, 22, 0x8a9aa1)]);
    text(scene, x, fy * H + 90, open ? "Rooftop Run" : "Locked", 16, open ? "#eef6f8" : "#6f838c");
    if (open) {
      [-28, 0, 28].forEach((dx, n) => star(scene, x + dx, fy * H + 62, 13, n < (stars[0] || 0)));
      hover(scene, box, 90, 90, play, 1.15);
      scene.tweens.add({ targets: dot, scale: 1.1, yoyo: true, repeat: -1, duration: 700 });
    } else {
      hover(scene, box, 90, 90, () => scene.tweens.add({ targets: box, x: x + 8, yoyo: true,
        repeat: 3, duration: 50 }), 1.05);
    }
  });
  if (stars[0]) text(scene, 310, H * 0.44 - 68, "Coming soon", 15, "#f2c14e");
  textButton(scene, 480, H * 0.83, "◀  BACK", back);
}
