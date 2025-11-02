# 🚀 Guia Rápido - DecoRA v3.0

## Realidade Aumentada com Câmara - Sem WebXR!

### Instalação em 3 Passos

#### 1️⃣ Preparar o Computador

```bash
# Abrir terminal/cmd na pasta do projeto
cd decora-ar

# Instalar dependências
pnpm install
```

#### 2️⃣ Rodar em Desenvolvimento

```bash
# Iniciar servidor
pnpm dev
```

Verá algo como:
```
➜  Local:   http://localhost:5173/
```

#### 3️⃣ Testar no Telemóvel

1. Abra o URL no navegador do telemóvel (ex: `http://192.168.1.100:5173`)
2. Clique em **"Iniciar Câmara"**
3. Permita o acesso à câmara
4. Veja o sofá 3D sobreposto na câmara!

## Controles Rápidos

### 🎥 Modo Visualização (Padrão)
- **Arraste**: Roda a câmara ao redor do sofá
- **Duplo toque**: Roda o sofá 360°

### 📍 Modo Posicionamento
1. Clique em "Modo: Visualização"
2. Toque para posicionar sofás
3. Veja o contador atualizar

## Botões

| Botão | O que faz |
|-------|-----------|
| **Iniciar Câmara** | Ativa a câmara do dispositivo |
| **Modo** | Alterna entre visualização e posicionamento |
| **Tirar Foto** | Guarda screenshot em PNG |
| **Limpar Tudo** | Remove todos os sofás |

## Compilar para Produção

```bash
# Gerar arquivos otimizados
pnpm build

# Testar versão compilada
pnpm preview
```

Os arquivos prontos para servidor estão em `dist/public/`

## Requisitos Mínimos

✅ **Navegador**: Qualquer navegador moderno (Chrome, Firefox, Safari, Edge)  
✅ **Dispositivo**: Desktop, tablet ou smartphone  
✅ **Câmara**: Funcional e com permissão concedida  
✅ **Conexão**: Internet para carregar a página  
✅ **Sensores**: Nenhum necessário!

## Dúvidas Frequentes

**P: Funciona no meu telemóvel?**  
R: Sim! Se tem câmara e navegador moderno, funciona.

**P: Preciso de WebXR?**  
R: Não! Esta versão não usa WebXR.

**P: A câmara funciona em iOS?**  
R: Sim, em Safari no iOS 14.5+.

**P: Posso posicionar múltiplos sofás?**  
R: Sim! Clique em modo posicionamento e toque em diferentes locais.

**P: Como compartilhar?**  
R: Hospede os arquivos de `dist/public/` num servidor web.

**P: Posso trocar o sofá?**  
R: Sim! Coloque seu modelo `.glb` em `client/public/models/` e atualize o caminho em `client/src/ar-camera.js`.

---

**Pronto para começar?** Execute `pnpm dev` e aceda ao URL no seu telemóvel! 🎉

**Versão**: 3.0.0 (Com Câmara)  
**Compatibilidade**: ✅ Desktop ✅ Tablet ✅ Smartphone ✅ Câmara
