const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize();
window.addEventListener('resize', resize);

const solids = [];
const boxes = [];
function addBox(x, y, z, w, h, d, color, solid = true, label = '') {
  boxes.push({ x, y, z, w, h, d, color, label });
  if (solid) solids.push({ x, z, hw: w / 2, hd: d / 2 });
}

const mountains = [];
for (let i = 0; i < 24; i++) {
  const a = (i / 24) * Math.PI * 2;
  const r = 98 + (i % 3) * 10;
  mountains.push({
    x: Math.cos(a) * r,
    z: Math.sin(a) * r,
    r: 18 + (i % 4) * 4,
    h: 32 + (i % 3) * 10
  });
}

const home = { x: -34, z: 34 };
addBox(home.x, 2, home.z - 4, 8, 4, 0.4, '#c7b8a3');
addBox(home.x - 4, 2, home.z, 0.4, 4, 8, '#c7b8a3');
addBox(home.x + 4, 2, home.z, 0.4, 4, 8, '#c7b8a3');
addBox(home.x - 2.4, 2, home.z + 4, 3.2, 4, 0.4, '#c7b8a3');
addBox(home.x + 2.4, 2, home.z + 4, 3.2, 4, 0.4, '#c7b8a3');
addBox(home.x, 4.15, home.z, 8.4, 0.3, 8.4, '#6e473b', false, 'Дом');

const pizzeria = { x: 0, z: -12 };
addBox(pizzeria.x, 3, pizzeria.z, 10, 6, 8, '#d97f4a', true, 'Пиццерия');

const flatHouse = { x: 28, z: -22 };
addBox(flatHouse.x, 6, flatHouse.z - 5, 12, 12, 0.5, '#9ca4ad');
addBox(flatHouse.x - 6, 6, flatHouse.z, 0.5, 12, 10, '#9ca4ad');
addBox(flatHouse.x + 6, 6, flatHouse.z, 0.5, 12, 10, '#9ca4ad');
addBox(flatHouse.x, 12.2, flatHouse.z, 12.6, 0.4, 10.6, '#5c646d', false, 'Квартира');
const flatDoor = { x: flatHouse.x, z: flatHouse.z - 3.6 };
addBox(flatDoor.x, 1.3, flatDoor.z - 0.6, 1.4, 2.6, 0.2, '#69442c', false, 'Кв. 4');

addBox(-14, 4.5, -24, 9, 9, 9, '#8b95a1');
addBox(16, 5.5, 12, 10, 11, 8, '#a69d91');
addBox(-12, 4, 10, 8, 8, 8, '#95a09a');

const state = {
  nick: localStorage.getItem('courier_nick') || '',
  skinColor: '#d9483b',
  money: 0,
  day: 1,
  minutes: 480,
  inCar: false,
  hasPizza: false,
  camMode: 0,
  yaw: 0,
  vy: 0,
  px: home.x,
  py: 0,
  pz: home.z,
  cx: home.x + 8,
  cz: home.z + 6,
  carSpeed: 0,
  carYaw: 0,
  joyX: 0,
  joyY: 0,
  greeted: false
};

const statusEl = document.getElementById('status');
const toastEl = document.getElementById('toast');
const exitCarBtn = document.getElementById('exitCarBtn');
const camBtn = document.getElementById('camBtn');
const menuEl = document.getElementById('menu');
const nickInput = document.getElementById('nickInput');

function notify(text) {
  toastEl.textContent = text;
  toastEl.classList.remove('hidden');
  clearTimeout(notify.t);
  notify.t = setTimeout(() => toastEl.classList.add('hidden'), 2600);
}

function wakeUp() {
  state.px = home.x;
  state.py = 0;
  state.pz = home.z;
  state.inCar = false;
  state.minutes = 480;
  exitCarBtn.classList.add('hidden');
  notify('Доброе утро');
  if ('speechSynthesis' in window) {
    speechSynthesis.cancel();
    const msg = new SpeechSynthesisUtterance('Доброе утро');
    msg.lang = 'ru-RU';
    speechSynthesis.speak(msg);
  }
}

