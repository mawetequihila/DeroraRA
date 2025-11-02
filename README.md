# DecoRA v3.0 - Realidade Aumentada para Móveis

Uma aplicação web inovadora que permite visualizar móveis em Realidade Aumentada usando a câmara do telemóvel. O sofá 3D aparece sobreposto no feed da câmara, criando uma experiência de AR imersiva sem necessidade de WebXR.

## Características Principais

- **AR com Câmara**: Feed de vídeo da câmara como fundo com modelo 3D sobreposto
- **Sem WebXR**: Funciona em qualquer navegador moderno (Chrome, Firefox, Safari, Edge)
- **Posicionamento Flexível**: Toque para posicionar múltiplos sofás na cena
- **Rotação Dinâmica**: Duplo toque para rodar o sofá 360 graus
- **Controles Intuitivos**: Arraste para rodar a câmara ao redor do sofá
- **Captura de Fotos**: Tire screenshots da sua composição de AR
- **Iluminação Realista**: Sombras suaves que acompanham o ambiente
- **Compatibilidade Total**: Funciona em qualquer dispositivo com câmara

## Requisitos Técnicos

### Para Desenvolvimento

- **Node.js** 18+ ou superior
- **pnpm** (gestor de pacotes)
- **Navegador moderno** com suporte a WebGL (Chrome, Firefox, Safari, Edge)

### Para Usar a Aplicação

- **Qualquer navegador moderno** com suporte a WebGL:
  - Desktop: Chrome, Firefox, Safari, Edge
  - Tablet: iPad Safari, Android Chrome
  - Smartphone: Chrome, Firefox, Safari (iOS 14.5+)
- **Câmara funcional** no dispositivo
- **Permissões de câmara** concedidas no navegador
- **Conexão à internet** para carregar a aplicação

## Como Instalar e Rodar

### 1. Preparar o Ambiente

```bash
# Extrair o arquivo ZIP
unzip decora-ar.zip
cd decora-ar

# Instalar dependências
pnpm install
```

### 2. Modo Desenvolvimento

```bash
# Iniciar servidor de desenvolvimento
pnpm dev
```

O servidor estará disponível em `http://localhost:5173` (ou outra porta indicada no terminal).

### 3. Compilar para Produção

```bash
# Compilar o projeto
pnpm build

# Os arquivos compilados estarão em dist/public/
```

### 4. Testar a Aplicação Compilada

```bash
# Servir localmente para teste
pnpm preview
```

## Como Usar a Aplicação

### Passo 1: Iniciar a Câmara

1. Abra a aplicação no navegador do seu telemóvel
2. Clique em **"Iniciar Câmara"**
3. Permita o acesso à câmara quando solicitado
4. Veja o feed da câmara com o sofá 3D sobreposto

### Passo 2: Explorar o Sofá

- **Arraste na tela**: Roda a câmara ao redor do sofá
- **Duplo toque**: Roda o sofá 360 graus para ver de diferentes ângulos
- **Visualize**: Explore como o sofá se encaixa no seu espaço

### Passo 3: Posicionar Sofás

1. Clique em **"Modo: Visualização"** para alternar para **"Modo: Posicionamento"**
2. Toque na tela para posicionar um novo sofá
3. Pode posicionar múltiplos sofás tocando em diferentes locais
4. O contador mostra quantos sofás foram colocados

### Passo 4: Tirar Fotos

1. Clique em **"Tirar Foto"** para guardar um screenshot
2. A imagem é guardada no seu dispositivo com a data e hora

### Passo 5: Limpar

1. Clique em **"Limpar Tudo"** para remover todos os sofás da cena

## Controles Detalhados

### 🎥 Modo Visualização (Padrão)

| Ação | Resultado |
|------|-----------|
| Arraste | Roda a câmara ao redor do sofá |
| Duplo toque | Roda o sofá 360 graus |
| Scroll | Zoom (em alguns navegadores) |

### 📍 Modo Posicionamento

| Ação | Resultado |
|------|-----------|
| Toque | Posiciona um novo sofá |
| Duplo toque | Roda o sofá selecionado |
| Arraste | Roda a câmara |

## Estrutura do Projeto

