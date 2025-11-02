import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// Estado da aplicação
const state = {
  scene: null,
  camera: null,
  renderer: null,
  controls: null,
  model: null,
  placedModels: [],
  selectedModel: null,
  isPlacementMode: false,
  raycaster: new THREE.Raycaster(),
  mouse: new THREE.Vector2(),
  groundPlane: null,
  lastTapTime: 0,
  lastTapPosition: { x: 0, y: 0 },
  touchStartDistance: 0,
  isDragging: false,
};

// Elementos da UI
const toggleModeButton = document.getElementById('toggleModeButton');
const snapshotButton = document.getElementById('snapshotButton');
const statusElement = document.getElementById('status');
const instructionText = document.getElementById('instructionText');
const infoPanel = document.getElementById('infoPanel');
const modelCountElement = document.getElementById('modelCount');
const clearButton = document.getElementById('clearButton');

// Inicializar aplicação
async function init() {
  // Configurar canvas e Three.js
  const canvas = document.getElementById('canvas');
  state.renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    canvas: canvas,
    preserveDrawingBuffer: true,
  });
  state.renderer.setPixelRatio(window.devicePixelRatio);
  state.renderer.setSize(window.innerWidth, window.innerHeight);
  state.renderer.shadowMap.enabled = true;
  state.renderer.shadowMap.type = THREE.PCFShadowMap;
  state.renderer.setClearColor(0x2a2a2a);

  // Configurar cena
  state.scene = new THREE.Scene();
  state.scene.background = new THREE.Color(0x2a2a2a);

  // Configurar câmara
  state.camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  state.camera.position.set(0, 2, 5);
  state.camera.lookAt(0, 0, 0);

  // Configurar controles de órbita
  state.controls = new OrbitControls(state.camera, state.renderer.domElement);
  state.controls.enableDamping = true;
  state.controls.dampingFactor = 0.05;
  state.controls.autoRotate = false;
  state.controls.autoRotateSpeed = 2;
  state.controls.minDistance = 3;
  state.controls.maxDistance = 15;

  // Adicionar iluminação
  const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
  state.scene.add(ambientLight);

  const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
  directionalLight.position.set(5, 10, 7);
  directionalLight.castShadow = true;
  directionalLight.shadow.mapSize.width = 2048;
  directionalLight.shadow.mapSize.height = 2048;
  directionalLight.shadow.camera.far = 50;
  directionalLight.shadow.camera.left = -10;
  directionalLight.shadow.camera.right = 10;
  directionalLight.shadow.camera.top = 10;
  directionalLight.shadow.camera.bottom = -10;
  state.scene.add(directionalLight);

  // Criar plano de chão
  createGround();

  // Carregar modelo 3D
  await loadModel();

  // Event listeners
  toggleModeButton.addEventListener('click', togglePlacementMode);
  snapshotButton.addEventListener('click', takeSnapshot);
  clearButton.addEventListener('click', clearAllModels);
  window.addEventListener('resize', onWindowResize);
  document.addEventListener('mousemove', onMouseMove, false);
  document.addEventListener('mousedown', onMouseDown, false);
  document.addEventListener('mouseup', onMouseUp, false);
  document.addEventListener('click', onCanvasClick, false);
  document.addEventListener('touchstart', handleTouchStart, false);
  document.addEventListener('touchmove', handleTouchMove, false);
  document.addEventListener('touchend', handleTouchEnd, false);

  // Iniciar loop de renderização
  animate();

  showStatus('Pronto para usar', true);
  updateModelCount();
}

// Criar plano de chão
function createGround() {
  const geometry = new THREE.PlaneGeometry(20, 20);
  const material = new THREE.ShadowMaterial({ opacity: 0.3 });
  state.groundPlane = new THREE.Mesh(geometry, material);
  state.groundPlane.rotation.x = -Math.PI / 2;
  state.groundPlane.receiveShadow = true;
  state.groundPlane.userData.isGround = true;
  state.scene.add(state.groundPlane);

  // Adicionar grid visual
  const gridHelper = new THREE.GridHelper(20, 20, 0x444444, 0x222222);
  gridHelper.position.y = 0.01;
  state.scene.add(gridHelper);
}

