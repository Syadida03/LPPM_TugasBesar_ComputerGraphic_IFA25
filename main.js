import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

const $ = id => document.getElementById(id);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

/* ---------- Kontrol Kamera 360° Bebas (Touchpad Laptop) ---------- */
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.dampingFactor = 0.08;
orbit.enableRotate = true;
orbit.enablePan = true;
orbit.enableZoom = true;
orbit.rotateSpeed = 1.0;
orbit.panSpeed = 1.0;
orbit.zoomSpeed = 1.1;
orbit.minPolarAngle = 0.01;
orbit.maxPolarAngle = Math.PI - 0.01;
orbit.minDistance = 0.5;
orbit.maxDistance = 30;
orbit.mouseButtons = {
  LEFT: THREE.MOUSE.ROTATE,
  MIDDLE: THREE.MOUSE.DOLLY,
  RIGHT: THREE.MOUSE.PAN
};
orbit.touches = {
  ONE: THREE.TOUCH.ROTATE,
  TWO: THREE.TOUCH.DOLLY_PAN
};

addEventListener('keydown', e => {
  if (e.key === 'Shift') {
    orbit.mouseButtons.LEFT = THREE.MOUSE.PAN;
  }
});
addEventListener('keyup', e => {
  if (e.key === 'Shift') {
    orbit.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
  }
});
addEventListener('blur', () => {
  orbit.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
});

/* ---------- Gizmo Transformasi ---------- */
const gizmo = new TransformControls(camera, renderer.domElement);
gizmo.addEventListener('dragging-changed', e => {
  orbit.enabled = !e.value;
});
scene.add(gizmo);

/* ---------- Helper Material & Geometri ---------- */
const mat = (color, opt = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...opt });
const WOOD = mat(0xc08a52), DARK = mat(0x1d1d22), BLUE = mat(0x1c338c, { roughness: 0.4 });
const CHROME = mat(0xc9ced4, { metalness: 0.7, roughness: 0.25 });
const WHITE = mat(0xf2f2ee), GRAY = mat(0x6d7178), CARD = mat(0xa97c50);
const GLASS = mat(0xd9ccb0, { roughness: 0.1 });
const DOOR_WOOD = mat(0x9e6838, { roughness: 0.55 });
const FRAME_WOOD = mat(0x6e4422, { roughness: 0.65 });

function mesh(geo, m, x, y, z, parent) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  parent.add(o);
  return o;
}
const box = (w, h, d, m, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
const cyl = (r, h, m, x, y, z, p) => mesh(new THREE.CylinderGeometry(r, r, h, 24), m, x, y, z, p);

const objects = [];
function item(name, x, y, z, ry = 0) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, y, z);
  g.rotation.y = ry;
  g.userData.awal = { p: g.position.clone(), r: g.rotation.clone() };
  scene.add(g);
  objects.push(g);
  return g;
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const textTex = (lines, w, h, size) => canvasTex(w, h, g => {
  g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#222'; g.font = `${size}px sans-serif`;
  lines.forEach((s, i) => g.fillText(s, 20, size * 1.5 * (i + 1)));
});

/* ---------- Ruangan (dinding 1 sisi agar tembus pandang dari luar saat diputar 360°) ---------- */
const tiles = canvasTex(128, 128, g => {
  g.fillStyle = '#dcdcd6'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#8d8d88'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128);
});
tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
tiles.repeat.set(13, 17);

function plane(w, h, m, x, y, z, rx, ry) {
  const o = mesh(new THREE.PlaneGeometry(w, h), m, x, y, z, scene);
  o.rotation.set(rx, ry, 0);
  o.castShadow = false;
}
const wall = mat(0xe9e9e6, { side: THREE.FrontSide });
plane(8, 10, mat(0xffffff, { map: tiles, roughness: 0.3, side: THREE.FrontSide }), 0, 0, 0, -Math.PI / 2, 0);
plane(8, 3.2, wall, 0, 1.6, -5, 0, 0);
plane(8, 3.2, wall, 0, 1.6, 5, 0, Math.PI);
plane(10, 3.2, wall, -4, 1.6, 0, 0, Math.PI / 2);
plane(10, 3.2, wall, 4, 1.6, 0, 0, -Math.PI / 2);

