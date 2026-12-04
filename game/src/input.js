// input.js — keyboard + mouse input state.

export function createInput(canvas) {
  const keys = {};
  const input = {
    keys,
    click: null, // {x, y} in canvas coords, consumed by main loop
    scanPressed: false,
    restartPressed: false,
    mutePressed: false,
  };

  window.addEventListener("keydown", (e) => {
    keys[e.key.toLowerCase()] = true;
    if (e.key.toLowerCase() === "e") input.scanPressed = true;
    if (e.key.toLowerCase() === "r") input.restartPressed = true;
    if (e.key.toLowerCase() === "m") input.mutePressed = true;
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) {
      e.preventDefault();
    }
  });
  window.addEventListener("keyup", (e) => {
    keys[e.key.toLowerCase()] = false;
  });
  canvas.addEventListener("mousedown", (e) => {
    const rect = canvas.getBoundingClientRect();
    input.click = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  });
  return input;
}

export function thrustVector(keys) {
  let x = 0, y = 0;
  if (keys["w"] || keys["arrowup"]) y -= 1;
  if (keys["s"] || keys["arrowdown"]) y += 1;
  if (keys["a"] || keys["arrowleft"]) x -= 1;
  if (keys["d"] || keys["arrowright"]) x += 1;
  if (x === 0 && y === 0) return null;
  const len = Math.hypot(x, y);
  return { x: x / len, y: y / len };
}