// Carregar modelo 3D
async function loadModel() {
  const loader = new GLTFLoader();
  try {
    const gltf = await loader.loadAsync('/models/sofa.glb');
    state.model = gltf.scene;

    // Configurar sombras
    state.model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    // Escalar modelo
    const box = new THREE.Box3().setFromObject(state.model);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = 1.5 / maxDim;
    state.model.scale.multiplyScalar(scale);

    console.log('Modelo carregado com sucesso');
  } catch (error) {
    console.error('Erro ao carregar modelo:', error);
    showStatus('Erro ao carregar modelo 3D', false);
  }
}

// Alternar modo de posicionamento
function togglePlacementMode() {
  state.isPlacementMode = !state.isPlacementMode;
  
  if (state.isPlacementMode) {
    toggleModeButton.textContent = 'Modo: Posicionamento (Clique para colocar)';
    toggleModeButton.classList.add('active');
    instructionText.textContent = 'Clique na tela para posicionar o sofá';
    state.controls.autoRotate = false;
  } else {
    toggleModeButton.textContent = 'Modo: Visualização (Arraste para rodar)';
    toggleModeButton.classList.remove('active');
    instructionText.textContent = 'Arraste para rodar a câmara, scroll para zoom';
    state.controls.autoRotate = true;
  }
  
  showStatus(state.isPlacementMode ? 'Modo Posicionamento' : 'Modo Visualização', true);
}

// Lidar com clique no canvas
function onCanvasClick(event) {
  if (!state.isPlacementMode || !state.model) return;

  // Calcular posição do mouse em coordenadas normalizadas
  const rect = state.renderer.domElement.getBoundingClientRect();
  state.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  state.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  // Fazer raycast
  state.raycaster.setFromCamera(state.mouse, state.camera);
  const intersects = state.raycaster.intersectObjects(state.scene.children);

  // Procurar intersecção com o plano de chão
  for (let i = 0; i < intersects.length; i++) {
    if (intersects[i].object.userData.isGround) {
      placeModel(intersects[i].point);
      return;
    }
  }
}

// Posicionar modelo
function placeModel(position) {
  if (!state.model) return;

  try {
    const newModel = state.model.clone();
    newModel.position.copy(position);
    newModel.position.y = 0;

    // Configurar sombras
    newModel.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    state.scene.add(newModel);
    state.placedModels.push(newModel);
    state.selectedModel = newModel;

    showStatus(`Sofá ${state.placedModels.length} posicionado`, true);
    updateModelCount();
    console.log(`Modelo posicionado em (${position.x.toFixed(2)}, ${position.z.toFixed(2)})`);
  } catch (error) {
    console.error('Erro ao posicionar modelo:', error);
    showStatus('Erro ao posicionar modelo', false);
  }
}

// Lidar com movimento do mouse
function onMouseMove(event) {
  if (state.isPlacementMode) {
    const rect = state.renderer.domElement.getBoundingClientRect();
    state.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    state.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }
}

function onMouseDown(event) {
  if (!state.isPlacementMode) {
    state.isDragging = true;
  }
}

function onMouseUp(event) {
  state.isDragging = false;
}

// Lidar com toque
function handleTouchStart(event) {
  const now = Date.now();
  const touch = event.touches[0];

  // Verificar duplo toque
  if (now - state.lastTapTime < 300) {
    if (
      Math.abs(touch.clientX - state.lastTapPosition.x) < 50 &&
      Math.abs(touch.clientY - state.lastTapPosition.y) < 50
    ) {
      handleDoubleTap();
    }
  }

  state.lastTapTime = now;
  state.lastTapPosition = { x: touch.clientX, y: touch.clientY };

  // Detectar pinch para zoom
  if (event.touches.length === 2) {
    const dx = event.touches[0].clientX - event.touches[1].clientX;
    const dy = event.touches[0].clientY - event.touches[1].clientY;
    state.touchStartDistance = Math.sqrt(dx * dx + dy * dy);
  }
}

