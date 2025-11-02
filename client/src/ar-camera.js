import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Estado da aplicação
const state = {
  scene: null,
  camera: null,
  renderer: null,
  model: null,
  placedModels: [],
  selectedModel: null,
  isPlacementMode: false,
  raycaster: new THREE.Raycaster(),
  mouse: new THREE.Vector2(),
  groundPlane: null,
  lastTapTime: 0,
  lastTapPosition: { x: 0, y: 0 },
  videoStream: null,
  cameraActive: false,
  isDragging: false,
};

// Elementos da UI
const startCameraButton = document.getElementById('startCameraButton');
const toggleModeButton = document.getElementById('toggleModeButton');
const snapshotButton = document.getElementById('snapshotButton');
const statusElement = document.getElementById('status');
const instructionText = document.getElementById('instructionText');
const modelCountElement = document.getElementById('modelCount');
const clearButton = document.getElementById('clearButton');

// Inicializar aplicação
async function init() {
  // Configurar canvas e Three.js
  const canvas = document.getElementById('canvas');
  state.renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    canvas: canvas,
    preserveDrawingBuffer: true,
  });
  state.renderer.setPixelRatio(window.devicePixelRatio);
  state.renderer.setSize(window.innerWidth, window.innerHeight);
  state.renderer.shadowMap.enabled = true;
  state.renderer.shadowMap.type = THREE.PCFShadowMap;
  state.renderer.setClearColor(0x000000, 0);

  // Configurar cena
  state.scene = new THREE.Scene();
  state.scene.background = null;

  // Configurar câmara perspectiva
  state.camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  state.camera.position.set(0, 0, 3);

  // Adicionar iluminação
  const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
  state.scene.add(ambientLight);

  const directionalLight = new THREE.DirectionalLight(0xffffff, 1.2);
  directionalLight.position.set(5, 10, 7);
  directionalLight.castShadow = true;
  directionalLight.shadow.mapSize.width = 2048;
  directionalLight.shadow.mapSize.height = 2048;
  state.scene.add(directionalLight);

  // Criar plano de chão invisível para raycast
  createGround();

  // Carregar modelo 3D
  await loadModel();

  // Event listeners
  startCameraButton.addEventListener('click', startCamera);
  toggleModeButton.addEventListener('click', togglePlacementMode);
  snapshotButton.addEventListener('click', takeSnapshot);
  clearButton.addEventListener('click', clearAllModels);
  window.addEventListener('resize', onWindowResize);
  document.addEventListener('click', onCanvasClick, false);
  document.addEventListener('touchstart', handleTouchStart, false);
  document.addEventListener('touchmove', handleTouchMove, false);
  document.addEventListener('touchend', handleTouchEnd, false);

  // Iniciar loop de renderização
  animate();

  showStatus('Clique em "Iniciar Câmara"', true);
}

// Criar plano de chão invisível
function createGround() {
  const geometry = new THREE.PlaneGeometry(20, 20);
  const material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 });
  state.groundPlane = new THREE.Mesh(geometry, material);
  state.groundPlane.rotation.x = -Math.PI / 2;
  state.groundPlane.position.y = -1;
  state.groundPlane.userData.isGround = true;
  state.scene.add(state.groundPlane);
}

// Iniciar câmara
async function startCamera() {
  try {
    // Pedir acesso à câmara
    const constraints = {
      video: {
        facingMode: 'environment',
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    };

    state.videoStream = await navigator.mediaDevices.getUserMedia(constraints);
    state.cameraActive = true;

    // Obter elemento de vídeo
    const videoElement = document.getElementById('cameraFeed');
    videoElement.srcObject = state.videoStream;
    videoElement.play();

    // Atualizar UI
    startCameraButton.textContent = 'Câmara Ativa';
    startCameraButton.disabled = true;
    toggleModeButton.disabled = false;
    snapshotButton.disabled = false;
    clearButton.disabled = false;
    instructionText.style.display = 'block';

    showStatus('Câmara Ativa - Modo Visualização', true);
    updateModelCount();
  } catch (error) {
    console.error('Erro ao aceder à câmara:', error);
    showStatus('Erro ao aceder à câmara. Verifique as permissões.', false);
  }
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
    const scale = 1.2 / maxDim;
    state.model.scale.multiplyScalar(scale);

    console.log('Modelo carregado com sucesso');
  } catch (error) {
    console.error('Erro ao carregar modelo:', error);
    showStatus('Erro ao carregar modelo 3D', false);
  }
}

// Alternar modo de posicionamento
function togglePlacementMode() {
  if (!state.cameraActive) return;

  state.isPlacementMode = !state.isPlacementMode;

  if (state.isPlacementMode) {
    toggleModeButton.textContent = 'Modo: Posicionamento (Toque para colocar)';
    toggleModeButton.classList.add('active');
    instructionText.textContent = 'Toque na tela para posicionar o sofá';
  } else {
    toggleModeButton.textContent = 'Modo: Visualização (Arraste para rodar)';
    toggleModeButton.classList.remove('active');
    instructionText.textContent = 'Arraste para rodar, duplo toque para girar sofá';
  }

  showStatus(state.isPlacementMode ? 'Modo Posicionamento' : 'Modo Visualização', true);
}

// Lidar com clique no canvas
function onCanvasClick(event) {
  if (!state.isPlacementMode || !state.model || !state.cameraActive) return;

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
    newModel.position.y = -0.8;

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

// Lidar com toque
function handleTouchStart(event) {
  if (!state.cameraActive) return;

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
  state.isDragging = true;
}

function handleTouchMove(event) {
  if (!state.cameraActive || !state.isDragging || state.isPlacementMode) return;

  // Rodar câmara com arraste
  const touch = event.touches[0];
  const deltaX = touch.clientX - state.lastTapPosition.x;
  const deltaY = touch.clientY - state.lastTapPosition.y;

  // Rotacionar câmara ao redor do objeto
  const rotationSpeed = 0.005;
  state.camera.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), deltaX * rotationSpeed);
  state.camera.position.applyAxisAngle(
    new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(state.camera.position.z, state.camera.position.x)),
    deltaY * rotationSpeed
  );
  state.camera.lookAt(0, 0, 0);

  state.lastTapPosition = { x: touch.clientX, y: touch.clientY };
}

function handleTouchEnd(event) {
  state.isDragging = false;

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
  if (!state.renderer || !state.cameraActive) return;

  try {
    state.renderer.render(state.scene, state.camera);

    const canvas = state.renderer.domElement;
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `decora-ar-${Date.now()}.png`;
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

  // Renderizar cena
  state.renderer.render(state.scene, state.camera);
}

// Parar câmara ao sair
window.addEventListener('beforeunload', () => {
  if (state.videoStream) {
    state.videoStream.getTracks().forEach((track) => track.stop());
  }
});

// Iniciar aplicação
init();