/* ---------- Pintu Interaktif (Klik untuk Buka / Tutup) ---------- */
const pintu = item('Pintu ruangan', -3.3, 0, 4.94, Math.PI);
// Kusen kiri, kanan, atas
box(0.07, 2.15, 0.12, FRAME_WOOD, -0.48, 1.075, 0, pintu);
box(0.07, 2.15, 0.12, FRAME_WOOD, 0.48, 1.075, 0, pintu);
box(1.03, 0.07, 0.12, FRAME_WOOD, 0, 2.115, 0, pintu);

// Engsel di sisi kiri kusen (x = -0.445) agar daun pintu berayun realistis
const engselPintu = new THREE.Group();
engselPintu.position.set(-0.445, 0, 0.02);
pintu.add(engselPintu);

// Daun pintu (lebar 0.89, pusat di x = +0.445 dari engsel)
const daunPintu = box(0.89, 2.08, 0.045, DOOR_WOOD, 0.445, 1.04, 0, engselPintu);
daunPintu.userData.isPintu = true;
// Variasi panel kayu pada daun pintu
box(0.65, 0.75, 0.055, FRAME_WOOD, 0.445, 1.5, 0, engselPintu).userData.isPintu = true;
box(0.65, 0.75, 0.055, FRAME_WOOD, 0.445, 0.6, 0, engselPintu).userData.isPintu = true;
// Gagang/handle pintu depan & belakang
box(0.03, 0.16, 0.08, CHROME, 0.8, 1.0, 0, engselPintu).userData.isPintu = true;
box(0.11, 0.022, 0.022, CHROME, 0.76, 1.02, 0.05, engselPintu).userData.isPintu = true;
box(0.11, 0.022, 0.022, CHROME, 0.76, 1.02, -0.05, engselPintu).userData.isPintu = true;

let pintuTerbuka = false;
let targetSudutPintu = 0;

/* ---------- Benda & Furnitur ---------- */
function meja(name, x, z, ry) {
  const g = item(name, x, 0, z, ry);
  box(1.6, 0.06, 0.65, WOOD, 0, 0.75, 0, g);
  box(1.56, 0.012, 0.62, GLASS, 0, 0.787, 0, g);
  box(0.05, 0.72, 0.6, DARK, -0.75, 0.36, 0, g);
  box(0.05, 0.72, 0.6, DARK, 0.75, 0.36, 0, g);
  box(1.46, 0.4, 0.03, WOOD, 0, 0.5, -0.2, g);
  return g;
}

function kursi(name, x, z, ry) {
  const g = item(name, x, 0, z, ry);
  box(0.45, 0.07, 0.43, BLUE, 0, 0.47, 0, g);
  box(0.45, 0.4, 0.05, BLUE, 0, 0.76, 0.2, g);
  box(0.49, 0.03, 0.04, CHROME, 0, 0.975, 0.2, g);
  for (const sx of [-0.2, 0.2]) {
    cyl(0.017, 0.46, CHROME, sx, 0.23, -0.18, g);
    cyl(0.017, 0.97, CHROME, sx * 1.15, 0.485, 0.2, g);
  }
}

[-0.8, 0.8].forEach((x, i) => {
  meja('Meja depan ' + (i + 1), x, -2, 0);
  meja('Meja belakang ' + (i + 1), x, 1.6, Math.PI);
});
[-1.02, 0.62].forEach((z, i) => meja('Meja samping ' + (i + 1), -1.95, z, Math.PI / 2));
[-0.8, 0.8].forEach((x, i) => kursi('Kursi belakang ' + (i + 1), x, 2.2, 0));
[-1, 0.6].forEach((z, i) => kursi('Kursi samping ' + (i + 1), -2.6, z, -Math.PI / 2));
[-3, -2.2, -1.4, -0.6].forEach((x, i) => kursi('Kursi dinding ' + (i + 1), x, -4.7, Math.PI));
[-0.8, 0.8].forEach((x, i) => kursi('Kursi depan ' + (i + 1), x, -2.6, Math.PI));

