import * as THREE from 'three';
import { OrbitControls } from 'https://unpkg.com/three@0.160.0/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import { getSceneState } from './scene.js';

let currentState = getSceneState();

export function show3DModel(modelUrl = null) {
  const existing = document.getElementById('three-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'three-modal';
  modal.innerHTML = `
    <div class="modal-content">
      <div class="modal-handle"></div>
      <div class="modal-header">
        <h3><i class="fas fa-cube"></i> 3D Model</h3>
        <button class="modal-close" id="modal-close-btn"><i class="fas fa-times"></i></button>
      </div>
      <div class="three-container" id="three-container-modal"></div>
    </div>
  `;
  document.body.appendChild(modal);

  document.getElementById('modal-close-btn').onclick = () => modal.remove();
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });

  const container = document.getElementById('three-container-modal');
  const width = container.clientWidth;
  const height = container.clientHeight;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0e1a);

  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
  camera.position.set(3, 2, 5);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.5;
  controls.target.set(0, 0.5, 0);

  const ambient = new THREE.AmbientLight(0x404060);
  scene.add(ambient);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
  dirLight.position.set(1, 2, 1);
  scene.add(dirLight);

  const backLight = new THREE.DirectionalLight(0x6366f1, 0.6);
  backLight.position.set(-1, 0.5, -1);
  scene.add(backLight);

  const grid = new THREE.GridHelper(4, 20, 0x6366f1, 0x2c2c4e);
  grid.position.y = -0.5;
  scene.add(grid);

  // If a model URL is provided, load it
  if (modelUrl && modelUrl.startsWith('http')) {
    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf) => {
        const model = gltf.scene;
        model.position.set(0, 0.5, 0);
        scene.add(model);
        controls.target.set(0, 0.5, 0);
      },
      undefined,
      (error) => {
        console.error('GLTF load error:', error);
        addDefaultShape(scene);
      }
    );
  } else {
    addDefaultShape(scene);
  }

  function addDefaultShape(scene) {
    const state = currentState;
    let geometry;
    switch (state.objectType) {
      case 'sphere': geometry = new THREE.SphereGeometry(0.8, 32, 32); break;
      case 'cylinder': geometry = new THREE.CylinderGeometry(0.5, 0.5, 1.2, 32); break;
      case 'pendulum': geometry = new THREE.SphereGeometry(0.5, 32, 32); break;
      default: geometry = new THREE.BoxGeometry(1.2, 1.2, 1.2);
    }
    const material = new THREE.MeshStandardMaterial({
      color: state.color,
      roughness: 0.2,
      metalness: 0.8,
      transparent: true,
      opacity: 0.9,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(0, 0.5, 0);
    scene.add(mesh);

    const wireMat = new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      wireframe: true,
      transparent: true,
      opacity: 0.2,
    });
    const wireMesh = new THREE.Mesh(geometry.clone(), wireMat);
    wireMesh.position.set(0, 0.5, 0);
    wireMesh.scale.set(1.01, 1.01, 1.01);
    scene.add(wireMesh);

    if (state.objectType === 'pendulum') {
      const rodGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.8);
      const rodMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.2 });
      const rod = new THREE.Mesh(rodGeo, rodMat);
      rod.position.set(0, 0.6, 0);
      scene.add(rod);
    }
  }

  const resize = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);

  function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }
  animate();
}