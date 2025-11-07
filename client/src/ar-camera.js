import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

console.log('=== AR CAMERA - LOADING ===');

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
  mainSofa: null,
};

// Elementos da UI - serão inicializados depois
let startCameraButton, toggleModeButton, snapshotButton, statusElement;
let instructionText, modelCountElement, clearButton;

// Inicializar elementos da UI
function initializeElements() {
  console.log('Inicializando elementos da UI...');
  startCameraButton = document.getElementById('startCameraButton');
  toggleModeButton = document.getElementById('toggleModeButton');
  snapshotButton = document.getElementById('snapshotButton');
  statusElement = document.getElementById('status');
  instructionText = document.getElementById('instructionText');
  modelCountElement = document.getElementById('modelCount');
  clearButton = document.getElementById('clearButton');

  console.log('Elementos encontrados:', {
    startCameraButton: !!startCameraButton,
    toggleModeButton: !!toggleModeButton,
    statusElement: !!statusElement
  });

  return !!(startCameraButton && statusElement);
}

// Inicializar aplicação
async function init() {
  console.log('Iniciando aplicação...');

  // Aguardar elementos estarem disponíveis
  if (!initializeElements()) {
    console.error('ERRO: Elementos da UI não encontrados');
    setTimeout(init, 500);
    return;
  }

  try {
    // Configurar Three.js
    await setupThreeJS();

    // Carregar modelo 3D
    await loadModel();

    // Configurar event listeners
    setupEventListeners();

    // Iniciar loop de renderização
    animate();

    console.log('Aplicação inicializada com sucesso');
    showStatus('Pronto! Clique em "Iniciar Câmera" para vista frontal em escala real', true);

  } catch (error) {
    console.error('Erro na inicialização:', error);
    showStatus('Erro ao inicializar aplicação: ' + error.message, false);
  }
}

// Configurar Three.js
async function setupThreeJS() {
  console.log('Configurando Three.js...');

  const canvas = document.getElementById('canvas');
  if (!canvas) {
    throw new Error('Canvas não encontrado');
  }

  // Configurar renderer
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

  // Configurar câmera para vista frontal ideal
  state.camera = new THREE.PerspectiveCamera(
    60, // Campo de visão otimizado
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  state.camera.position.set(0, 1.8, 3.5); // Vista frontal mais próxima para sofá grande

  // Configurar iluminação otimizada
  // Configurar iluminação para vista frontal
  setupLighting();

  // Criar plano de chão invisível para raycast
  createGround();
}

// Configurar iluminação para vista frontal
function setupLighting() {
  // Luz ambiente suave
  const ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
  state.scene.add(ambientLight);

  // Luz principal frontal para destacar o sofá
  const frontLight = new THREE.DirectionalLight(0xffffff, 1.5);
  frontLight.position.set(0, 8, 10);
  frontLight.castShadow = true;
  frontLight.shadow.mapSize.width = 2048;
  frontLight.shadow.mapSize.height = 2048;
  state.scene.add(frontLight);

  // Luz de preenchimento lateral
  const fillLight = new THREE.DirectionalLight(0xffffff, 0.4);
  fillLight.position.set(-5, 5, 3);
  state.scene.add(fillLight);

  // Luz de destaque traseira
  const backLight = new THREE.DirectionalLight(0xffffff, 0.3);
  backLight.position.set(2, 4, -5);
  state.scene.add(backLight);
}

// Criar plano de chão invisível
function createGround() {
  const geometry = new THREE.PlaneGeometry(20, 20);
  const material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 });
  state.groundPlane = new THREE.Mesh(geometry, material);
  state.groundPlane.rotation.x = -Math.PI / 2;
  state.groundPlane.position.y = -0.5;
  state.groundPlane.userData.isGround = true;
  state.scene.add(state.groundPlane);
}

// Configurar event listeners
function setupEventListeners() {
  console.log('Configurando event listeners...');

  // Botão principal da câmera
  startCameraButton.addEventListener('click', handleCameraButtonClick);

  // Outros controles
  if (toggleModeButton) {
    toggleModeButton.addEventListener('click', togglePlacementMode);
  }
  if (snapshotButton) {
    snapshotButton.addEventListener('click', takeSnapshot);
  }
  if (clearButton) {
    clearButton.addEventListener('click', clearAllModels);
  }

  // Eventos globais
  window.addEventListener('resize', onWindowResize);
  document.addEventListener('click', onCanvasClick, false);
  document.addEventListener('touchstart', handleTouchStart, false);
  document.addEventListener('touchmove', handleTouchMove, false);
  document.addEventListener('touchend', handleTouchEnd, false);

  console.log('Event listeners configurados');
}

// Handler para o botão da câmera
function handleCameraButtonClick(e) {
  console.log('=== BOTÃO DA CÂMERA CLICADO ===');
  e.preventDefault();
  e.stopPropagation();

  if (state.cameraActive) {
    console.log('Câmera já está ativa');
    return;
  }

  // Desabilitar botão temporariamente
  startCameraButton.disabled = true;
  startCameraButton.textContent = 'Iniciando...';
  showStatus('Preparando câmera...', true);

  // Iniciar câmera
  startCamera()
    .then(() => {
      console.log('Câmera iniciada com sucesso');
    })
    .catch(error => {
      console.error('Erro ao iniciar câmera:', error);
      startCameraButton.disabled = false;
      startCameraButton.textContent = 'Tentar Novamente';
      showStatus('Erro: ' + error.message, false);
    });
}