const papan = item('Papan tulis', 2, 1.55, -4.95);
box(2, 1.15, 0.04, CHROME, 0, 0, 0, papan);
mesh(new THREE.PlaneGeometry(1.92, 1.07), mat(0xffffff, {
  map: textTex(['4,79 kN/m²', '483,79 kg/m²', '0,048379 kg/cm²'], 512, 288, 40)
}), 0, 0, 0.025, papan);

const jam = item('Jam dinding', -2.2, 2.35, -4.95);
cyl(0.24, 0.05, CHROME, 0, 0, 0, jam).rotation.x = Math.PI / 2;
mesh(new THREE.CircleGeometry(0.2, 32), WHITE, 0, 0, 0.03, jam);
box(0.015, 0.15, 0.01, DARK, 0, 0.07, 0.04, jam);
box(0.11, 0.015, 0.01, DARK, -0.05, 0, 0.04, jam);

const wifi = item('Kertas Wi-Fi', -0.7, 1.55, -4.98);
mesh(new THREE.PlaneGeometry(0.55, 0.35), mat(0xffffff, {
  map: textTex(['SSID: LPPM-5G', 'PASS: ********'], 320, 200, 32)
}), 0, 0, 0, wifi);

const layar = item('Layar proyektor', 3.93, 1.65, -1.5, -Math.PI / 2);
box(2, 2.2, 0.02, DARK, 0, 0, 0, layar);
box(1.86, 1.95, 0.02, WHITE, 0, 0.06, 0.012, layar);
cyl(0.05, 2.15, WHITE, 0, -1.14, 0.03, layar).rotation.z = Math.PI / 2;

function jendela(name, x, y, z, ry) {
  const g = item(name, x, y, z, ry);
  box(1.1, 1.5, 0.03, mat(0xbfe3ff, { emissive: 0x88bbee, emissiveIntensity: 0.6 }), 0, 0, 0, g);
  for (let i = 0; i < 14; i++) box(1.12, 0.055, 0.02, WHITE, 0, -0.7 + i * 0.108, 0.04, g);
}
jendela('Jendela samping', 3.96, 1.7, 1.2, -Math.PI / 2);
jendela('Jendela belakang', -1.2, 1.7, 4.96, Math.PI);

const lemari = item('Lemari', 0.4, 0, 4.7, Math.PI);
box(1.1, 1.8, 0.5, GRAY, 0, 0.9, 0, lemari);
box(0.5, 1.7, 0.03, mat(0x7b8088), -0.1, 0.9, 0.26, lemari);
box(0.03, 0.14, 0.03, DARK, 0.08, 0.95, 0.29, lemari);
box(0.8, 0.18, 0.35, CARD, 0, 1.89, 0, lemari);

const ac = item('AC', 0.4, 2.75, 4.85, Math.PI);
box(1.1, 0.32, 0.24, WHITE, 0, 0, 0, ac);
box(0.9, 0.03, 0.02, DARK, 0, -0.1, 0.13, ac);

const lipat = item('Kursi lipat', 2.2, 0, 4.65, Math.PI);
for (let i = 0; i < 4; i++) {
  box(0.42, 0.3, 0.05, DARK, 0, 0.82, i * 0.11 - 0.15, lipat);
  for (const sx of [-0.2, 0.2]) cyl(0.015, 0.9, CHROME, sx, 0.45, i * 0.11 - 0.15, lipat);
}

const kabel = item('Gulungan kabel', -2.3, 0, 4.35);
cyl(0.17, 0.5, DARK, 0, 0.27, 0, kabel);
[0.02, 0.28, 0.54].forEach(y => cyl(0.23, 0.04, CARD, 0, y, 0, kabel));

const stop = item('Stop kontak', 0, 0.82, -2);
box(0.16, 0.06, 0.1, WHITE, 0, 0, 0, stop);

