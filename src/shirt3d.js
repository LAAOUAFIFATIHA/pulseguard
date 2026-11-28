// 3D preview of the PulseGuard smart shirt for the shop page (Three.js).
// Loaded on first visit to the shop, in its own chunk.
// The shirt is built from a profile curve (same shape as hardware/smart-shirt-designer.html):
// theta in degrees (0 = chest, 90 = wearer's left, 180 = back), t from 0 (hem) to 1 (collar).
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const DEG = Math.PI / 180;
const SIZE_SCALE = { XS: 0.89, S: 0.94, M: 1, L: 1.05, XL: 1.1, XXL: 1.15 };
const FIT_SCALE = { compression: 0.94, regular: 1, loose: 1.1 };
const SLEEVE_LEN = { sleeveless: 0, short: 0.2, long: 0.56 };

// Half-width a, height y, half-depth b (metres, size M).
const KEYS = [[0.255, 0, 0.15], [0.24, 0.24, 0.14], [0.262, 0.43, 0.155], [0.265, 0.52, 0.15],
  [0.238, 0.585, 0.122], [0.17, 0.622, 0.1], [0.105, 0.64, 0.088]];
const curve = new THREE.CatmullRomCurve3(KEYS.map(([a, y, b]) => new THREE.Vector3(a, y, b)), false, "centripetal");
const PROFILE = Array.from({ length: 401 }, (_, i) => curve.getPoint(i / 400));
const SUPER = 2.6;

// Where the sensors sit, per pack (shown with "Show sensors").
const SENSORS = [
  { pack: "essential", theta: -24, t: 0.66, w: 0.03, h: 0.03, round: true, color: "#c9ccd2" }, // ECG RA
  { pack: "essential", theta: 24, t: 0.66, w: 0.03, h: 0.03, round: true, color: "#c9ccd2" }, // ECG LA
  { pack: "essential", theta: 0, t: 0.3, w: 0.03, h: 0.03, round: true, color: "#c9ccd2" }, // ECG RL
  { pack: "essential", theta: 0, t: 0.5, w: 0.035, h: 0.025, color: "#2f6b4f" }, // AD8232
  { pack: "essential", theta: 180, t: 0.6, w: 0.045, h: 0.03, color: "#1f4e79" }, // ESP32-S3
  { pack: "essential", theta: 180, t: 0.36, w: 0.06, h: 0.04, color: "#c0c4cc" }, // battery
  { pack: "essential", theta: 160, t: 0.12, w: 0.02, h: 0.012, color: "#555a63" }, // USB-C
  { pack: "sport", theta: 180, t: 0.78, w: 0.022, h: 0.022, color: "#6a2c91" }, // IMU
  { pack: "sport", theta: 92, t: 0.62, w: 0.02, h: 0.02, color: "#d9762b" }, // temperature
  { pack: "pro", theta: -150, t: 0.46, w: 0.02, h: 0.02, color: "#2db6a3" }, // humidity
  { pack: "pro", theta: -34, t: 0.24, w: 0.014, h: 0.014, round: true, color: "#ff4d6d", glow: true }, // LED
];
const PACK_ORDER = ["essential", "sport", "pro"];
// On-shirt AI option: NPU module next to the controller, and a bigger battery.
const EDGE_MODULE = { theta: 152, t: 0.6, w: 0.05, h: 0.04, color: "#4b3a8f" };