function openMenu(open) {
  menuEl.classList.toggle('hidden', !open);
  document.body.classList.toggle('menu-open', open);
}

nickInput.value = state.nick;
openMenu(!state.nick);

document.getElementById('skins').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-color]');
  if (!btn) return;
  document.querySelectorAll('#skins button').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  state.skinColor = btn.dataset.color;
});

document.getElementById('playBtn').addEventListener('click', () => {
  state.nick = nickInput.value.trim() || 'Курьер';
  localStorage.setItem('courier_nick', state.nick);
  openMenu(false);
  if (!state.greeted) {
    state.greeted = true;
    wakeUp();
  }
});

document.getElementById('menuBtn').addEventListener('click', () => openMenu(true));
camBtn.addEventListener('click', () => {
  state.camMode = (state.camMode + 1) % 3;
  camBtn.textContent = ['3-е', '1-е', '2-е'][state.camMode];
});

document.getElementById('jumpBtn').addEventListener('click', () => {
  if (!state.inCar && state.py <= 0.01) state.vy = 6.2;
});

exitCarBtn.addEventListener('click', () => {
  if (!state.inCar) return;
  state.inCar = false;
  exitCarBtn.classList.add('hidden');
  state.px = state.cx - 2.1;
  state.py = 0;
  state.pz = state.cz;
});

document.getElementById('actionBtn').addEventListener('click', () => {
  if (state.inCar) return;
  if (Math.hypot(state.px - state.cx, state.pz - state.cz) < 4.2) {
    state.inCar = true;
    exitCarBtn.classList.remove('hidden');
    return;
  }
  if (!state.hasPizza && Math.hypot(state.px - pizzeria.x, state.pz - pizzeria.z) < 8) {
    state.hasPizza = true;
    notify('Пицца взята — везите в квартиру');
    return;
  }
  if (state.hasPizza && Math.hypot(state.px - flatDoor.x, state.pz - flatDoor.z) < 3.5) {
    state.hasPizza = false;
    state.money += 12;
    notify('Заказ вручён у квартиры: +12 €');
    return;
  }
  if (state.minutes >= 1140 && Math.hypot(state.px - home.x, state.pz - home.z) < 4.5) {
    state.day += 1;
    wakeUp();
  }
});

const stickWrap = document.getElementById('stickWrap');
const stickKnob = document.getElementById('stickKnob');
let stickId = null;
let lookId = null;
let lastLookX = 0;

stickWrap.addEventListener('pointerdown', (e) => {
  stickId = e.pointerId;
  stickWrap.setPointerCapture(e.pointerId);
});
stickWrap.addEventListener('pointermove', (e) => {
  if (e.pointerId !== stickId) return;
  const r = stickWrap.getBoundingClientRect();
  const dx = e.clientX - (r.left + r.width / 2);
  const dy = e.clientY - (r.top + r.height / 2);
  const len = Math.hypot(dx, dy) || 1;
  const max = 26;
  const clamped = Math.min(len, max);
  state.joyX = (dx / len) * (clamped / max);
  state.joyY = (dy / len) * (clamped / max);
  stickKnob.style.transform = `translate(${state.joyX * max}px, ${state.joyY * max}px)`;
});
function resetStick(e) {
  if (e.pointerId !== stickId) return;
  stickId = null;
  state.joyX = 0;
  state.joyY = 0;
  stickKnob.style.transform = 'translate(0, 0)';
}
stickWrap.addEventListener('pointerup', resetStick);
stickWrap.addEventListener('pointercancel', resetStick);

canvas.addEventListener('pointerdown', (e) => {
  lookId = e.pointerId;
  lastLookX = e.clientX;
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== lookId) return;
  state.yaw -= (e.clientX - lastLookX) * 0.005;
  lastLookX = e.clientX;
});
canvas.addEventListener('pointerup', (e) => {
  if (e.pointerId === lookId) lookId = null;
});