/* ---------- Tekstur Foto Anggota ---------- */
const fotoMat = mat(0xffffff, { map: textTex(['Foto anggota', 'Pilih file di panel'], 512, 384, 42) });
new THREE.TextureLoader().load('assets/img/Foto_kelompok.jpeg', t => {
  t.colorSpace = THREE.SRGBColorSpace;
  scene.traverse(o => {
    if (o.userData.foto) {
      o.material.map = o.userData.base.map = t;
      o.material.needsUpdate = true;
    }
  });
});
const bingkai = item('Bingkai foto', -3.95, 1.7, 0, Math.PI / 2);
box(1.7, 1.3, 0.04, WOOD, 0, 0, 0, bingkai);
const foto = mesh(new THREE.PlaneGeometry(1.56, 1.16), fotoMat, 0, 0, 0.025, bingkai);
foto.userData.foto = true;

/* ---------- Cahaya & 4 Lampu Gantung Fisik ---------- */
const hemi = new THREE.HemisphereLight(0xffffff, 0x777066, 1);
const sun = new THREE.DirectionalLight(0xfff1d6, 1.4);
sun.position.set(5, 7, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
sun.shadow.bias = -0.001;

const NEON = mat(0xffffff, { emissive: 0xffe2ae, emissiveIntensity: 0 });
const lamps = [[-1.6, -2.2], [1.6, -2.2], [-1.6, 2.0], [1.6, 2.0]].map(([x, z], i) => {
  const g = item('Lampu ' + (i + 1), x, 2.95, z);
  box(1.0, 0.07, 0.28, GRAY, 0, 0.04, 0, g).castShadow = false;
  const neonMesh = box(0.92, 0.045, 0.2, NEON.clone(), 0, -0.015, 0, g);
  neonMesh.castShadow = false;
  neonMesh.userData.isNeon = true;
  cyl(0.01, 0.28, DARK, -0.35, 0.18, 0, g).castShadow = false;
  cyl(0.01, 0.28, DARK, 0.35, 0.18, 0, g).castShadow = false;
  const l = new THREE.PointLight(0xffe2ae, 0, 11);
  l.position.y = -0.15;
  g.add(l);
  return l;
});
scene.add(hemi, sun);

let malam = false;
function cahaya() {
  const k = +$('intensitas').value, c = new THREE.Color($('warna').value);
  hemi.color.copy(c);
  sun.color.copy(c);
  lamps.forEach(l => l.color.copy(c).multiply(new THREE.Color(0xffdfa8)));
  if (malam) sun.color.multiply(new THREE.Color(0x6f8cff));

  hemi.intensity = (malam ? 0.14 : 1.1) * k;
  sun.intensity = (malam ? 0.15 : 1.4) * k;
  lamps.forEach(l => l.intensity = (malam ? 6.5 : 0) * k);
  scene.background = new THREE.Color(malam ? 0x0b1026 : 0xaed4f2);

  scene.traverse(o => {
    if (!o.isMesh || !o.material.emissive) return;
    if (o.userData.isNeon) {
      o.material.emissive.copy(c).multiply(new THREE.Color(0xffe2ae));
      o.material.emissiveIntensity = malam ? 1.5 * k : 0.05;
    } else if (o.userData.base?.emissive.getHex() === 0x88bbee) {
      o.material.emissive.set(malam ? 0x101a3a : 0x88bbee);
    }
  });
}
$('intensitas').oninput = $('warna').oninput = cahaya;
$('mode').onclick = () => {
  malam = !malam;
  $('mode').textContent = malam ? 'Mode siang' : 'Mode malam';
  cahaya();
};

/* ---------- Shading ---------- */
scene.traverse(o => {
  if (o.isMesh && o.material.isMeshStandardMaterial) o.userData.base = o.material.clone();
});
$('shading').onchange = e => {
  const mode = e.target.value;
  const Type = { phong: THREE.MeshPhongMaterial, lambert: THREE.MeshLambertMaterial }[mode];
  scene.traverse(o => {
    const b = o.userData.base;
    if (!b) return;
    if (Type) {
      o.material = new Type({ color: b.color, map: b.map, emissive: b.emissive, emissiveIntensity: b.emissiveIntensity });
    } else {
      o.material = b.clone();
      o.material.flatShading = mode === 'flat';
      o.material.wireframe = mode === 'wire';
    }
  });
  cahaya();
};

/* ---------- Pilih, Geser Langsung, Buka/Tutup Pintu & Transformasi ---------- */
let terpilih = null;
let seretBendaAktif = true;
const ray = new THREE.Raycaster();
const kanvas = renderer.domElement;
const bidang = new THREE.Plane();
const titik = new THREE.Vector3();
const selisih = new THREE.Vector3();
const diDinding = /Papan|Jam|Kertas|Layar|Jendela|AC|Bingkai|Pintu/;
let geser = null;
let awalKlik = null;

function arahkan(e) {
  ray.setFromCamera(
    new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2),
    camera
  );
}

