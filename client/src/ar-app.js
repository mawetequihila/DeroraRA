import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Estado da aplicação
const state = {
  arSession: null,
  canvas: null,
  renderer: null,
  scene: null,
  camera: null,
  controller: null,
  hitTestSource: null,
  hitTestSourceRequested: false,
  model: null,
  placedModels: [],
  reticle: null,
  isARActive: false,
  lastTapTime: 0,
  lastTapPosition: { x: 0, y: 0 },
  selectedModel: null,
  rotationSpeed: 0.02,
  isDragging: false,
  dragStart: { x: 0, y: 0 },
};

// Elementos da UI
const arButton = document.getElementById('arButton');
const snapshotButton = document.getElementById('snapshotButton');
const statusElement = document.getElementById('status');
const instructionText = document.getElementById('instructionText');
const infoPanel = document.getElementById('infoPanel');

// Inicializar aplicação
async function init() {
  // Verificar suporte a WebXR
  if (!navigator.xr) {
    showStatus('WebXR não é suportado neste dispositivo', false);
    arButton.disabled = true;
    return;
  }

  try {
    const isSupported = await navigator.xr.isSessionSupported('immersive-ar');
    if (!isSupported) {
      showStatus('AR não é suportado neste dispositivo', false);
      arButton.disabled = true;
      return;
    }
  } catch (e) {
    console.error('Erro ao verificar suporte AR:', e);
    arButton.disabled = true;
    return;
  }

  // Configurar canvas e Three.js
  state.canvas = document.getElementById('canvas');
  state.renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    canvas: state.canvas,
    preserveDrawingBuffer: true,
  });
  state.renderer.setPixelRatio(window.devicePixelRatio);
  state.renderer.setSize(window.innerWidth, window.innerHeight);
  state.renderer.xr.enabled = true;

  // Configurar cena
  state.scene = new THREE.Scene();
  state.scene.background = null;

  // Configurar câmara
  state.camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );

  // Adicionar iluminação
  const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
  state.scene.add(ambientLight);

  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
  directionalLight.position.set(5, 10, 7);
  directionalLight.castShadow = true;
  directionalLight.shadow.mapSize.width = 2048;
  directionalLight.shadow.mapSize.height = 2048;
  state.scene.add(directionalLight);

  // Criar reticle (indicador de posicionamento)
  createReticle();

  // Carregar modelo 3D
  await loadModel();

  // Event listeners
  arButton.addEventListener('click', startAR);
  snapshotButton.addEventListener('click', takeSnapshot);
  window.addEventListener('resize', onWindowResize);
  document.addEventListener('touchstart', handleTouchStart, false);
  document.addEventListener('touchend', handleTouchEnd, false);
  document.addEventListener('touchmove', handleTouchMove, false);

  showStatus('Pronto para AR', true);
}

// Criar reticle (círculo semitransparente)
function createReticle() {
  const geometry = new THREE.RingGeometry(0.15, 0.2, 32);
  const material = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.5,
  });
  state.reticle = new THREE.Mesh(geometry, material);
  state.reticle.rotation.x = -Math.PI / 2;
  state.reticle.visible = false;
  state.scene.add(state.reticle);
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

    // Escalar modelo para tamanho real grande (sofá típico: ~2.5m largura)
    const box = new THREE.Box3().setFromObject(state.model);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = 2.5 / maxDim; // Escala maior para melhor visualização
    state.model.scale.multiplyScalar(scale);

    // Rotacionar modelo para vista frontal
    state.model.rotation.y = Math.PI / 2; // 90 graus para mostrar a frente
    state.model.rotation.x = Math.PI / 12; // Inclinação suave
    state.model.rotation.z = 0; // Sem rotação no Z

    console.log('Modelo carregado com sucesso');
  } catch (error) {
    console.error('Erro ao carregar modelo:', error);
    showStatus('Erro ao carregar modelo 3D', false);
  }
}

