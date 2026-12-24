import * as THREE from "three";
const $ = (id) => document.getElementById(id);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

/* ---------- Kontrol Kamera Touchpad ---------- */
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.dampingFactor = 0.08;
orbit.enableRotate = true;
orbit.enablePan = true;
orbit.enableZoom = true;
orbit.rotateSpeed = 1.0;
orbit.panSpeed = 1.0;
orbit.zoomSpeed = 0.5;
orbit.minPolarAngle = 0.01;
orbit.maxPolarAngle = Math.PI - 0.01;
orbit.minDistance = 0.5;
orbit.maxDistance = 30;
orbit.mouseButtons = {
  LEFT: THREE.MOUSE.ROTATE,
  MIDDLE: THREE.MOUSE.DOLLY,
  RIGHT: THREE.MOUSE.PAN,
};
orbit.touches = {
  ONE: THREE.TOUCH.ROTATE,
  TWO: THREE.TOUCH.DOLLY_PAN,
};

addEventListener("keydown", (e) => {
  if (e.key === "Shift") {
    orbit.mouseButtons.LEFT = THREE.MOUSE.PAN;
  }
});
addEventListener("keyup", (e) => {
  if (e.key === "Shift") {
    orbit.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
  }
});
addEventListener("blur", () => {
  orbit.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
});
orbit.target.set(-0.5, 0.9, -1);

camera.position.set(2.5, 2.7, 4.5);
camera.lookAt(-0.5, 0.9, -1);
scene.background = new THREE.Color(0xaed4f2);
addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

renderer.setAnimationLoop(() => {
  renderer.render(scene, camera);
});