function resolveSolids(pos, radius) {
  for (const s of solids) {
    const cx = Math.max(s.x - s.hw, Math.min(pos.x, s.x + s.hw));
    const cz = Math.max(s.z - s.hd, Math.min(pos.z, s.z + s.hd));
    const dx = pos.x - cx;
    const dz = pos.z - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 < radius * radius) {
      const d = Math.sqrt(d2) || 0.001;
      pos.x = cx + (dx / d) * radius;
      pos.z = cz + (dz / d) * radius;
      if (state.inCar) state.carSpeed *= -0.35;
    }
  }
  const dist = Math.hypot(pos.x, pos.z);
  if (dist > 86) {
    pos.x = (pos.x / dist) * 86;
    pos.z = (pos.z / dist) * 86;
  }
}

function project(wx, wy, wz, cam) {
  const dx = wx - cam.x;
  const dy = wy - cam.y;
  const dz = wz - cam.z;
  const sin = Math.sin(cam.yaw);
  const cos = Math.cos(cam.yaw);
  const rx = dx * cos - dz * sin;
  const rz = -dx * sin - dz * cos;
  if (rz <= 0.35) return null;
  const f = Math.min(window.innerWidth, window.innerHeight) * 0.85;
  return {
    x: window.innerWidth / 2 + (rx / rz) * f,
    y: window.innerHeight / 2 - (dy / rz) * f,
    z: rz,
    scale: f / rz
  };
}

function drawPrism(b, cam, items) {
  const hw = b.w / 2;
  const hh = b.h / 2;
  const hd = b.d / 2;
  const corners = [
    [b.x - hw, b.y - hh, b.z - hd],
    [b.x + hw, b.y - hh, b.z - hd],
    [b.x + hw, b.y + hh, b.z - hd],
    [b.x - hw, b.y + hh, b.z - hd],
    [b.x - hw, b.y - hh, b.z + hd],
    [b.x + hw, b.y - hh, b.z + hd],
    [b.x + hw, b.y + hh, b.z + hd],
    [b.x - hw, b.y + hh, b.z + hd]
  ].map(([x, y, z]) => project(x, y, z, cam));

  const faces = [
    [0, 1, 2, 3, 1.0],
    [4, 5, 6, 7, 0.88],
    [0, 4, 7, 3, 0.78],
    [1, 5, 6, 2, 0.94],
    [3, 2, 6, 7, 1.06]
  ];

  for (const [i0, i1, i2, i3, shade] of faces) {
    const p0 = corners[i0];
    const p1 = corners[i1];
    const p2 = corners[i2];
    const p3 = corners[i3];
    if (!p0 || !p1 || !p2 || !p3) continue;
    const depth = (p0.z + p1.z + p2.z + p3.z) / 4;
    items.push({ depth, pts: [p0, p1, p2, p3], color: b.color, shade });
  }

  if (b.label) {
    const top = project(b.x, b.y + hh + 1.1, b.z, cam);
    if (top) items.push({ depth: top.z - 0.1, label: b.label, x: top.x, y: top.y });
  }
}

function shadeHex(hex, factor) {
  const v = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.floor(((v >> 16) & 255) * factor));
  const g = Math.min(255, Math.floor(((v >> 8) & 255) * factor));
  const b = Math.min(255, Math.floor((v & 255) * factor));
  return `rgb(${r},${g},${b})`;
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