// Iniciar câmera
async function startCamera() {
  console.log('=== INICIANDO CÂMERA ===');

  try {
    // Verificar suporte
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Câmera não suportada neste navegador');
    }

    showStatus('Solicitando acesso à câmera...', true);

    // Configuração de vídeo
    const constraints = {
      video: {
        facingMode: 'environment', // Câmera traseira preferida
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    };

    // Tentar obter stream
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia(constraints);
    } catch (envError) {
      console.log('Câmera traseira falhou, tentando qualquer câmera:', envError);
      // Fallback para qualquer câmera
      const fallbackConstraints = {
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      };
      stream = await navigator.mediaDevices.getUserMedia(fallbackConstraints);
    }

    console.log('Stream da câmera obtido');

    // Configurar elemento de vídeo
    const videoElement = document.getElementById('cameraFeed');
    if (!videoElement) {
      throw new Error('Elemento de vídeo não encontrado');
    }

    videoElement.srcObject = stream;

    // Aguardar o vídeo carregar e iniciar reprodução
    await new Promise((resolve, reject) => {
      videoElement.onloadedmetadata = async () => {
        try {
          await videoElement.play();
          resolve();
        } catch (playError) {
          console.log('Erro na reprodução, tentando com muted:', playError);
          videoElement.muted = true;
          try {
            await videoElement.play();
            resolve();
          } catch (mutedError) {
            reject(mutedError);
          }
        }
      };
      videoElement.onerror = reject;
    });

    // Marcar como ativo
    state.cameraActive = true;
    state.videoStream = stream;

    // Atualizar interface
    updateCameraUI();

    console.log('=== CÂMERA INICIADA COM SUCESSO ===');

  } catch (error) {
    console.error('=== ERRO AO INICIAR CÂMERA ===', error);

    let message = 'Erro: ';
    switch (error.name) {
      case 'NotAllowedError':
        message += 'Permissão negada para acessar a câmera';
        break;
      case 'NotFoundError':
        message += 'Nenhuma câmera encontrada no dispositivo';
        break;
      case 'NotSupportedError':
        message += 'Câmera não suportada neste navegador';
        break;
      default:
        message += error.message || 'Erro desconhecido';
    }

    throw new Error(message);
  }
}

// Atualizar interface quando câmera estiver ativa
function updateCameraUI() {
  startCameraButton.textContent = 'Câmera Ativa ✓';
  startCameraButton.disabled = true;

  if (toggleModeButton) {
    toggleModeButton.disabled = false;
    toggleModeButton.textContent = 'Modo: Visualização (Clique para alternar)';
  }
  if (snapshotButton) snapshotButton.disabled = false;
  if (clearButton) clearButton.disabled = false;
  if (instructionText) {
    instructionText.style.display = 'block';
    instructionText.textContent = 'Alterne para modo posicionamento para colocar o sofá';
  }

  showStatus('Câmera ativa - Modo visualização', true);
  updateModelCount();
}

// Carregar modelo 3D
async function loadModel() {
  console.log('Carregando modelo 3D...');

  const loader = new GLTFLoader();

  try {
    // Verificar se arquivo existe
    const response = await fetch('/models/sofa.glb');
    if (!response.ok) {
      throw new Error(`Modelo não encontrado (${response.status})`);
    }

    // Carregar modelo
    const gltf = await loader.loadAsync('/models/sofa.glb');
    state.model = gltf.scene;

    // Configurar sombras
    state.model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    // Ajustar escala para tamanho real grande (aproximadamente 2.5m de largura)
    const box = new THREE.Box3().setFromObject(state.model);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = 2.5 / maxDim; // Escala maior para melhor visualização
    state.model.scale.multiplyScalar(scale);

    // Posicionar para vista frontal
    state.model.rotation.y = Math.PI / 2; // 90 graus para testar vista frontal
    state.model.rotation.x = Math.PI / 12; // Inclinação suave
    state.model.rotation.z = 0; // Sem rotação no Z

    // Centralizar modelo
    const centerBox = new THREE.Box3().setFromObject(state.model);
    const center = centerBox.getCenter(new THREE.Vector3());
    state.model.position.sub(center);
    state.model.position.y = 0;

    console.log('Modelo carregado e configurado com sucesso');

  } catch (error) {
    console.error('Erro ao carregar modelo:', error);

    // Criar modelo substituto simples
    console.log('Criando modelo substituto...');
    const geometry = new THREE.BoxGeometry(4, 4, 1);
    const material = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
    state.model = new THREE.Mesh(geometry, material);
    state.model.castShadow = true;
    state.model.receiveShadow = true;

    showStatus('Usando modelo substituto (erro no carregamento)', false);
  }
}