function cariBenda(e) {
  arahkan(e);
  let kena = ray.intersectObjects(objects, true)[0];
  // Kalau meleset tipis (sela kaki kursi/meja), pakai kotak pembungkus benda
  if (!kena) {
    const kotak = new THREE.Box3();
    let terdekat = Infinity;
    objects.forEach(o => {
      const p = ray.ray.intersectBox(kotak.setFromObject(o), new THREE.Vector3());
      const jarak = p ? p.distanceTo(ray.ray.origin) : Infinity;
      if (jarak < terdekat) {
        terdekat = jarak;
        kena = { object: o, point: p };
      }
    });
  }
  if (!kena) return null;
  let o = kena.object;
  while (o && !objects.includes(o)) o = o.parent;
  return o ? { benda: o, meshAsli: kena.object, titik: kena.point } : null;
}

// Panah gizmo disembunyikan saat mode seret, supaya tidak menghalangi klik
function aturGizmo() {
  const pakai = !(seretBendaAktif && gizmo.mode === 'translate');
  gizmo.visible = gizmo.enabled = pakai;
  if (!pakai) gizmo.axis = null;
}

function pilihBenda(o) {
  terpilih = o || null;
  terpilih ? gizmo.attach(terpilih) : gizmo.detach();
  $('nama').textContent = terpilih?.name ?? 'klik salah satu';
  aturGizmo();
}

$('toggleDrag').onclick = () => {
  seretBendaAktif = !seretBendaAktif;
  $('toggleDrag').textContent = seretBendaAktif ? 'Seret benda: ON' : 'Seret benda: OFF';
  $('toggleDrag').classList.toggle('aktif', seretBendaAktif);
  if (!seretBendaAktif) {
    geser = null;
    orbit.enabled = true;
  }
  aturGizmo();
};

const setMode = m => {
  gizmo.setMode(m);
  gizmo.showX = gizmo.showY = gizmo.showZ = true;
  aturGizmo();
  document.querySelectorAll('[data-mode]').forEach(btn => {
    btn.classList.toggle('aktif', btn.dataset.mode === m);
  });
};
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => setMode(b.dataset.mode));

addEventListener('keydown', e => {
  const key = e.key.toLowerCase();
  const m = { g: 'translate', r: 'rotate', s: 'scale' }[key];
  if (m) setMode(m);
  if (e.key === 'Escape') pilihBenda(null);

  // Ada benda terpilih: tombol panah menggeser benda sedikit-sedikit
  const arah = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
  if (arah && terpilih && terpilih !== pintu && !diDinding.test(terpilih.name)) {
    e.preventDefault();
    terpilih.position.x = THREE.MathUtils.clamp(terpilih.position.x + arah[0] * 0.1, -3.95, 3.95);
    terpilih.position.z = THREE.MathUtils.clamp(terpilih.position.z + arah[1] * 0.1, -4.95, 4.95);
    return;
  }

  const step = 0.35;
  if (key === 'w' || e.key === 'ArrowUp') { camera.position.z -= step; orbit.target.z -= step; }
  if ((key === 's' && !e.ctrlKey && terpilih === null) || e.key === 'ArrowDown') { camera.position.z += step; orbit.target.z += step; }
  if (key === 'a' || e.key === 'ArrowLeft') { camera.position.x -= step; orbit.target.x -= step; }
  if (key === 'd' || e.key === 'ArrowRight') { camera.position.x += step; orbit.target.x += step; }
});