let prev = performance.now();
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min((now - prev) / 1000, 0.05);
  prev = now;

  if (menuEl.classList.contains('hidden')) {
    state.minutes = Math.min(1439, state.minutes + dt * 3);
    if (state.inCar) {
      state.carSpeed = Math.max(-8, Math.min(22, (state.carSpeed - state.joyY * 18 * dt) * (1 - 1.4 * dt)));
      state.carYaw -= state.joyX * 2.1 * (state.carSpeed / 14) * dt;
      const pos = { x: state.cx - Math.sin(state.carYaw) * state.carSpeed * dt, z: state.cz - Math.cos(state.carYaw) * state.carSpeed * dt };
      resolveSolids(pos, 1.5);
      state.cx = pos.x;
      state.cz = pos.z;
      state.px = state.cx;
      state.pz = state.cz;
    } else {
      const forward = -state.joyY;
      const strafe = state.joyX;
      const sin = Math.sin(state.yaw);
      const cos = Math.cos(state.yaw);
      const pos = {
        x: state.px + (-sin * forward + cos * strafe) * 6.5 * dt,
        z: state.pz + (-cos * forward - sin * strafe) * 6.5 * dt
      };
      state.vy -= 18 * dt;
      state.py = Math.max(0, state.py + state.vy * dt);
      if (state.py === 0) state.vy = 0;
      resolveSolids(pos, 0.55);
      state.px = pos.x;
      state.pz = pos.z;
    }
  }

  const tx = state.inCar ? state.cx : state.px;
  const ty = state.inCar ? 0 : state.py;
  const tz = state.inCar ? state.cz : state.pz;
  const heading = state.inCar ? state.carYaw : state.yaw;

  let cam;
  if (state.camMode === 1) {
    cam = { x: tx, y: ty + 1.7, z: tz, yaw: heading };
  } else if (state.camMode === 2) {
    cam = { x: tx - Math.sin(heading) * 6, y: ty + 2.3, z: tz - Math.cos(heading) * 6, yaw: heading + Math.PI };
  } else {
    const dist = state.inCar ? 9 : 6;
    cam = { x: tx + Math.sin(heading) * dist, y: ty + 3.0, z: tz + Math.cos(heading) * dist, yaw: heading };
  }

  const w = window.innerWidth;
  const h = window.innerHeight;
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.54);
  sky.addColorStop(0, '#6e97bd');
  sky.addColorStop(1, '#b8cfe2');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.54);

  ctx.fillStyle = '#4d5359';
  ctx.fillRect(0, h * 0.54, w, h * 0.46);

  for (const m of mountains) {
    const p = project(m.x, 0, m.z, cam);
    if (!p) continue;
    const baseW = m.r * p.scale;
    const peakH = m.h * p.scale;
    ctx.fillStyle = '#606d77';
    ctx.beginPath();
    ctx.moveTo(p.x - baseW, p.y);
    ctx.lineTo(p.x, p.y - peakH);
    ctx.lineTo(p.x + baseW, p.y);
    ctx.closePath();
    ctx.fill();
  }

  const drawList = [];
  for (const b of boxes) drawPrism(b, cam, drawList);
  drawPrism({ x: state.cx, y: 0.7, z: state.cz, w: 2.1, h: 0.9, d: 3.8, color: '#2d5a88' }, cam, drawList);
  drawPrism({ x: state.cx, y: 1.35, z: state.cz, w: 1.7, h: 0.55, d: 1.9, color: '#d9e3ec' }, cam, drawList);

  if (!state.inCar && state.camMode !== 1) {
    drawPrism({ x: state.px, y: state.py + 0.95, z: state.pz, w: 0.7, h: 1.0, d: 0.45, color: state.skinColor }, cam, drawList);
    drawPrism({ x: state.px, y: state.py + 1.7, z: state.pz, w: 0.45, h: 0.45, d: 0.45, color: '#e6be9a' }, cam, drawList);
  }

  drawList.sort((a, b) => b.depth - a.depth);
  for (const item of drawList) {
    if (item.label) {
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 22, 29, 0.75)';
      ctx.fillRect(item.x - 36, item.y - 12, 72, 17);
      ctx.fillStyle = '#f4f7fa';
      ctx.fillText(item.label, item.x, item.y);
      continue;
    }
    ctx.fillStyle = shadeHex(item.color, item.shade);
    ctx.beginPath();
    ctx.moveTo(item.pts[0].x, item.pts[0].y);
    ctx.lineTo(item.pts[1].x, item.pts[1].y);
    ctx.lineTo(item.pts[2].x, item.pts[2].y);
    ctx.lineTo(item.pts[3].x, item.pts[3].y);
    ctx.closePath();
    ctx.fill();
  }

  const hh = String(Math.floor(state.minutes / 60)).padStart(2, '0');
  const mm = String(Math.floor(state.minutes % 60)).padStart(2, '0');
  const goal = state.minutes >= 1140 ? 'Спать дома' : state.hasPizza ? 'В квартиру' : 'В пиццерию';
  statusEl.textContent = `День ${state.day} · ${hh}:${mm} · ${state.money} € · ${goal}`;
}
requestAnimationFrame(tick);
