import { toggleMute } from "./mainmenu.js";
// Sounds: CC0 (free, commercial use), game-sound-effects package se
const FILES = ["jump", "cloth", "flip", "slide", "land", "step0", "step1", "step2",
  "step3", "laser", "punch", "breath", "silver", "gold", "drone", "over", "haa", "gust"];
const MUSIC = { calm: 0.3, drama: 0.35 }; // music ka volume
const DRAMA_AT = 220; // itne meter ke baad dramatic music

// har awaaz: [volume, raftaar]. yahan se badal sakte ho
const MIX = {
  jump: [0.5, 1], cloth: [0.4, 1], haa: [0.22, 0.95], slide: [0.8, 0.8],
  land: [0.7, 1], laser: [0.3, 1], punch: [0.9, 1], breath: [0.6, 0.9],
  silver: [0.35, 1.6], gold: [0.7, 1.2], over: [0.4, 1],
};

function play(scene, key) {
  const [volume, rate] = MIX[key];
  scene.sound.play(key, { volume, rate });
}

export function addSound(Game) {
  const hook = (name, fn) => {
    const old = Game.prototype[name];
    Game.prototype[name] = function (...args) { return fn.call(this, () => old.apply(this, args)); };
  };

  hook("preload", function (run) {
    run();
    FILES.forEach((k) => this.load.audio(k, `assets/sfx/${k}.mp3`));
    ["calm", "drama"].forEach((k) => this.load.audio(k, `assets/sfx/${k}.wav`));
  });

  hook("create", function (run) {
    run();
    this.input.keyboard.on("keydown-M", () => toggleMute(this));
    const calm = this.sound.add("calm", { loop: true, volume: MUSIC.calm });
    const drama = this.sound.add("drama", { loop: true, volume: 0 });
    calm.play();
    drama.play();
    let dramaLevel = 0;
    // hawa sirf kabhi kabhi
    const gust = () => this.time.delayedCall(9000 + Math.random() * 9000, () => {
      this.sound.play("gust", { volume: 0.3 });
      gust();
    });
    gust();
    const engine = this.sound.add("drone", { loop: true, volume: 0.15 });
    let step = 0;
    this.time.addEvent({ delay: 215, loop: true, callback: () => {
      const dead = this.state === "dead";
      const tense = !dead && (this.score > DRAMA_AT || this.bot);
      dramaLevel += ((tense ? 1 : 0) - dramaLevel) * 0.12; // dheere dheere
      drama.setVolume(MUSIC.drama * dramaLevel);
      calm.setVolume(MUSIC.calm * (dead ? 0.35 : 1 - dramaLevel * 0.5));
      if (this.state === "run")
        this.sound.play("step" + (step++ % 4), { volume: 0.3 });
      const flying = this.bot && this.state !== "dead";
      if (flying && !engine.isPlaying) engine.play();
      if (!flying && engine.isPlaying) engine.stop();
    } });
  });

  hook("tap", function (run) {
    const state = this.state, jumps = this.jumps;
    run();
    if (this.state === "charge" && state !== "charge") { play(this, "jump"); play(this, "cloth"); }
    else if (this.jumps === 2 && jumps < 2) play(this, "haa");
  });
  hook("slide", function (run) {
    const state = this.state;
    run();
    if (this.state === "slide" && state !== "slide") play(this, "slide");
  });
  hook("land", function (run) { play(this, "land"); run(); });
  hook("fireBolt", function (run) { play(this, "laser"); run(); });
  hook("die", function (run) {
    if (this.state !== "dead") {
      play(this, "punch");
      play(this, "breath");
      this.time.delayedCall(700, () => this.state === "dead" && play(this, "over"));
    }
    run();
  });
  // end ke qareeb rukawatein thori zyada
  hook("addObstacle", function (run) {
    run();
    if (this.score > DRAMA_AT && this.next !== Infinity) this.next *= 0.85;
  });
  hook("collect", function (run) {
    const silver = this.coinCount, gold = this.goldCount;
    run();
    if (this.goldCount > gold) play(this, "gold");
    else if (this.coinCount > silver) play(this, "silver");
  });
}