function handleTouchMove(event) {
  if (event.touches.length === 2) {
    const dx = event.touches[0].clientX - event.touches[1].clientX;
    const dy = event.touches[0].clientY - event.touches[1].clientY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const delta = distance - state.touchStartDistance;
    
    // Zoom com pinch
    state.camera.position.multiplyScalar(1 - delta * 0.001);
    state.touchStartDistance = distance;
  }
}

function handleTouchEnd(event) {
  // Lidar com toque para posicionamento
  if (state.isPlacementMode && event.changedTouches.length > 0) {
    const touch = event.changedTouches[0];
    const rect = state.renderer.domElement.getBoundingClientRect();
    state.mouse.x = ((touch.clientX - rect.left) / rect.width) * 2 - 1;
    state.mouse.y = -((touch.clientY - rect.top) / rect.height) * 2 + 1;

    state.raycaster.setFromCamera(state.mouse, state.camera);
    const intersects = state.raycaster.intersectObjects(state.scene.children);

    for (let i = 0; i < intersects.length; i++) {
      if (intersects[i].object.userData.isGround) {
        placeModel(intersects[i].point);
        return;
      }
    }
  }
}

// Duplo toque para rotação
function handleDoubleTap() {
  if (!state.placedModels.length) return;

  state.selectedModel = state.placedModels[state.placedModels.length - 1];

  let rotationAngle = 0;
  const rotationDuration = 2000;
  const startTime = Date.now();

  const rotationInterval = setInterval(() => {
    const elapsed = Date.now() - startTime;
    const progress = elapsed / rotationDuration;

    if (progress >= 1) {
      clearInterval(rotationInterval);
      return;
    }

    if (state.selectedModel) {
      rotationAngle = progress * Math.PI * 2;
      state.selectedModel.rotation.y = rotationAngle;
    }
  }, 16);

  showStatus('Rodando sofá...', true);
}

// Tirar foto
function takeSnapshot() {
  if (!state.renderer) return;

  try {
    state.renderer.render(state.scene, state.camera);

    const canvas = state.renderer.domElement;
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `decora-${Date.now()}.png`;
    link.click();

    showStatus('Foto salva!', true);
    console.log('Foto tirada com sucesso');
  } catch (error) {
    console.error('Erro ao tirar foto:', error);
    showStatus('Erro ao tirar foto', false);
  }
}

// Limpar todos os modelos
function clearAllModels() {
  state.placedModels.forEach((model) => {
    state.scene.remove(model);
  });
  state.placedModels = [];
  state.selectedModel = null;
  updateModelCount();
  showStatus('Todos os sofás removidos', true);
}

// Atualizar contagem de modelos
function updateModelCount() {
  if (modelCountElement) {
    modelCountElement.textContent = `Sofás: ${state.placedModels.length}`;
  }
}

// Atualizar status
function showStatus(message, isActive) {
  statusElement.textContent = message;
  if (isActive) {
    statusElement.classList.add('active');
  } else {
    statusElement.classList.remove('active');
  }
}

// Lidar com redimensionamento da janela
function onWindowResize() {
  if (state.camera && state.renderer) {
    state.camera.aspect = window.innerWidth / window.innerHeight;
    state.camera.updateProjectionMatrix();
    state.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}

// Loop de renderização
function animate() {
  requestAnimationFrame(animate);

  // Atualizar controles
  state.controls.update();

  // Renderizar cena
  state.renderer.render(state.scene, state.camera);
}

// Iniciar aplicação
init();
