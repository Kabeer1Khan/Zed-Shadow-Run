// screen hamesha landscape maan kar size banta hai
const long = Math.max(window.innerWidth, window.innerHeight);
const short = Math.min(window.innerWidth, window.innerHeight);
const ratio = long / short;
export const H = Math.min(720, Math.max(540, Math.round(960 / ratio))); // tablet: ooncha
export const W = Math.min(1300, Math.max(960, Math.round(H * ratio))); // phone: chaura
export const OFF = (W - 960) / 2; // chauri screen par dono taraf extra jagah
export const SPEED = 340;