kanvas.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !e.isPrimary || gizmo.axis || e.shiftKey) return;
  awalKlik = { x: e.clientX, y: e.clientY };

  const hasil = cariBenda(e);
  if (!hasil) {
    orbit.enabled = true;
    return;
  }

  const { benda, titik: p } = hasil;
  pilihBenda(benda);

  // Pintu tidak ikut tergeser saat diklik agar mudah dibuka/tutup dengan klik
  if (seretBendaAktif && gizmo.mode === 'translate' && benda !== pintu) {
    const normal = diDinding.test(benda.name)
      ? benda.getWorldDirection(new THREE.Vector3())
      : new THREE.Vector3(0, 1, 0);
    bidang.setFromNormalAndCoplanarPoint(normal, p);
    selisih.copy(benda.position).sub(p);
    geser = benda;
    orbit.enabled = false;
    kanvas.style.cursor = 'grabbing';
    kanvas.setPointerCapture(e.pointerId);
  }
}, true);

kanvas.addEventListener('pointermove', e => {
  if (geser && !gizmo.dragging) {
    arahkan(e);
    if (ray.ray.intersectPlane(bidang, titik)) {
      geser.position.copy(titik.add(selisih));
      geser.position.x = THREE.MathUtils.clamp(geser.position.x, -3.95, 3.95);
      geser.position.y = THREE.MathUtils.clamp(geser.position.y, 0, 3.1);
      geser.position.z = THREE.MathUtils.clamp(geser.position.z, -4.95, 4.95);
    }
    return;
  }
  if (!gizmo.dragging) {
    const hover = cariBenda(e);
    if (hover?.benda === pintu) {
      kanvas.style.cursor = 'pointer';
    } else {
      kanvas.style.cursor = (seretBendaAktif && !e.shiftKey && hover) ? 'grab' : 'default';
    }
  }
});

const lepas = e => {
  if (geser) {
    orbit.enabled = true;
    geser = null;
  }
  // Deteksi klik singkat pada pintu untuk buka/tutup otomatis
  if (awalKlik && e && Math.hypot(e.clientX - awalKlik.x, e.clientY - awalKlik.y) < 5) {
    const hasil = cariBenda(e);
    if (hasil?.benda === pintu) {
      pintuTerbuka = !pintuTerbuka;
      targetSudutPintu = pintuTerbuka ? -Math.PI / 2 : 0;
      $('nama').textContent = `Pintu ruangan (${pintuTerbuka ? 'terbuka' : 'tertutup'})`;
    }
  }
  awalKlik = null;
  kanvas.style.cursor = 'default';
};
kanvas.addEventListener('pointerup', lepas);
kanvas.addEventListener('pointercancel', lepas);

$('reset').onclick = () => {
  if (!terpilih) return;
  const a = terpilih.userData.awal;
  terpilih.position.copy(a.p);
  terpilih.rotation.copy(a.r);
  terpilih.scale.set(1, 1, 1);
  if (terpilih === pintu) {
    pintuTerbuka = false;
    targetSudutPintu = 0;
  }
};

$('resetSemua').onclick = () => {
  objects.forEach(o => {
    const a = o.userData.awal;
    o.position.copy(a.p);
    o.rotation.copy(a.r);
    o.scale.set(1, 1, 1);
  });
  pintuTerbuka = false;
  targetSudutPintu = 0;
  pilihBenda(null);
};

/* ---------- Kamera & Panel ---------- */
function view(x, y, z, tx, ty, tz) {
  camera.position.set(x, y, z);
  orbit.target.set(tx, ty, tz);
  orbit.update();
}
$('depan').onclick = () => view(0, 1.6, 9.5, 0, 1.4, 0);
$('atas').onclick = () => view(0, 13, 0.01, 0, 0, 0);
$('bebas').onclick = () => view(2.5, 2.7, 4.5, -0.5, 0.9, -1);

$('tutup').onclick = () => { $('panel').hidden = true; $('buka').hidden = false; };
$('buka').onclick = () => { $('panel').hidden = false; $('buka').hidden = true; };

$('bebas').onclick();
cahaya();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

renderer.setAnimationLoop(() => {
  // Animasi buka-tutup pintu dengan rotasi halus
  engselPintu.rotation.y = THREE.MathUtils.lerp(engselPintu.rotation.y, targetSudutPintu, 0.12);
  orbit.update();
  renderer.render(scene, camera);
});