```
decora-ar/
├── client/
│   ├── index.html              # Página principal com UI
│   ├── public/
│   │   └── models/
│   │       └── sofa.glb        # Modelo 3D do sofá
│   └── src/
│       ├── ar-camera.js        # Lógica principal (v3.0 com câmara)
│       ├── ar-app.js           # Versão 1.0 com WebXR
│       └── app.js              # Versão 2.0 sem câmara
├── dist/                       # Arquivos compilados (produção)
├── package.json                # Dependências do projeto
├── vite.config.ts              # Configuração do Vite
└── README.md                   # Este ficheiro
```

## Dependências Principais

- **Three.js 0.180.0**: Renderização 3D e WebGL
- **Vite 7.1.9**: Bundler e servidor de desenvolvimento
- **getUserMedia API**: Acesso à câmara do dispositivo

## Personalização

### Trocar o Modelo 3D

1. Prepare um arquivo `.glb` (formato GLTF binário) do seu móvel
2. Coloque o arquivo em `client/public/models/`
3. Atualize o caminho em `client/src/ar-camera.js`:
   ```javascript
   const gltf = await loader.loadAsync('/models/seu-modelo.glb');
   ```

### Ajustar Cores e Estilos

Edite o ficheiro `client/index.html` para modificar:
- Cores dos botões
- Tamanho do texto
- Textos e instruções

### Escalar o Modelo

No ficheiro `client/src/ar-camera.js`, ajuste o fator de escala:
```javascript
const scale = 1.2 / maxDim;  // Aumentar ou diminuir este valor
```

### Alterar Iluminação

No ficheiro `client/src/ar-camera.js`, modifique as propriedades de luz:
```javascript
const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);  // Intensidade
const directionalLight = new THREE.DirectionalLight(0xffffff, 1.2);  // Cor e intensidade
```

## Compatibilidade de Navegadores

| Navegador | Desktop | Tablet | Smartphone | Câmara | Suporte |
|-----------|---------|--------|------------|--------|---------|
| Chrome    | ✅      | ✅     | ✅         | ✅     | Completo |
| Firefox   | ✅      | ✅     | ✅         | ✅     | Completo |
| Safari    | ✅      | ✅     | ✅ (14.5+) | ✅     | Completo |
| Edge      | ✅      | ✅     | ✅         | ✅     | Completo |

## Resolução de Problemas

### "Câmara não funciona"
- Verifique se o navegador tem permissão para aceder à câmara
- Tente em outro navegador
- Certifique-se de que o dispositivo tem câmara funcional

### "Sofá não aparece"
- Verifique se o arquivo `sofa.glb` existe em `client/public/models/`
- Abra a consola do navegador (F12) para ver mensagens de erro
- Tente recarregar a página

### "Aplicação lenta ou com lag"
- Feche outras abas/aplicações para liberar memória
- Reduza a qualidade da câmara (resolução)
- Use um modelo 3D com menos polígonos

### "Permissão de câmara recusada"
- Verifique as configurações de privacidade do navegador
- Permita o acesso à câmara para o site
- Tente em modo privado/incógnito

### "Erro ao tirar foto"
- Certifique-se de que tem espaço em disco
- Tente usar outro navegador
- Verifique as permissões de armazenamento

## Diferenças Entre Versões

| Recurso | v1.0 (WebXR) | v2.0 (3D) | v3.0 (AR) |
|---------|-------------|----------|----------|
| Câmara | ✅ | ❌ | ✅ |
| WebXR | ✅ | ❌ | ❌ |
| Compatibilidade | Limitada | Total | Total |
| Experiência AR | Nativa | 3D | Visual |
| Dispositivos | Especiais | Qualquer | Qualquer |

## Segurança e Privacidade

- A aplicação funciona localmente no seu navegador
- O feed da câmara não é enviado para nenhum servidor
- As fotos tiradas são guardadas apenas no seu dispositivo
- Nenhum dado pessoal é recolhido

## Licença

Este projeto é fornecido como exemplo educacional.

## Suporte e Feedback

Para questões, sugestões ou relatórios de bugs, contacte a equipa de desenvolvimento.

---

**Versão**: 3.0.0 (Com Câmara + AR Visual)  
**Data**: Outubro 2025  
**Desenvolvido com**: Three.js, Vite, WebGL, getUserMedia API