// Iniciar sessão AR
async function startAR() {
  try {
    const sessionInit = {
      requiredFeatures: ['hit-test'],
      optionalFeatures: ['dom-overlay'],
      domOverlay: { root: document.body },
    };

    state.arSession = await navigator.xr.requestSession('immersive-ar', sessionInit);
    state.isARActive = true;
    arButton.textContent = 'Sair de AR';
    snapshotButton.disabled = false;
    instructionText.style.display = 'block';
    infoPanel.classList.add('visible');

    state.renderer.xr.setSession(state.arSession);

    // Configurar hit-test
    const space = await state.arSession.requestReferenceSpace('viewer');
    state.hitTestSource = await state.arSession.requestHitTestSource({
      space: space,
    });

    // Iniciar loop de renderização
    state.renderer.setAnimationLoop((time, frame) => {
      onXRFrame(time, frame);
    });

    showStatus('AR Ativo - Toque para posicionar sofá', true);

    // Event listener para fechar sessão
    state.arSession.addEventListener('end', () => {
      state.isARActive = false;
      state.arSession = null;
      arButton.textContent = 'Entrar em AR';
      snapshotButton.disabled = true;
      instructionText.style.display = 'none';
      infoPanel.classList.remove('visible');
      showStatus('AR Encerrado', false);
    });
  } catch (error) {
    console.error('Erro ao iniciar AR:', error);
    showStatus('Erro ao iniciar AR', false);
  }
}

// Loop de renderização WebXR
function onXRFrame(time, frame) {
  const session = frame.session;
  const baseSpace = frame.baseSpace;

  // Realizar hit-test
  if (state.hitTestSource) {
    const hitTestResults = frame.getHitTestResults(state.hitTestSource);

    if (hitTestResults.length > 0) {
      const hit = hitTestResults[0];
      const pose = hit.getPose(baseSpace);

      if (pose) {
        // Atualizar posição do reticle
        state.reticle.visible = true;
        state.reticle.matrix.fromArray(pose.transform.matrix);
        state.reticle.matrixAutoUpdate = false;
      }
    } else {
      state.reticle.visible = false;
    }
  }

  // Renderizar cena
  state.renderer.render(state.scene, state.camera);
}

// Lidar com toque
function handleTouchStart(event) {
  if (!state.isARActive) return;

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
  state.dragStart = { x: touch.clientX, y: touch.clientY };
  state.isDragging = true;
}

function handleTouchMove(event) {
  if (!state.isARActive || !state.isDragging) return;
  // Lógica de arraste pode ser implementada aqui
}

function handleTouchEnd(event) {
  if (!state.isARActive) return;

  state.isDragging = false;

  // Posicionar modelo ao toque
  if (state.reticle.visible && state.model) {
    placeModel();
  }
}

// Posicionar modelo
function placeModel() {
  if (!state.model || !state.reticle.visible) return;

  try {
    const newModel = state.model.clone();
    newModel.position.copy(state.reticle.position);
    newModel.rotation.copy(state.reticle.rotation);
    newModel.rotation.x = Math.PI / 12; // Inclinação suave
    newModel.rotation.y = Math.PI / 2; // 90 graus para vista frontal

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

    console.log(`Modelo posicionado (Total: ${state.placedModels.length})`);
    showStatus(`Móvel ${state.placedModels.length} posicionado`, true);
  } catch (error) {
    console.error('Erro ao posicionar modelo:', error);
    showStatus('Erro ao posicionar modelo', false);
  }
}

// Duplo toque para rotação
function handleDoubleTap() {
  if (!state.placedModels.length) return;

  // Selecionar o último modelo colocado
  state.selectedModel = state.placedModels[state.placedModels.length - 1];

  // Iniciar rotação automática
  let rotationAngle = 0;
  const rotationDuration = 2000; // 2 segundos
  const startTime = Date.now();

  const rotationInterval = setInterval(() => {
    const elapsed = Date.now() - startTime;
    const progress = elapsed / rotationDuration;

    if (progress >= 1) {
      clearInterval(rotationInterval);
      return;
    }

    if (state.selectedModel) {
      rotationAngle = progress * Math.PI * 2; // 360 graus
      state.selectedModel.rotation.y = rotationAngle;
    }
  }, 16);
}

// Tirar foto
function takeSnapshot() {
  if (!state.renderer) return;

  try {
    // Renderizar cena uma vez para garantir qualidade
    state.renderer.render(state.scene, state.camera);

    // Obter dados da imagem
    const canvas = state.renderer.domElement;
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `decora-ar-${Date.now()}.png`;
    link.click();

    console.log('Foto tirada com sucesso');
    showStatus('Foto salva!', true);
  } catch (error) {
    console.error('Erro ao tirar foto:', error);
    showStatus('Erro ao tirar foto', false);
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
  if (state.camera) {
    state.camera.aspect = window.innerWidth / window.innerHeight;
    state.camera.updateProjectionMatrix();
  }
  if (state.renderer) {
    state.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}

// Iniciar aplicação
init();