// Alternar modo de posicionamento
function togglePlacementMode() {
  if (!state.cameraActive) return;

  state.isPlacementMode = !state.isPlacementMode;

  if (state.isPlacementMode) {
    toggleModeButton.textContent = 'Modo: Posicionamento (Toque para colocar)';
    toggleModeButton.classList.add('active');
    if (instructionText) {
      instructionText.textContent = 'Toque na tela para posicionar o sofá em escala real';
    }
  } else {
    toggleModeButton.textContent = 'Modo: Visualização (Arraste para rotar)';
    toggleModeButton.classList.remove('active');
    if (instructionText) {
      instructionText.textContent = 'Arraste para rotar vista, duplo toque para girar sofá';
    }
  }

  showStatus(state.isPlacementMode ? 'Modo Posicionamento - Clique para colocar' : 'Modo Visualização', true);
}

// Lidar com clique no canvas
function onCanvasClick(event) {
  if (!state.isPlacementMode || !state.model || !state.cameraActive) return;

  const rect = state.renderer.domElement.getBoundingClientRect();
  state.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  state.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  state.raycaster.setFromCamera(state.mouse, state.camera);
  const intersects = state.raycaster.intersectObjects(state.scene.children);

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
    newModel.position.y = -0.5;
    newModel.rotation.y = Math.PI / 2; // Manter rotação atual
    newModel.rotation.x = Math.PI / 12; // Inclinação suave
    newModel.rotation.z = 0; // Sem rotação no Z

    newModel.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    state.scene.add(newModel);
    state.placedModels.push(newModel);
    state.selectedModel = newModel;

    showStatus(`Sofá ${state.placedModels.length} posicionado (escala real)`, true);
    updateModelCount();
    console.log(`Sofá posicionado em escala real`);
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

  // Detectar duplo toque
  if (now - state.lastTapTime < 300) {
    if (Math.abs(touch.clientX - state.lastTapPosition.x) < 50 &&
        Math.abs(touch.clientY - state.lastTapPosition.y) < 50) {
      handleDoubleTap();
    }
  }

  state.lastTapTime = now;
  state.lastTapPosition = { x: touch.clientX, y: touch.clientY };
  state.isDragging = true;
}

function handleTouchMove(event) {
  if (!state.cameraActive || !state.isDragging || state.isPlacementMode) return;

  // Rotação limitada da câmera para manter vista frontal do sofá
  const touch = event.touches[0];
  const deltaX = touch.clientX - state.lastTapPosition.x;
  const deltaY = touch.clientY - state.lastTapPosition.y;

  const rotationSpeed = 0.005;
  const radius = state.camera.position.distanceTo(new THREE.Vector3(0, 0, 0));

  // Limitar rotação horizontal (±45° para manter vista frontal)
  const currentAngle = Math.atan2(state.camera.position.x, state.camera.position.z);
  const newAngleY = currentAngle - deltaX * rotationSpeed;
  const maxAngle = Math.PI / 4; // 45 graus
  const clampedAngleY = Math.max(-maxAngle, Math.min(maxAngle, newAngleY));

  // Atualizar posição da câmera
  state.camera.position.x = Math.sin(clampedAngleY) * radius;
  state.camera.position.z = Math.cos(clampedAngleY) * radius;

  // Ajuste vertical limitado
  state.camera.position.y = Math.max(1.0, Math.min(2.5, state.camera.position.y - deltaY * rotationSpeed * 3));

  state.camera.lookAt(0, 0.3, 0); // Focar no centro do sofá

  state.lastTapPosition = { x: touch.clientX, y: touch.clientY };
}

function handleTouchEnd(event) {
  state.isDragging = false;

  // Posicionamento por toque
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
  const startRotationY = state.selectedModel ? state.selectedModel.rotation.y : 0;

  const rotationInterval = setInterval(() => {
    const elapsed = Date.now() - startTime;
    const progress = elapsed / rotationDuration;

    if (progress >= 1) {
      clearInterval(rotationInterval);
      // Voltar à posição frontal
      if (state.selectedModel) {
        state.selectedModel.rotation.y = Math.PI / 2;
      }
      showStatus('Sofá em vista frontal', true);
      return;
    }

    if (state.selectedModel) {
      rotationAngle = progress * Math.PI * 2;
      state.selectedModel.rotation.y = startRotationY + rotationAngle;
    }
  }, 16);

  showStatus('Girando sofá 360°...', true);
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
  state.mainSofa = null;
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
  if (!statusElement) return;

  statusElement.textContent = message;
  if (isActive) {
    statusElement.classList.add('active');
  } else {
    statusElement.classList.remove('active');
  }
}

// Redimensionamento da janela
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
  if (state.renderer && state.scene && state.camera) {
    state.renderer.render(state.scene, state.camera);
  }
}

// Cleanup ao sair
window.addEventListener('beforeunload', () => {
  if (state.videoStream) {
    state.videoStream.getTracks().forEach((track) => track.stop());
  }
});

// Inicializar quando DOM estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  // DOM já carregado, aguardar um pouco e inicializar
  setTimeout(init, 100);
}

console.log('=== AR CAMERA SCRIPT LOADED ===');
