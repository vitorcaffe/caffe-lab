import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const BLUE = 0x2459ff, INK = 0x111317, FONT = 'Archivo, Arial, sans-serif';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = t => t * t * (3 - 2 * t);
const outQ = t => 1 - Math.pow(1 - t, 4);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export function createStage(canvas, hooks) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.autoClear = false;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.75;
  const BG = new THREE.Color(0xf2f4f7);
  scene.fog = new THREE.Fog(BG, 15, 34);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80);

  // ---------- materiais ----------
  const M = (color, roughness = 0.5, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const mat = {
    black: M(0x15171b, 0.42, 0.2), matte: M(0x1d2025, 0.8), white: M(0xf4f5f7, 0.38), tray: M(0xc9ced6, 0.6, 0.3), pcb: M(0x181b20, 0.7, 0.1),
    steel: M(0xd3d7dd, 0.28, 0.9), dark: M(0x3a3f47, 0.4, 0.7), gold: M(0xc9a75a, 0.35, 0.9), blue: M(BLUE, 0.35), glow: new THREE.MeshBasicMaterial({ color: 0x6f93ff, toneMapped: false }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.1, depthWrite: false }),
    coffee: M(0x3b2115, 0.25),
  };
  const shadow = o => (o.traverse(m => { if (m.isMesh && m.material !== mat.glass && !m.material.transparent) { m.castShadow = true; m.receiveShadow = true; } }), o);
  const box = (g, w, h, d, m, x = 0, y = 0, z = 0, r = 0) => {
    const geo = r ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d);
    const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); g.add(me); return me;
  };
  const cyl = (g, r, h, m, x = 0, y = 0, z = 0, axis = 'y', seg = 40, r2 = r) => {
    const me = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, seg), m); me.position.set(x, y, z);
    if (axis === 'z') me.rotation.x = Math.PI / 2; if (axis === 'x') me.rotation.z = Math.PI / 2; g.add(me); return me;
  };
  const texts = [];
  /** Plaquinha com texto desenhado em canvas. set(texto) redesenha. */
  const label = (g, w, h, x, y, z, draw, basic) => {
    const c = document.createElement('canvas'); c.width = 768; c.height = Math.round((768 * h) / w);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5 }));
    me.position.set(x, y, z); g.add(me);
    me.userData.set = v => { const k = c.getContext('2d'); k.clearRect(0, 0, c.width, c.height); draw(k, c.width, c.height, v); t.needsUpdate = true; };
    texts.push(me); return me;
  };
  const fitText = (k, s, x, y, max, size, weight = 700, stretch = 'expanded') => {
    do { k.font = `${weight} ${size}px ${FONT}`; try { k.fontStretch = stretch; } catch { /* navegador antigo */ } size -= 2; } while (k.measureText(s).width > max && size > 12);
    k.fillText(s, x, y);
  };
  const fan = (g, r, x, y, z, frame = mat.black, blade = mat.dark) => {
    const f = new THREE.Group(); f.position.set(x, y, z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.07, 10, 48), frame); f.add(ring);
    const rot = new THREE.Group();
    for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(r * 0.36, r * 0.64, r * 0.035), blade); b.position.y = r * 0.56; b.rotation.y = 0.55; const p = new THREE.Group(); p.rotation.z = (i / 9) * Math.PI * 2; p.add(b); rot.add(p); }
    cyl(rot, r * 0.27, r * 0.16, frame, 0, 0, 0, 'z');
    f.add(rot); g.add(f); fans.push(rot); return f;
  };
  const fans = [];

  // ---------- laboratório ----------
  const lab = new THREE.Group(); scene.add(lab);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 64), M(0xf4f6f8, 0.55, 0.05)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; lab.add(floor);
  const line = (pts, color = 0xc4cad3, op = 1) => { const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), new THREE.LineBasicMaterial({ color, transparent: true, opacity: op })); return l; };
  { // parede curva com juntas, e linhas no piso
    const p = [], R = 15;
    for (let i = -9; i <= 9; i++) { const a = -Math.PI / 2 + i * 0.13; p.push(Math.cos(a) * R, 0, Math.sin(a) * R + 4, Math.cos(a) * R, 12, Math.sin(a) * R + 4); }
    for (const y of [0.35, 5.2]) for (let i = -40; i < 40; i++) { const a = -Math.PI / 2 + i * 0.03, b = a + 0.03; p.push(Math.cos(a) * R, y, Math.sin(a) * R + 4, Math.cos(b) * R, y, Math.sin(b) * R + 4); }
    lab.add(line(p, 0xcdd3dc, 0.9));
    const f = []; for (const r of [4.6, 4.75, 7.4]) for (let i = 0; i < 160; i++) { const a = (i / 160) * Math.PI * 2, b = ((i + 1) / 160) * Math.PI * 2; f.push(Math.cos(a) * r, 0.004, Math.sin(a) * r, Math.cos(b) * r, 0.004, Math.sin(b) * r); }
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; f.push(Math.cos(a) * 4.75, 0.004, Math.sin(a) * 4.75, Math.cos(a) * 7.4, 0.004, Math.sin(a) * 7.4); }
    lab.add(line(f, 0xc3cad5, 0.8));
  }
  // pódio de três degraus com pontos de luz, como na referência
  const podium = new THREE.Group(); lab.add(podium);
  const step = (r, h, y, m) => { const me = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.05, h, 96), m); me.position.y = y + h / 2; podium.add(me); return me; };
  step(3.2, 0.2, 0, M(0x101216, 0.3, 0.45)); step(2.85, 0.18, 0.2, M(0x16181d, 0.3, 0.45)); step(2.5, 0.05, 0.38, M(0xffffff, 0.25, 0.1));
  const TOP = 0.43;
  for (const [r, y, n] of [[3.235, 0.1, 72], [2.885, 0.29, 48]]) {
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.024, 10, 8), new THREE.MeshBasicMaterial({ color: 0xa9c0ff, toneMapped: false }), n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; o.position.set(Math.cos(a) * r, y, Math.sin(a) * r); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } podium.add(im);
  }
  const lip = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.012, 8, 160), mat.glow); lip.rotation.x = Math.PI / 2; lip.position.y = TOP; podium.add(lip);
  shadow(podium);
  // anéis de luz atrás do pódio
  const halo = new THREE.Group(); halo.position.set(0, 2.0, -1.9); halo.scale.setScalar(0.94); scene.add(halo); const rings = [];
  const arc = (r, th, from, len, color, op, sp) => { const me = new THREE.Mesh(new THREE.RingGeometry(r, r + th, 128, 1, from, len), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, side: 2, fog: false, depthWrite: false, toneMapped: false })); me.userData.sp = sp; halo.add(me); rings.push(me); };
  arc(2.62, 0.022, 0, 6.283, BLUE, 0.85, 0); arc(2.74, 0.008, 0, 6.283, INK, 0.35, 0);
  for (let i = 0; i < 4; i++) arc(2.86, 0.16, i * 1.57, 0.5, BLUE, 0.13, 0.05);
  for (let i = 0; i < 3; i++) arc(3.1, 0.035, i * 2.09, 1.1, INK, 0.75, -0.08);
  arc(3.26, 0.008, 0.4, 4.6, INK, 0.4, 0.04); arc(3.42, 0.05, 2.2, 0.8, BLUE, 0.6, 0.1); arc(3.42, 0.02, 4.6, 1.3, INK, 0.45, 0.1);
  { const p = []; for (let i = 0; i < 180; i++) { const a = (i / 180) * Math.PI * 2, l = i % 15 ? 0.05 : 0.13; p.push(Math.cos(a) * 3.62, Math.sin(a) * 3.62, 0, Math.cos(a) * (3.62 + l), Math.sin(a) * (3.62 + l), 0); } const t = line(p, INK, 0.38); t.material.fog = false; t.userData.sp = -0.03; halo.add(t); rings.push(t); }

  // ---------- luzes ----------
  const key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(-4.5, 8.5, 7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -3, near: 1, far: 24 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.9); fill.position.set(6, 4, 5);
  const inner = new THREE.PointLight(0x8fb0ff, 3, 3.2); inner.position.set(1.1, 2.5, 0.35);
  for (const l of [key, fill, inner]) { l.layers.enable(1); scene.add(l); }

  // ---------- computador ----------
  const rig = new THREE.Group(); rig.position.y = TOP; rig.scale.setScalar(1.2); scene.add(rig);
  const parts = {}, CX = 0.72, CY = 1.22;
  const part = (id, x, y, z, explode, R, view = [0.25, -0.45]) => {
    const g = new THREE.Group(); g.position.set(x, y, z); rig.add(g);
    parts[id] = { id, g, home: g.position.clone(), homeQ: new THREE.Quaternion(), ex: new THREE.Vector3(...explode), R, view, a: 0, x: 0, t: -1, body: new THREE.Group() }; g.add(parts[id].body); return parts[id].body;
  };
  // gabinete (não é clicável)
  const chassis = new THREE.Group(); chassis.position.set(CX, CY, 0); rig.add(chassis);
  { const W = 2.15, H = 2.3, D = 1.0, t = 0.05;
    box(chassis, W, t, D, mat.black, 0, H / 2, 0, 0.02); box(chassis, W, t * 1.4, D, mat.black, 0, -H / 2, 0, 0.02);
    box(chassis, W, H, 0.03, mat.tray, 0, 0, -D / 2 + 0.02); box(chassis, t, H, D, mat.black, -W / 2, 0, 0, 0.02); box(chassis, t, H, D, mat.black, W / 2, 0, 0, 0.02);
    for (const x of [-W / 2, W / 2]) box(chassis, t, H, t, mat.black, x, 0, D / 2, 0.015);
    box(chassis, W * 0.96, H * 0.96, 0.012, mat.glass, 0, 0, D / 2);
    for (const x of [-0.8, 0.8]) box(chassis, 0.22, 0.07, 0.8, mat.matte, x, -H / 2 - 0.06, 0, 0.02);
    box(chassis, W * 0.94, 0.02, D * 0.9, mat.black, 0, -0.62, 0);
    for (const y of [0.72, 0.12]) { const f = fan(chassis, 0.27, W / 2 - 0.09, y, 0); f.rotation.y = -Math.PI / 2; }
    box(chassis, W * 0.8, 0.012, 0.012, mat.glow, 0, H / 2 - 0.05, -0.4);
  }
  const X = CX - 0.26, Y = CY + 0.28; // centro da placa-mãe
  { const g = part('board', X, Y, -0.42, [-0.1, 0.25, -0.75], 0.95);
    box(g, 1.28, 1.42, 0.035, mat.pcb, 0, 0, 0, 0.015);
    box(g, 0.2, 0.5, 0.12, mat.steel, -0.5, 0.34, 0.07, 0.02); box(g, 0.46, 0.13, 0.1, mat.steel, -0.14, 0.62, 0.06, 0.02);
    box(g, 0.36, 0.36, 0.02, mat.steel, -0.13, 0.3, 0.025, 0.01);
    for (let i = 0; i < 4; i++) box(g, 0.03, 0.6, 0.035, i % 2 ? mat.dark : mat.black, 0.2 + i * 0.065, 0.3, 0.03);
    box(g, 0.82, 0.045, 0.05, mat.steel, -0.1, -0.2, 0.035); box(g, 0.82, 0.04, 0.045, mat.black, -0.1, -0.52, 0.035);
    box(g, 0.34, 0.3, 0.05, mat.dark, 0.36, -0.42, 0.04, 0.02); box(g, 0.05, 0.3, 0.07, mat.black, 0.6, 0.18, 0.04);
    for (let i = 0; i < 9; i++) cyl(g, 0.018, 0.05, mat.steel, -0.55 + (i % 5) * 0.07, i < 5 ? -0.64 : -0.58, 0.04, 'z', 12);
    parts.board.label = label(g, 0.5, 0.12, -0.36, -0.36, 0.022, (k, w, h, v) => { k.fillStyle = '#e8ebf0'; k.textBaseline = 'middle'; fitText(k, v, 8, h / 2, w - 16, 110); });
  }
  { const g = part('cpu', X - 0.13, Y + 0.3, -0.375, [-0.35, 0.55, 0.75], 0.3, [0.3, -0.4]);
    box(g, 0.32, 0.32, 0.014, M(0x20382c, 0.7), 0, 0, 0); box(g, 0.25, 0.25, 0.03, mat.steel, 0, 0, 0.018, 0.012);
    for (let i = 0; i < 100; i++) if ((i % 10) * 2 !== 9) box(g, 0.018, 0.018, 0.006, mat.gold, -0.13 + (i % 10) * 0.029, -0.13 + Math.floor(i / 10) * 0.029, -0.01);
    parts.cpu.label = label(g, 0.22, 0.2, 0, 0, 0.0345, (k, w, h, v) => { k.fillStyle = '#2b2f36'; k.textAlign = 'center'; k.textBaseline = 'middle'; fitText(k, v[0], w / 2, h * 0.36, w * 0.92, 130, 600); fitText(k, v[1], w / 2, h * 0.62, w * 0.92, 170, 800); });
  }
  { const g = part('cooler', X - 0.13, Y + 0.3, -0.33, [-0.45, 0.85, 1.35], 0.55, [0.2, -0.6]);
    const v = { air: new THREE.Group(), aio: new THREE.Group(), box: new THREE.Group() }; Object.values(v).forEach(o => g.add(o)); parts.cooler.variants = v;
    // torre
    for (let i = 0; i < 16; i++) box(v.air, 0.5, 0.012, 0.36, mat.steel, 0, -0.28 + i * 0.037, 0.32); box(v.air, 0.52, 0.03, 0.38, mat.black, 0, 0.32, 0.32, 0.01);
    for (const x of [-0.17, -0.06, 0.06, 0.17]) cyl(v.air, 0.018, 0.4, mat.gold, x, 0, 0.17, 'z', 12); box(v.air, 0.24, 0.24, 0.04, mat.gold, 0, 0, 0.03, 0.01);
    fan(v.air, 0.25, 0, 0, 0.535);
    // box
    cyl(v.box, 0.27, 0.13, mat.steel, 0, 0, 0.09, 'z', 32); for (let i = 0; i < 24; i++) { const b = box(v.box, 0.012, 0.27, 0.12, mat.dark, 0, 0, 0.09); b.rotation.z = (i / 24) * Math.PI; } fan(v.box, 0.24, 0, 0, 0.19);
    // water cooler: bomba, mangueiras e radiador no topo
    cyl(v.aio, 0.17, 0.14, mat.black, 0, 0, 0.09, 'z'); const rg = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.01, 8, 48), mat.glow); rg.position.z = 0.165; v.aio.add(rg);
    for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.05 + 0.12, 0.05, 0.08), new THREE.Vector3(0.42 + s * 0.05, 0.12, 0.3), new THREE.Vector3(0.68 + s * 0.06, 0.38, 0.34), new THREE.Vector3(0.7 + s * 0.06, 0.52, 0.32)]); v.aio.add(new THREE.Mesh(new THREE.TubeGeometry(c, 30, 0.03, 10), mat.matte)); }
    box(v.aio, 1.35, 0.1, 0.46, mat.black, 0.28, 0.53, 0.3, 0.02); for (const x of [-0.16, 0.28, 0.72]) { const f = fan(v.aio, 0.19, x, 0.455, 0.3); f.rotation.x = Math.PI / 2; }
  }
  { const g = part('ram', X + 0.3, Y + 0.3, -0.33, [0.55, 0.65, 1.1], 0.42, [0.1, 0.55]); parts.ram.sticks = [];
    [1, 3, 0, 2].forEach(i => { const s = new THREE.Group(); s.position.x = (i - 1.5) * 0.065; box(s, 0.02, 0.58, 0.2, mat.pcb, 0, 0, 0.04); box(s, 0.042, 0.6, 0.18, mat.white, 0, 0, 0.09, 0.01); box(s, 0.044, 0.56, 0.018, mat.glow, 0, 0, 0.187, 0.006);
      const l = label(s, 0.4, 0.09, 0.0225, 0, 0.08, (k, w, h, v) => { k.fillStyle = '#15171b'; k.textAlign = 'center'; k.textBaseline = 'middle'; fitText(k, v, w / 2, h / 2, w * 0.9, 110); }); l.rotation.set(0, Math.PI / 2, 0); l.rotation.order = 'YXZ'; l.rotation.z = Math.PI / 2; s.userData.label = l; g.add(s); parts.ram.sticks.push(s); });
  }
  { const g = part('gpu', CX - 0.12, CY - 0.27, 0.12, [0.1, -0.15, 1.95], 0.86, [0.12, -0.5]);
    box(g, 1.62, 0.6, 0.03, mat.pcb, 0, 0, -0.1, 0.01); const back = box(g, 1.62, 0.6, 0.02, mat.black, 0, 0, -0.125, 0.008); back.name = 'back';
    for (let i = 0; i < 34; i++) box(g, 0.012, 0.54, 0.12, mat.steel, -0.76 + i * 0.046, 0, -0.02);
    box(g, 1.66, 0.1, 0.17, mat.white, 0, 0.28, 0, 0.03); box(g, 1.66, 0.07, 0.17, mat.white, 0, -0.29, 0, 0.03);
    for (const x of [-0.81, -0.27, 0.27, 0.81]) box(g, x % 1 && Math.abs(x) > 0.5 ? 0.07 : 0.05, 0.6, 0.17, mat.white, x, 0, 0, 0.02);
    parts.gpu.fans = [-0.54, 0, 0.54].map(x => fan(g, 0.225, x, 0, 0.06, mat.black, mat.matte));
    box(g, 0.02, 0.68, 0.28, mat.steel, -0.86, 0.02, -0.02); box(g, 0.75, 0.04, 0.02, mat.gold, -0.2, -0.32, -0.1); box(g, 0.2, 0.06, 0.09, mat.black, 0.5, 0.33, -0.05);
    parts.gpu.label = label(g, 0.9, 0.085, -0.25, 0.28, 0.0865, (k, w, h, v) => { k.fillStyle = '#111317'; k.textBaseline = 'middle'; fitText(k, v, 6, h / 2 + 2, w - 12, 66, 800); });
  }
  { const g = part('ssd', CX + 0.72, CY - 0.86, 0.1, [1.0, -0.05, 1.0], 0.36, [0.25, -0.5]);
    const v = { nvme: new THREE.Group(), sata: new THREE.Group(), hdd: new THREE.Group() }; Object.values(v).forEach(o => g.add(o)); parts.ssd.variants = v;
    box(v.nvme, 0.58, 0.16, 0.014, mat.pcb); for (const x of [-0.18, 0.02]) box(v.nvme, 0.15, 0.12, 0.02, mat.black, x, 0, 0.014, 0.004); box(v.nvme, 0.09, 0.09, 0.018, mat.dark, 0.17, 0, 0.013); box(v.nvme, 0.02, 0.13, 0.016, mat.gold, 0.29, 0, 0);
    box(v.sata, 0.5, 0.36, 0.05, mat.black, 0, 0, 0, 0.015); box(v.hdd, 0.54, 0.38, 0.13, mat.steel, 0, 0, 0, 0.02); cyl(v.hdd, 0.14, 0.01, mat.dark, -0.07, 0, 0.068, 'z'); box(v.hdd, 0.12, 0.3, 0.01, mat.dark, 0.19, 0, 0.066);
    parts.ssd.label = label(g, 0.34, 0.1, -0.04, 0, 0.026, (k, w, h, v) => { k.fillStyle = '#fff'; k.fillRect(0, 0, w, h); k.fillStyle = '#111317'; k.textAlign = 'center'; k.textBaseline = 'middle'; fitText(k, v, w / 2, h / 2 + 4, w * 0.88, 130, 800); });
  }
  { const g = part('psu', CX - 0.5, CY - 0.88, 0, [-0.9, -0.1, 1.05], 0.56, [0.25, 0.5]);
    box(g, 0.86, 0.42, 0.72, mat.black, 0, 0, 0, 0.02); for (let i = 0; i < 6; i++) box(g, 0.05, 0.06, 0.02, mat.matte, 0.12 + (i % 3) * 0.09, i < 3 ? -0.06 : -0.15, 0.362);
    parts.psu.label = label(g, 0.62, 0.2, -0.05, 0.05, 0.3625, (k, w, h, v) => { k.fillStyle = '#fff'; k.textBaseline = 'middle'; fitText(k, v, 10, h / 2, w - 20, 210, 800); });
    const f = fan(g, 0.27, 0, 0.215, 0, mat.dark, mat.matte); f.rotation.x = -Math.PI / 2;
  }
  { const g = part('monitor', -1.25, 0.98, -0.1, [-0.75, 0.25, 0.4], 0.85, [0.05, -0.35]); parts.monitor.homeQ.setFromEuler(new THREE.Euler(0, 0.3, 0));
    box(g, 1.56, 0.92, 0.05, mat.black, 0, 0.15, 0, 0.02); box(g, 0.1, 1.0, 0.05, mat.dark, 0, -0.46, -0.08, 0.02); box(g, 0.66, 0.025, 0.36, mat.dark, 0, -0.965, -0.02, 0.012);
    parts.monitor.label = label(g, 1.49, 0.84, 0, 0.16, 0.0265, (k, w, h, v) => {
      k.fillStyle = '#0c0e12'; k.fillRect(0, 0, w, h); k.fillStyle = '#fff'; k.textBaseline = 'alphabetic';
      k.font = `800 150px ${FONT}`; const nw = k.measureText(v[0]).width; k.fillText(v[0], 44, 208); k.font = `500 40px ${FONT}`; k.fillText(v[1], 56 + nw, 208);
      k.fillStyle = '#9aa3b2'; k.font = `500 30px ${FONT}`; k.fillText(v[2], 46, 270, w - 92);
      k.strokeStyle = '#6f93ff'; k.lineWidth = 5; k.beginPath(); for (let i = 0; i <= 60; i++) { const y = h - 70 - (Math.sin(i * 0.5) * 0.5 + Math.sin(i * 0.23 + 1) + 1.5) * 16; i ? k.lineTo(46 + (i * (w - 92)) / 60, y) : k.moveTo(46, y); } k.stroke();
    }, true);
  }
  // contorno do PC vazio: aparece antes de a pessoa montar o setup
  const ghost = new THREE.Group(); rig.add(ghost); const gm = new THREE.LineBasicMaterial({ color: BLUE, transparent: true, opacity: 0.55 });
  const gbox = (w, h, d, x, y, z) => { const l = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), gm); l.position.set(x, y, z); ghost.add(l); };
  gbox(2.15, 2.3, 1, CX, CY, 0); gbox(1.28, 1.42, 0.04, X, Y, -0.42); gbox(0.5, 0.6, 0.55, X - 0.13, Y + 0.3, -0.05); gbox(1.66, 0.62, 0.2, CX - 0.12, CY - 0.27, 0.12); gbox(0.24, 0.6, 0.18, X + 0.3, Y + 0.3, -0.26); gbox(0.86, 0.42, 0.72, CX - 0.5, CY - 0.88, 0); gbox(0.5, 0.36, 0.1, CX + 0.72, CY - 0.86, 0.1); gbox(1.56, 0.92, 0.06, -1.25, 1.13, -0.1); gbox(0.66, 0.02, 0.36, -1.25, 0.02, -0.12);
  shadow(rig);
  const hitables = []; for (const p of Object.values(parts)) p.body.traverse(m => { if (m.isMesh) { m.userData.part = p.id; hitables.push(m); } });

  // ---------- personagens ----------
  const chars = {};
  const eyes = (g, x, y, z, r, white = true) => { const e = new THREE.Group(); e.position.set(x, y, z); const pup = [];
    for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), white ? M(0xffffff, 0.25) : M(0x0d0f12, 0.2)); a.scale.set(1, 1.25, 0.45); a.position.x = s * r * 1.25; e.add(a); if (white) { const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.5, 18, 14), M(0x0d0f12, 0.2)); p.position.set(s * r * 1.25, 0, r * 0.36); p.scale.z = 0.4; e.add(p); pup.push(p); } }
    g.add(e); return { e, pup, r }; };
  const tube = (g, pts, r, m) => { const me = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 24, r, 10), m); g.add(me); return me; };
  const char = (id, x, z, ry, s) => { const g = new THREE.Group(), b = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); g.add(b); scene.add(g); chars[id] = { g, b, y: 0, hop: 0, ry }; return b; };
  { // Pino: capacitor com uma caneca de café
    const b = char('pino', -2.55, 2.35, 0.3, 1.15);
    cyl(b, 0.27, 0.62, mat.black, 0, 0.55, 0); cyl(b, 0.275, 0.05, mat.black, 0, 0.87, 0, 'y', 40, 0.24); cyl(b, 0.232, 0.03, mat.steel, 0, 0.89, 0); box(b, 0.36, 0.008, 0.018, mat.dark, 0, 0.907, 0); box(b, 0.018, 0.008, 0.36, mat.dark, 0, 0.907, 0);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.2725, 0.2725, 0.6, 20, 1, true, 1.0, 0.75), mat.white); st.position.y = 0.55; b.add(st);
    for (const x of [-0.1, 0.1]) { tube(b, [[x, 0.26, 0], [x, 0.12, 0], [x, 0.03, 0.02]], 0.02, mat.steel); box(b, 0.12, 0.05, 0.18, mat.white, x, 0.03, 0.04, 0.024); }
    chars.pino.eyes = eyes(b, -0.02, 0.64, 0.255, 0.062); tube(b, [[-0.06, 0.5, 0.268], [-0.01, 0.478, 0.275], [0.045, 0.5, 0.268]], 0.009, mat.white);
    tube(b, [[-0.26, 0.55, 0], [-0.4, 0.42, 0.06], [-0.36, 0.3, 0.12]], 0.02, mat.steel);
    tube(b, [[0.26, 0.55, 0.02], [0.4, 0.46, 0.12], [0.36, 0.52, 0.26]], 0.02, mat.steel);
    const mug = new THREE.Group(); mug.position.set(0.35, 0.56, 0.32); cyl(mug, 0.075, 0.14, mat.white, 0, 0, 0, 'y', 28, 0.085); cyl(mug, 0.074, 0.004, mat.coffee, 0, 0.071, 0); const h = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.013, 8, 20), mat.white); h.position.set(0.095, 0, 0); mug.add(h); b.add(mug);
  }
  { // Ohm: o símbolo da resistência elétrica
    const b = char('ohm', 2.62, 2.3, -0.3, 1.2), p = [];
    p.push([-0.34, 0.07, 0], [-0.2, 0.07, 0], [-0.13, 0.1, 0]); for (let i = 0; i <= 18; i++) { const a = THREE.MathUtils.degToRad(238 - (i / 18) * 296); p.push([Math.cos(a) * 0.29, 0.47 + Math.sin(a) * 0.31, 0]); } p.push([0.13, 0.1, 0], [0.2, 0.07, 0], [0.34, 0.07, 0]);
    const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q)), false, 'centripetal'), 160, 0.082, 18), mat.blue); b.add(t);
    for (const x of [-0.34, 0.34]) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.082, 18, 14), mat.blue); c.position.set(x, 0.07, 0); b.add(c); }
    chars.ohm.eyes = eyes(b, 0, 0.785, 0.065, 0.06); 
  }
  { // Fita: cabo flat com conector na cabeça
    const b = char('fita', 1.5, 3.25, -0.12, 1.0), n = 40, W = 0.4, pos = [], uv = [], ix = [];
    const cv = new THREE.CatmullRomCurve3([[0, 0.06, -0.05], [0, 0.1, 0.22], [0, 0.26, 0.2], [0, 0.34, -0.08], [0, 0.5, -0.1], [0, 0.62, 0.02]].map(q => new THREE.Vector3(...q)));
    for (let i = 0; i <= n; i++) { const q = cv.getPoint(i / n); pos.push(-W / 2, q.y, q.z, W / 2, q.y, q.z); uv.push(0, i / n, 1, i / n); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals();
    const c = document.createElement('canvas'); c.width = 256; c.height = 4; const k = c.getContext('2d'); for (let i = 0; i < 16; i++) { k.fillStyle = i === 0 ? '#2459ff' : i % 2 ? '#b9c0cb' : '#8d96a4'; k.fillRect(i * 16, 0, 16, 4); } const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    b.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tx, side: 2, roughness: 0.55 })));
    box(b, 0.52, 0.08, 0.16, mat.black, 0, 0.045, -0.05, 0.02); box(b, 0.54, 0.24, 0.17, mat.black, 0, 0.72, 0.03, 0.03); for (let i = 0; i < 10; i++) box(b, 0.014, 0.07, 0.014, mat.gold, -0.2 + i * 0.0445, 0.865, 0.03);
    chars.fita.eyes = eyes(b, 0, 0.73, 0.115, 0.055); 
  }
  for (const c of Object.values(chars)) shadow(c.g);

  // retratos dos personagens para a interface
  const faces = {};
  function portraits() {
    renderer.setPixelRatio(1); renderer.setSize(256, 256, false); renderer.setClearColor(0, 0); const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20), solo = new THREE.Scene(); solo.environment = scene.environment; const l = key.clone(); l.castShadow = false; solo.add(l);
    for (const [id, c] of Object.entries(chars)) { const [par, p, r] = [c.g.parent, c.g.position.clone(), c.g.rotation.y]; solo.add(c.g); c.g.position.set(0, 0, 0); c.g.rotation.y = -0.18; const s = c.g.scale.x; cam.position.set(0, 0.62 * s, 3.1); cam.lookAt(0.02, 0.5 * s, 0); renderer.clear(); renderer.render(solo, cam); faces[id] = canvas.toDataURL('image/png'); par.add(c.g); c.g.position.copy(p); c.g.rotation.y = r; }
  }
  portraits();

  // ---------- segunda passada: véu claro + peça na mão ----------
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { o: { value: 0 }, c: { value: new THREE.Color(0xf2f4f7) } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform float o;uniform vec3 c;void main(){gl_FragColor=vec4(c,o);\n#include <colorspace_fragment>\n}' }));
  veil.frustumCulled = false; const veilScene = new THREE.Scene(); veilScene.add(veil); const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // ---------- estado ----------
  const S = { mode: 'intro', sel: null, e: 0, explode: 0, exT: 0, built: false, t0: -1, yaw: 0, yawV: 0, spin: 0, spinV: 0, tilt: 0, lean: [0, 0], leanT: [0, 0], shift: 0, shiftY: 0, dist: 14, ghost: 1, hover: null, narrow: false, char: 1 };
  const base = { pos: new THREE.Vector3(), look: new THREE.Vector3() }, ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9);
  let W = 1, H = 1, cap2 = 1.75, slow = 0, frames = 0;
  function resize() { const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return; W = r.width; H = r.height; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, cap2)); renderer.setSize(W, H, false); camera.aspect = W / H; S.narrow = innerWidth < 900; }
  new ResizeObserver(resize).observe(canvas); resize();

  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), eu = new THREE.Euler(), rq = new THREE.Quaternion();
  let last = 0, clock = 0, raf = 0, first = true;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const raw = (now - last) / 1000 || 0.016, dt = Math.min(0.05, raw); last = now;
    // PC fraco: baixa a nitidez e depois desliga as sombras, para o site continuar fluido
    if (raw < 1 && ++frames > 20) { slow = slow * 0.94 + raw * 0.06; if (slow > 0.036 && frames > 60) { if (cap2 > 0.8) { cap2 = cap2 > 1 ? 1 : 0.75; resize(); } else if (key.castShadow) key.castShadow = false; frames = 0; slow = 0; } } clock += dt; const fast = reduced ? 60 : 1;
    // aproximação
    const goal = S.sel ? 1 : 0; S.e = reduced ? goal : clamp(S.e + (goal ? dt / 1.15 : -dt / 0.75)); const e = goal ? outQ(S.e) : smooth(S.e);
    if (!goal && S.e === 0 && S.held) { setLayer(S.held, 0); S.held = null; hooks.onReturned?.(); }
    S.explode = damp(S.explode, S.exT, 4 * fast, dt); S.ghost = damp(S.ghost, S.built ? (Object.values(parts).every(p => p.t >= 0) ? 0 : 0.6) : 1, 3 * fast, dt); gm.opacity = 0.55 * S.ghost * (0.8 + 0.2 * Math.sin(clock * 2)); ghost.visible = S.ghost > 0.02;
    const since = S.t0 < 0 ? -1 : clock - S.t0;
    chassis.visible = S.built; if (S.built) { const c = reduced ? 1 : outQ(clamp(since / 0.9)); chassis.scale.setScalar(0.9 + 0.1 * c); }
    // giro do conjunto
    if (!S.drag) { S.yaw += S.yawV * dt; S.yawV *= Math.exp(-3 * dt); if (!S.sel) S.yaw = damp(S.yaw, 0, 0.6, dt); }
    rig.rotation.y = S.yaw + (S.sel ? 0 : S.lean[0] * 0.5); podium.rotation.y += reduced ? 0 : dt * 0.03;
    if (!S.sel) { S.lean[0] = damp(S.lean[0], reduced ? 0 : S.leanT[0], 3, dt); S.lean[1] = damp(S.lean[1], reduced ? 0 : S.leanT[1], 3, dt); }
    // câmera
    const usable = S.narrow ? 0.98 : S.mode === 'intro' ? 0.52 : 0.5, span = S.narrow ? 7.3 : 6.9, tan = Math.tan(THREE.MathUtils.degToRad(14));
    const dw = span / (2 * tan * camera.aspect * usable), dh = (S.narrow ? 4.5 : 5.5) / (2 * tan); S.dist = first ? Math.max(dw, dh) : damp(S.dist, Math.max(dw, dh) + S.explode * 1.6, 3 * fast, dt);
    const ty = S.narrow ? 1.75 : 2.02; base.look.set(0, ty, 0); base.pos.set(S.lean[0] * 0.9, ty + 0.95 + S.lean[1] * 0.5, S.dist);
    const sh = S.narrow ? 0 : S.mode === 'intro' ? 0.42 : S.mode === 'form' ? -0.48 : 0; S.shift = first ? sh : damp(S.shift, sh, 3 * fast, dt);
    if (S.held) { const p = S.held; v1.copy(p.home).applyMatrix4(rig.matrixWorld); v2.copy(v1).add(v3.set(0, 0.25, 4.2)); base.pos.lerp(v2, e * 0.8); base.look.lerp(v1, e * 0.8); }
    camera.position.copy(base.pos); camera.lookAt(base.look); camera.updateProjectionMatrix(); camera.projectionMatrix.elements[8] = -S.shift; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld(); rig.updateMatrixWorld();
    // peças
    rig.getWorldQuaternion(rq).invert();
    for (const p of Object.values(parts)) {
      p.a = !S.built || p.t < 0 ? 0 : reduced ? 1 : outQ(clamp((clock - p.t) / 0.95));
      p.g.visible = S.built && p.a > 0.001; const out = S.explode + (1 - p.a) * 1.7; p.g.position.copy(p.home).addScaledVector(p.ex, out); p.g.quaternion.copy(p.homeQ); let s = 0.55 + 0.45 * p.a;
      p.x = damp(p.x, S.hover === p.id && !S.sel ? 1 : 0, 10, dt); p.g.position.z += p.x * 0.12;
      if (S.held === p) {
        const D = 5, vh = 2 * D * tan, vw = vh * camera.aspect, fit = Math.min((vh * (S.narrow ? 0.8 : 0.6)) / (2 * p.R), (vw * (S.narrow ? 0.8 : 0.4)) / (2 * p.R));
        v1.set(S.narrow ? 0 : -vw * 0.24, S.narrow ? 0 : vh * 0.02, -D).applyMatrix4(camera.matrixWorld); rig.worldToLocal(v1); v1.y -= 0; p.g.position.lerp(v1, e); p.g.position.y += Math.sin(Math.PI * e) * 0.15;
        if (!S.drag) { S.spin += S.spinV * dt; S.spinV *= Math.exp(-2.4 * dt); if (!reduced) S.spin += Math.sin(clock * 0.6) * 0.0016; }
        eu.set(p.view[0] + S.tilt, p.view[1] + S.spin, 0); q1.copy(rq).multiply(camera.quaternion).multiply(q2.setFromEuler(eu)); p.g.quaternion.slerp(q1, e); s = THREE.MathUtils.lerp(s, fit / rig.scale.x, e);
      }
      p.g.scale.setScalar(s);
    }
    if (!reduced) { for (const f of fans) f.rotation.z += dt * 5; for (const r of rings) r.rotation.z += dt * (r.userData.sp || 0); }
    // personagens: respiram, piscam e olham para o cursor
    let i = 0; for (const [id, c] of Object.entries(chars)) { const ph = clock * 1.9 + i++ * 2.1, br = reduced ? 0 : Math.sin(ph); c.hop = Math.max(0, c.hop - dt * 1.6); const hp = Math.abs(Math.sin(c.hop * Math.PI * 2)) * c.hop * 0.4; c.b.scale.set(1 - br * 0.008, 1 + br * 0.014, 1 - br * 0.008); c.b.position.y = hp; c.b.rotation.z = reduced ? 0 : Math.sin(ph * 0.5) * 0.02; c.g.rotation.y = c.ry + S.lean[0] * 0.35; const bl = (clock + i * 1.7) % 4.3; c.eyes.e.scale.y = bl < 0.13 && !reduced ? 0.1 : 1; for (let j = 0; j < c.eyes.pup.length; j++) { c.eyes.pup[j].position.x = (j ? 1 : -1) * c.eyes.r * 1.25 + S.lean[0] * 0.025; c.eyes.pup[j].position.y = S.lean[1] * 0.03; } }
    // desenho
    renderer.setClearColor(BG, 1); renderer.clear(); camera.layers.set(0); renderer.render(scene, camera);
    if (S.held) { veil.material.uniforms.o.value = 0.965 * e; renderer.render(veilScene, flat); renderer.clearDepth(); const fg = scene.fog, sm = renderer.shadowMap.autoUpdate; scene.fog = null; renderer.shadowMap.autoUpdate = false; camera.layers.set(1); renderer.render(scene, camera); scene.fog = fg; renderer.shadowMap.autoUpdate = sm; }
    first = false; hooks.onFrame?.(S);
  }
  const setLayer = (p, l) => p.g.traverse(o => o.layers.set(l));
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } });
  raf = requestAnimationFrame(frame);

  // ---------- ponteiro ----------
  const pickChar = () => { if (S.sel) return null; ray.setFromCamera(ndc, camera); ray.layers.set(0); for (const [id, c] of Object.entries(chars)) if (ray.intersectObject(c.g, true).length) return id; return null; };
  const pick = () => { if (!S.built || S.sel) return null; ray.setFromCamera(ndc, camera); ray.layers.set(0); const h = ray.intersectObjects(hitables, false).find(x => { let o = x.object; while (o) { if (!o.visible) return false; o = o.parent; } return true; }); return h?.object.userData.part || null; };
  const setNdc = ev => { const r = canvas.getBoundingClientRect(); ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); };
  let down = null;
  addEventListener('pointermove', ev => {
    setNdc(ev); if (ev.pointerType !== 'touch' && !down) S.leanT = [clamp(ndc.x, -1, 1) * 0.32, clamp(ndc.y, -1, 1) * 0.6];
    if (down) { const dx = ev.clientX - down.px, dy = ev.clientY - down.py; down.px = ev.clientX; down.py = ev.clientY; down.m += Math.abs(dx) + Math.abs(dy); if (down.m > 6) { S.drag = true; if (S.sel) { S.spin += dx * 0.0085; S.spinV = dx * 0.35; S.tilt = clamp(S.tilt + dy * 0.0065, -0.8, 0.8); } else { S.yaw = clamp(S.yaw + dx * 0.005, -1.1, 1.1); S.yawV = dx * 0.12; } } return; }
    const h = ev.target === canvas && ev.pointerType !== 'touch' && S.mode === 'lab' ? pick() : null; const hc = ev.target === canvas && ev.pointerType !== 'touch' && !h && pickChar(); if (h !== S.hover) { S.hover = h; hooks.onHover?.(h); } canvas.style.cursor = S.sel ? 'grab' : h ? 'zoom-in' : hc ? 'pointer' : S.built ? 'grab' : 'default';
  });
  canvas.addEventListener('pointerdown', ev => { setNdc(ev); down = { px: ev.clientX, py: ev.clientY, m: 0, t: performance.now() }; canvas.setPointerCapture(ev.pointerId); });
  const up = ev => { if (!down) return; const click = down.m < 7 && performance.now() - down.t < 700; down = null; S.drag = false; if (click && ev.type === 'pointerup') { setNdc(ev); const c = pickChar(); if (c) { chars[c].hop = 1; hooks.onChar?.(c); return; } const h = S.mode === 'lab' ? pick() : null; if (h) hooks.onPick?.(h); } };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  const ANCHOR = { board: [0.4, -0.12, 0.05], cpu: [-0.14, 0.14, 0.02], cooler: [-0.1, 0.24, 0.1], gpu: [0.7, 0.28, 0.08], ram: [0.05, 0.22, 0.18], psu: [-0.3, 0.1, 0.36], monitor: [-0.6, 0.4, 0.03], ssd: [0.2, 0.1, 0.02] };
  const cap = s => String(s || '');
  return {
    faces, parts: Object.keys(parts), state: S,
    build(pc, top, animate, only) {
      parts.cpu.label.userData.set([pc.cpu.unknown ? 'CPU' : pc.cpu.brand, cap(pc.cpu.name).replace(/^(Ryzen \d|Core i\d-|Core Ultra \d|Xeon) ?/, '')]); parts.gpu.label.userData.set(cap(pc.gpu.name).replace(/ \(.*/, '').toUpperCase());
      const socket = (pc.cpu.socket || 'ATX').replace(/ \(.*/, ''); parts.board.label.userData.set(socket); parts.psu.label.userData.set(pc.psu.w ? `${pc.psu.w} W` : 'FONTE');
      const n = pc.ram.gb <= 8 ? 1 : pc.ram.gb <= 32 ? 2 : 4; parts.ram.sticks.forEach((s, i) => { s.visible = i < n; s.userData.label.userData.set(`${pc.ram.gb / n} GB ${pc.ram.type}`); });
      const cv = parts.cooler.variants, cf = pc.cooler.form; cv.box.visible = cf === 'box'; cv.aio.visible = cf === 'aio'; cv.air.visible = cf === 'air' || cf === 'dual'; cv.air.scale.setScalar(cf === 'dual' ? 1.12 : 0.92);
      const sv = parts.ssd.variants; for (const j in sv) sv[j].visible = j === pc.ssd.kind; const sl = parts.ssd.label; sl.userData.set(pc.ssd.gb >= 1000 ? `${pc.ssd.gb / 1000} TB` : `${pc.ssd.gb} GB`); sl.position.z = pc.ssd.kind === 'hdd' ? 0.076 : 0.0265; sl.visible = true; sl.position.y = pc.ssd.kind === 'hdd' ? -0.13 : 0;
      const small = !pc.gpu.igpu && (pc.gpu.score ?? 30) < 13; parts.gpu.fans.forEach((f, i) => { f.visible = !(small && i === 1); });
      parts.monitor.label.userData.set(top); parts.gpu.body.visible = true;
      if (!S.built) { S.built = true; S.t0 = clock; }
      if (animate) Object.values(parts).forEach(p => { p.t = -1; });
      let k = 0; for (const p of Object.values(parts)) if (!only || only.includes(p.id)) { if (p.t < 0) p.t = clock + 0.15 + k++ * 0.17; } else p.t = -1;
    },
    reset() { S.built = false; S.t0 = -1; S.exT = 0; Object.values(parts).forEach(p => { p.t = -1; }); },
    mode(m) { S.mode = m; }, explode(v) { S.exT = v ? 1 : 0; },
    focus(id) { if (S.held && S.held.id !== id) { setLayer(S.held, 0); S.held = null; S.e = 0; } S.sel = id; S.spin = 0; S.tilt = 0; S.spinV = 0; S.hover = null; if (id) { S.held = parts[id]; setLayer(S.held, 1); canvas.style.cursor = 'grab'; } },
    react(id) { if (!reduced) chars[id].hop = 1; },
    /** posição da peça na tela, em pixels da janela */
    at(id) { const p = parts[id]; v1.set(...(ANCHOR[id] || [0, 0, 0])).applyMatrix4(p.g.matrixWorld); v1.project(camera); const r = canvas.getBoundingClientRect(); return [r.left + ((v1.x + 1) / 2) * r.width, r.top + ((1 - v1.y) / 2) * r.height]; },
    charAt(id) { const c = chars[id].g; v1.setFromMatrixPosition(c.matrixWorld); v1.y += 1.12 * c.scale.x; v1.project(camera); const r = canvas.getBoundingClientRect(); return [r.left + ((v1.x + 1) / 2) * r.width, r.top + ((1 - v1.y) / 2) * r.height]; },
    /** foto do laboratório para o cartão de compartilhar */
    photo(w, h) {
      const cam = new THREE.PerspectiveCamera(28, w / h, 0.1, 80); cam.position.set(0, 2.7, 8.3 / (2 * 0.2493 * (w / h))); cam.lookAt(0, 1.55, 0);
      renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.setClearColor(BG, 1); renderer.clear(); renderer.render(scene, cam);
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(canvas, 0, 0); resize(); return c;
    },
  };
}
