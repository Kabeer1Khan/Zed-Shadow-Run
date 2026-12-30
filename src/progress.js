// progress player ke apne browser mein (sirf chand bytes)
const KEY = "ninjaSave";
export function loadSave() {
  try { return { stars: [], story: false, ...JSON.parse(localStorage.getItem(KEY)) }; }
  catch { return { stars: [], story: false }; }
}
export function writeSave(change) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...loadSave(), ...change })); } catch {}
}
