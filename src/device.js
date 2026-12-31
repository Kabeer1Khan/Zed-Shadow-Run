// phone: seedha pakro to game ruk jaye, pehle tap par fullscreen
export function setupDevice(app) {
  const portrait = window.matchMedia("(orientation: portrait) and (pointer: coarse)");
  const check = () => {
    if (portrait.matches) { app.loop.sleep(); app.sound.context?.suspend(); }
    else { app.loop.wake(); app.sound.context?.resume(); }
  };
  portrait.addEventListener("change", check);
  app.events.once("ready", check);
  if (window.matchMedia("(pointer: coarse)").matches)
    window.addEventListener("pointerup", () => {
      document.documentElement.requestFullscreen?.()
        .then(() => screen.orientation?.lock?.("landscape"))
        .catch(() => {});
    }, { once: true });
}