export function createShirtViewer(stage, initial) {
  let design = { ...initial };
  let showSensors = false;

  const dims = () => ({ s: SIZE_SCALE[design.size] ?? 1, f: FIT_SCALE[design.fit] ?? 1 });
  function prof(t) {
    const x = Math.min(1, Math.max(0, t)) * 400, i = Math.min(399, Math.floor(x)), u = x - i;
    const p = PROFILE[i].clone().lerp(PROFILE[i + 1], u);
    const { s, f } = dims();
    return { a: p.x * s * f, y: p.y * s, b: p.z * s * f };
  }
  function radius(th, a, b) {
    const c = Math.abs(Math.cos(th)) / b, n = Math.abs(Math.sin(th)) / a;
    return Math.pow(Math.pow(c, SUPER) + Math.pow(n, SUPER), -1 / SUPER);
  }
  // V-neck: the fabric stops lower at the front, in a point.
  function topT(thetaDeg) {
    if (design.collar !== "v") return 1;
    const k = Math.max(0, 1 - Math.abs(((thetaDeg + 540) % 360) - 180) / 40);
    return 1 - 0.5 * k;
  }
  function surface(thetaDeg, t) {
    const th = thetaDeg * DEG, { a, y, b } = prof(t), r = radius(th, a, b);
    const k = Math.max(0, (t - 0.88) / 0.12), c = Math.cos(th);
    const dip = design.collar === "v" ? k * k * 0.012 * c * c : k * k * (c > 0 ? 0.045 * c * c : 0.012 * c * c);
    return new THREE.Vector3(r * Math.sin(th), y - dip * dims().s, r * Math.cos(th));
  }
  function normalAt(thetaDeg, t) {
    const p = surface(thetaDeg, t);
    const du = surface(thetaDeg + 0.5, t).sub(surface(thetaDeg - 0.5, t));
    const dv = surface(thetaDeg, Math.min(1, t + 0.004)).sub(surface(thetaDeg, Math.max(0, t - 0.004)));
    const n = new THREE.Vector3().crossVectors(du, dv).normalize();
    if (n.dot(new THREE.Vector3(p.x, 0, p.z)) < 0) n.negate();
    return n;
  }

  // ── Scene ────────────────────────────────────────────────────────────
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  stage.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 20);
  camera.position.set(0.5, 0.2, 1.65);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 0.7;
  controls.maxDistance = 3;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.2;
  controls.addEventListener("start", () => (controls.autoRotate = false));

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7f80, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(1.2, 1.6, 1.4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 0.7); rim.position.set(-1.3, 0.8, -1.5); scene.add(rim);
  const group = new THREE.Group(); group.position.y = -0.33; scene.add(group);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(0.5, 64), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.08 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.36; scene.add(ground);

  function applyTheme() {
    const v = getComputedStyle(stage).getPropertyValue("--stage").trim() || "#efe6e6";
    scene.background = new THREE.Color(v);
  }
  applyTheme();
  const mq = matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", applyTheme);

  // Knit bump texture.
  const knit = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#808080"; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = "#c8c8c8"; g.lineWidth = 2;
    for (let y = 0; y < 128; y += 8) for (let x = 0; x < 128; x += 8) {
      g.beginPath(); g.moveTo(x + 1, y + 1); g.lineTo(x + 4, y + 7); g.lineTo(x + 7, y + 1); g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(14, 10);
    return tex;
  })();

  // Colour, side panels, chest logo and back print, painted on one canvas.
  // u: 0 and 1 = back centre, 0.5 = chest. v: 0 = hem, 1 = collar.
  const art = document.createElement("canvas"); art.width = 2048; art.height = 1024;
  const artTex = new THREE.CanvasTexture(art);
  artTex.colorSpace = THREE.SRGBColorSpace;
  artTex.anisotropy = 4;
  function paint() {
    const g = art.getContext("2d"), W = art.width, H = art.height;
    g.fillStyle = design.color; g.fillRect(0, 0, W, H);
    // side panels under the arms
    g.fillStyle = design.accent;
    for (const u of [0.25, 0.75]) g.fillRect(u * W - 34, H * 0.18, 68, H * 0.82);
    const light = isLight(design.color);
    const ink = light ? "#1f2430" : "#f6f2ee";
    if (design.logo) { // heart-beat line and wordmark on the left chest (wearer's left = u 0.75 side)
      const cx = W * 0.565, cy = H * 0.3;
      g.strokeStyle = design.accent; g.lineWidth = 9; g.lineJoin = g.lineCap = "round";
      g.beginPath();
      [[-60, 0], [-25, 0], [-12, -34], [4, 36], [18, -14], [28, 0], [60, 0]].forEach(([x, y], i) => (i ? g.lineTo(cx + x, cy + y) : g.moveTo(cx + x, cy + y)));
      g.stroke();
      g.fillStyle = ink; g.font = "700 26px Inter, system-ui, sans-serif"; g.textAlign = "center";
      g.fillText("PULSEGUARD", cx, cy + 70);
    }
    const name = design.name, num = design.number;
    if (name || num != null) { // drawn twice so it wraps over the back seam
      for (const x of [0, W]) {
        g.textAlign = "center"; g.fillStyle = ink;
        if (name) { g.font = "800 104px Inter, system-ui, sans-serif"; g.fillText(name, x, H * 0.26); }
        if (num != null) {
          g.font = "900 300px Inter, system-ui, sans-serif";
          g.lineWidth = 10; g.strokeStyle = design.accent; g.strokeText(String(num), x, H * 0.58);
          g.fillText(String(num), x, H * 0.6);
        }
      }
    }
    artTex.needsUpdate = true;
  }

  const fabric = new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.92, side: THREE.BackSide, bumpMap: knit, bumpScale: 0.6 });
  const inside = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.FrontSide }); // seen through the neck (the torso faces wind inward)
  const sleeveMat = new THREE.MeshStandardMaterial({ roughness: 0.92, side: THREE.DoubleSide, bumpMap: knit, bumpScale: 0.6 });
  const ribMat = new THREE.MeshStandardMaterial({ roughness: 0.85 });

  function torsoGeometry() {
    const R = 90, S = 120, pos = [], uv = [], idx = [];
    for (let i = 0; i <= R; i++) {
      for (let j = 0; j <= S; j++) {
        const th = (j / S) * 360 - 180;
        const t = (i / R) * topT(th);
        const p = surface(th, t);
        pos.push(p.x, p.y, p.z); uv.push(j / S, t);
      }
    }
    for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) {
      const a = i * (S + 1) + j, b = a + S + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  const ring = (tOf, tube) => {
    const pts = Array.from({ length: 120 }, (_, i) => { const th = (i / 120) * 360 - 180; return surface(th, tOf(th)); });
    return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 240, tube, 8, true), ribMat);
  };

  function build() {
    for (const c of [...group.children]) { group.remove(c); c.geometry?.dispose(); }
    const torso = torsoGeometry();
    group.add(new THREE.Mesh(torso, fabric), new THREE.Mesh(torso, inside));
    group.add(ring(topT, 0.01));
    group.add(ring(() => 0, 0.006));
    const len = SLEEVE_LEN[design.sleeves] ?? 0.2;
    const { s, f } = dims();
    for (const side of [-1, 1]) {
      const sh = surface(90 * side, 0.8);
      if (!len) {
        const arm = new THREE.Mesh(new THREE.TorusGeometry(0.085 * s, 0.009, 10, 48), ribMat);
        arm.position.copy(sh).add(new THREE.Vector3(-0.012 * side, -0.06, 0)); arm.rotation.y = Math.PI / 2; arm.rotation.x = 0.15 * side;
        group.add(arm);
        continue;
      }
      const dir = new THREE.Vector3(0.8 * side, -0.6, 0).normalize();
      const r0 = 0.092 * s * f, r1 = (len > 0.3 ? 0.045 : 0.074) * s * f, L = len * s;
      const geo = new THREE.CylinderGeometry(r0, r1, L, 48, 8, true);
      geo.translate(0, -L / 2, 0);
      const sleeve = new THREE.Mesh(geo, sleeveMat);
      sleeve.position.copy(sh).add(new THREE.Vector3(-0.06 * side, -0.01, 0));
      sleeve.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
      group.add(sleeve);
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(r1, 0.008, 8, 48), ribMat);
      cuff.position.copy(sleeve.position).addScaledVector(dir, L);
      cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
      group.add(cuff);
    }
    if (showSensors) addSensors();
    tint();
    const x = showSensors;
    for (const m of [fabric, sleeveMat, inside]) { m.transparent = x; m.opacity = x ? 0.45 : 1; m.depthWrite = !x; m.needsUpdate = true; }
    paint();
  }

  function tint() {
    sleeveMat.color.set(design.color);
    ribMat.color.set(design.accent);
    inside.color.set(design.color).multiplyScalar(0.55);
  }

  function addSensors() {
    const level = PACK_ORDER.indexOf(design.pack);
    const parts = SENSORS.filter((p) => PACK_ORDER.indexOf(p.pack) <= level);
    if (design.edgeAi) {
      parts.push(EDGE_MODULE);
      const battery = parts.findIndex((p) => p.w === 0.06);
      parts[battery] = { ...parts[battery], w: 0.075, h: 0.045 };
    }
    for (const p of parts) {
      const geo = p.round ? new THREE.CylinderGeometry(p.w / 2, p.w / 2, 0.004, 32).rotateX(Math.PI / 2) : new THREE.BoxGeometry(p.w, p.h, 0.006);
      const mat = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.4, metalness: p.round ? 0.6 : 0.1, emissive: p.glow ? p.color : 0x000000, emissiveIntensity: p.glow ? 1.2 : 0 });
      const m = new THREE.Mesh(geo, mat);
      const pos = surface(p.theta, p.t), n = normalAt(p.theta, p.t);
      m.position.copy(pos).addScaledVector(n, 0.004);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
      group.add(m);
    }
  }

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = "100%"; renderer.domElement.style.height = "100%";
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(stage);
  resize();

  let tween = null;
  const VIEWS = { front: [0, 0.12, 1.7], back: [0, 0.12, -1.7], side: [1.7, 0.12, 0] };
  function setView(name) {
    controls.autoRotate = false;
    const from = camera.position.clone(), to = new THREE.Vector3(...VIEWS[name]);
    tween = { from, to, start: performance.now() };
  }

  let running = false, raf = 0;
  function frame(now) {
    if (!running) return;
    if (tween) {
      const k = Math.min(1, (now - tween.start) / 500), e = 1 - Math.pow(1 - k, 3);
      camera.position.lerpVectors(tween.from, tween.to, e);
      if (k >= 1) tween = null;
    }
    controls.update();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }

  build();
  return {
    update(next) {
      const rebuild = ["size", "fit", "sleeves", "collar", "pack", "edgeAi"].some((k) => next[k] !== design[k]);
      design = { ...next };
      if (rebuild) build();
      else { tint(); paint(); }
    },
    setSensors(on) { showSensors = on; build(); },
    setView,
    spin(on) { controls.autoRotate = on; },
    start() { if (!running) { running = true; applyTheme(); resize(); raf = requestAnimationFrame(frame); } },
    stop() { running = false; cancelAnimationFrame(raf); },
    /** Small JPEG of the current view. */
    snapshot() { renderer.render(scene, camera); return renderer.domElement.toDataURL("image/jpeg", 0.8); },
  };
}

function isLight(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150;
}
