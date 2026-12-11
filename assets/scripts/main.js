import * as THREE from 'three';
// import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TrackballControls } from 'three/addons/controls/TrackballControls.js';

/* ============================================================
   CONFIGURAÇÃO: mexa aqui
   ============================================================ */
const CONFIG = {
  arquivoCSV: 'assets/data/pontos.csv',        // nome do arquivo com os pontos

  // Pontos
  pontoTamanho: 0.35,               // raio da esfera (na escala dos seus dados)
  pontoCor: 0x9aa5ad,              // cor normal
  pontoCorHover: 0xf59e0b,         // cor quando o mouse está em cima
  pontoCinza: 0x9aa5ad,            // cor dos pontos negativos quando um eixo está em destaque
  pontoHoverEscala: 1.5,           // quanto o ponto cresce no hover
  somHover: 'assets/audio/zoin.mp3',            // som ao encostar num ponto ('' = sem som)
  somHoverVolume: 0.5,             // 0 a 1
  areaDeCliqueEscala: 2.5,         // facilita clicar em pontos pequenos (1 = sem folga)
  mostrarNomesFixos: false,        // true = nome sempre visível ao lado do ponto
  nomeTamanho: 1.6,

  // Linha da origem (0,0,0) até cada ponto
  mostrarLinhas: true,
  linhaOpacidade: 0.12,            // 0 = invisível, 1 = opaca (estado normal)
  linhaHoverOpacidade: 1,          // opacidade quando o mouse está no ponto

  // Cubo
  mostrarCubo: false,              // false = só eixos e pontos; true = mostra faces e arestas do cubo
  cuboMetade: 10,                  // os eixos vão de -10 a +10 (e o cubo, se visível)
  cuboFaceCor: 0x7aa7c7,           // cor das faces transparentes
  cuboFaceOpacidade: 0.06,         // 0 = invisível, 1 = sólido
  cuboArestaCor: 0x5b7285,         // arestas normais
  cuboArestaOpacidade: 0.55,

  // Eixos (cruzam o cubo pelo centro)
  eixoEspessura: 0.07,             // espessura das linhas dos eixos
  eixoNegativoOpacidade: 1,        // metade negativa mais apagada (1 = igual à positiva)
  eixoHoverEscala: 2,              // espessura do eixo sob o mouse (2 = o dobro)
  eixoAreaRaio: 0.5,               // área sensível ao mouse em volta do eixo
  eixoXCor: 0xd1495b,
  eixoYCor: 0x2e9e5b,
  eixoZCor: 0x3b6fd4,
  rotulosEixos: true,              // mostra os textos nas pontas dos eixos
  rotulosPontas: {                 // texto de cada uma das seis pontas
    x: { positivo: 'Criativo', negativo: 'Descritivo' },
    y: { positivo: 'Espiritualista', negativo: 'Científico' },
    z: { positivo: 'Autoral', negativo: 'Reprodução' },
  },
  rotuloEixoTamanho: 1.4,

  // Origem (0,0,0)
  origemTamanho: 0.25,             // raio da esfera na origem (0 = não mostrar)

  // Temas: o botão no canto superior direito alterna entre os dois
  temaInicial: 'escuro',            // 'claro' ou 'escuro' (a última escolha do visitante é lembrada)
  temas: {
    claro: {
      fundo: 0xe8edf1,             // cor de fundo (aparece se não houver imagem)
      imagem: 'assets/images/bg.gif',   // imagem de fundo ('' = só a cor)
      origem: 0x1d2b36,            // esfera da origem
      linha: 0x1d2b36,             // linhas origem -> ponto (normal)
      linhaHover: 0x1d2b36,        // linha do ponto sob o mouse
      nome: '#1d2b36',             // nomes dos pontos e texto do botão
      texto: '#4a5b68',            // texto de ajuda
    },
    escuro: {
      fundo: 0x12171c,
      imagem: 'assets/images/bg.gif',
      origem: 0xf2f5f7,
      linha: 0xf2f5f7,
      linhaHover: 0xf2f5f7,
      nome: '#f2f5f7',
      texto: '#9fb0bd',
    },
  },

  // Cena
  margemLateral: 0.05,             // folga mínima de cada lado da tela (5%)
  fundoImagemOpacidade: 0.08,      // transparência da imagem sobre a cor sólida (0 a 1)
  fundoAjuste: 'cover',            // 'cover' = preenche a tela e corta o excesso; '100% 100%' = estica; 'contain' = mostra inteira
  abrirEmNovaAba: false,           // false = muda a página atual
  velocidadeGiro: 0.5,             // sensibilidade do arraste
  inclinacaoMaxGraus: 90,          // quanto pode inclinar para cima/baixo (em torno de X e Z)
  inclinacaoInicialGraus: 5,       // inclinação da câmera ao abrir a página
  zoomMin: 12,
  zoomMax: 70,
};
/* ============================================================ */

const H = CONFIG.cuboMetade;

// Tema atual (usa a escolha salva do visitante, se houver)
let temaAtual = CONFIG.temaInicial;
try {
  const salvo = localStorage.getItem('tema');
  if (CONFIG.temas[salvo]) temaAtual = salvo;
} catch (e) {}

// ---------- Cena ----------
const scene = new THREE.Scene();
scene.background = new THREE.Color(CONFIG.temas[temaAtual].fundo);

const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 500);
{
  const dist = 3.8 * H;
  const tol = Math.min(CONFIG.inclinacaoInicialGraus, CONFIG.inclinacaoMaxGraus);
  const polar = THREE.MathUtils.degToRad(90 - tol);
  const az = THREE.MathUtils.degToRad(35);
  camera.position.set(
    dist * Math.sin(polar) * Math.sin(az),
    dist * Math.cos(polar),
    dist * Math.sin(polar) * Math.cos(az)
  );
}

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);

// Gira livremente em qualquer direção (como rolar uma bola na mão)
const controls = new TrackballControls(camera, renderer.domElement);
controls.rotateSpeed = CONFIG.velocidadeGiro * 3;   // o Trackball é mais "lento" que o Orbit, por isso o ×3
controls.noPan = true;
controls.staticMoving = false;
controls.dynamicDampingFactor = 0.12;               // menor = mais inércia ao soltar
controls.minDistance = CONFIG.zoomMin;
controls.maxDistance = CONFIG.zoomMax;

// ---------- Cubo ----------
const cubo = new THREE.Group();
scene.add(cubo);

if (CONFIG.mostrarCubo) {
  const boxGeo = new THREE.BoxGeometry(2 * H, 2 * H, 2 * H);
  cubo.add(new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({
    color: CONFIG.cuboFaceCor,
    transparent: true,
    opacity: CONFIG.cuboFaceOpacidade,
    side: THREE.DoubleSide,
    depthWrite: false,
  })));

  cubo.add(new THREE.LineSegments(
    new THREE.EdgesGeometry(boxGeo),
    new THREE.LineBasicMaterial({
      color: CONFIG.cuboArestaCor,
      transparent: true,
      opacity: CONFIG.cuboArestaOpacidade,
    })
  ));
}

// Cilindro entre dois pontos (usado nos eixos e nas áreas de clique deles)
function cilindro(a, b, raio, material) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(raio, raio, dir.length(), 12), material);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  cubo.add(mesh);
  return mesh;
}

function linhaGrossa(a, b, cor, opacidade = 1) {
  return cilindro(a, b, CONFIG.eixoEspessura,
    new THREE.MeshBasicMaterial({ color: cor, transparent: opacidade < 1, opacity: opacidade }));
}

const eixoAlvos = []; // áreas invisíveis que detectam o mouse nos eixos

// Cada eixo: metade positiva (sólida) e metade negativa (apagada)
const centro = new THREE.Vector3(0, 0, 0);
const eixos = [
  { dir: new THREE.Vector3(1, 0, 0), cor: CONFIG.eixoXCor, nome: 'X' },
  { dir: new THREE.Vector3(0, 1, 0), cor: CONFIG.eixoYCor, nome: 'Y' },
  { dir: new THREE.Vector3(0, 0, 1), cor: CONFIG.eixoZCor, nome: 'Z' },
];
for (const e of eixos) {
  e.coord = e.nome.toLowerCase();
  e.visiveis = [];
  for (const sinal of [1, -1]) {
    const fim = e.dir.clone().multiplyScalar(sinal * H);
    e.visiveis.push(linhaGrossa(centro, fim, e.cor, sinal === 1 ? 1 : CONFIG.eixoNegativoOpacidade));
    const area = cilindro(centro, fim, CONFIG.eixoAreaRaio, new THREE.MeshBasicMaterial({ visible: false }));
    area.userData.eixo = e;
    area.userData.sinal = sinal; // +1 = lado positivo, -1 = lado negativo
    eixoAlvos.push(area);
  }
}

// Origem (0,0,0)
let origemMat = null;
if (CONFIG.origemTamanho > 0) {
  origemMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  cubo.add(new THREE.Mesh(new THREE.SphereGeometry(CONFIG.origemTamanho, 16, 12), origemMat));
}

// ---------- Texto (sprites) ----------
function texturaTexto(texto, cor) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.font = '600 72px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = cor;
  ctx.fillText(texto, 256, 64);
  return new THREE.CanvasTexture(c);
}

function criarTexto(texto, cor, tamanho) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texturaTexto(texto, cor),
    transparent: true,
    depthTest: false,
  }));
  sprite.scale.set(tamanho * 4, tamanho, 1);
  return sprite;
}

const hex = n => '#' + n.toString(16).padStart(6, '0');

if (CONFIG.rotulosEixos) {
  const m = 1.5; // distância da ponta do eixo
  for (const e of eixos) {
    const textos = CONFIG.rotulosPontas[e.coord];
    const pos = criarTexto(textos.positivo, hex(e.cor), CONFIG.rotuloEixoTamanho);
    pos.position.copy(e.dir).multiplyScalar(H + m);
    const neg = criarTexto(textos.negativo, hex(e.cor), CONFIG.rotuloEixoTamanho);
    neg.position.copy(e.dir).multiplyScalar(-(H + m));
    neg.material.opacity = Math.max(CONFIG.eixoNegativoOpacidade, 0.6);
    cubo.add(pos, neg);
  }
}

// ---------- CSV ----------
function parseLinha(linha, sep) {
  const out = [];
  let atual = '', aspas = false;
  for (let i = 0; i < linha.length; i++) {
    const ch = linha[i];
    if (ch === '"') {
      if (aspas && linha[i + 1] === '"') { atual += '"'; i++; }
      else aspas = !aspas;
    } else if (ch === sep && !aspas) {
      out.push(atual); atual = '';
    } else atual += ch;
  }
  out.push(atual);
  return out.map(s => s.trim());
}

function parseCSV(texto) {
  const linhas = texto.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim() !== '');
  if (!linhas.length) return [];
  const sep = (linhas[0].split(';').length > linhas[0].split(',').length) ? ';' : ',';
  const pontos = [];
  for (const linha of linhas) {
    const [nome, x, y, z, link] = parseLinha(linha, sep);
    const nx = parseFloat(String(x).replace(',', '.'));
    const ny = parseFloat(String(y).replace(',', '.'));
    const nz = parseFloat(String(z).replace(',', '.'));
    if ([nx, ny, nz].some(Number.isNaN)) continue; // pula o cabeçalho e linhas inválidas
    pontos.push({ nome, x: nx, y: ny, z: nz, link: link || '' });
  }
  return pontos;
}

// ---------- Pontos ----------
const alvos = [];        // meshes clicáveis
const rotulosNome = [];  // sprites com o nome dos pontos (refeitos ao trocar o tema)
const linhas = [];       // uma linha origem -> ponto para cada ponto
let hover = null;        // ponto sob o mouse
const esferaGeo = new THREE.SphereGeometry(CONFIG.pontoTamanho, 24, 16);
const hitGeo = new THREE.SphereGeometry(CONFIG.pontoTamanho * CONFIG.areaDeCliqueEscala, 8, 6);

function criarPonto(p) {
  const grupo = new THREE.Group();
  grupo.position.set(p.x, p.y, p.z);

  const visivel = new THREE.Mesh(esferaGeo, new THREE.MeshBasicMaterial({ color: CONFIG.pontoCor }));
  const hit = new THREE.Mesh(hitGeo, new THREE.MeshBasicMaterial({ visible: false }));
  hit.userData = { ponto: p, visivel };
  grupo.add(visivel, hit);

  if (CONFIG.mostrarNomesFixos) {
    const t = criarTexto(p.nome, CONFIG.temas[temaAtual].nome, CONFIG.nomeTamanho);
    t.position.set(0, CONFIG.pontoTamanho + CONFIG.nomeTamanho * 0.7, 0);
    t.userData.nome = p.nome;
    grupo.add(t);
    rotulosNome.push(t);
  }

  if (CONFIG.mostrarLinhas) {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(p.x, p.y, p.z),
    ]);
    const linha = new THREE.Line(geo, new THREE.LineBasicMaterial({ transparent: true }));
    estilizarLinha(linha, false);
    cubo.add(linha);
    linhas.push(linha);
    hit.userData.linha = linha;
  }

  cubo.add(grupo);
  alvos.push(hit);
}

function estilizarLinha(linha, ativa) {
  const t = CONFIG.temas[temaAtual];
  linha.material.color.setHex(ativa ? t.linhaHover : t.linha);
  linha.material.opacity = ativa ? CONFIG.linhaHoverOpacidade : CONFIG.linhaOpacidade;
}

// ---------- Tema claro / escuro ----------
const botaoTema = document.getElementById('tema');
const fundoEl = document.getElementById('fundo');
fundoEl.style.backgroundSize = CONFIG.fundoAjuste;
fundoEl.style.opacity = CONFIG.fundoImagemOpacidade;

function aplicarTema(nome) {
  temaAtual = nome;
  const t = CONFIG.temas[nome];
  // Fundo: cor sólida do tema (no CSS) com a imagem do tema por cima, bem transparente
  scene.background = null;
  fundoEl.style.backgroundImage = t.imagem ? `url("${t.imagem}")` : 'none';
  if (origemMat) origemMat.color.setHex(t.origem);
  for (const l of linhas) estilizarLinha(l, !!hover && hover.userData.linha === l);
  for (const r of rotulosNome) {
    r.material.map.dispose();
    r.material.map = texturaTexto(r.userData.nome, t.nome);
    r.material.needsUpdate = true;
  }
  const css = document.documentElement.style;
  css.setProperty('--fundo', hex(t.fundo));
  css.setProperty('--texto', t.texto);
  css.setProperty('--nome', t.nome);
  botaoTema.textContent = nome === 'claro' ? 'Modo escuro' : 'Modo claro';
  try { localStorage.setItem('tema', nome); } catch (e) {}
}

botaoTema.addEventListener('click', () => {
  aplicarTema(temaAtual === 'claro' ? 'escuro' : 'claro');
});
aplicarTema(temaAtual);

// ---------- Carregar dados ----------
async function carregar() {
  try {
    const resp = await fetch(CONFIG.arquivoCSV + '?t=' + Date.now());
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const pontos = parseCSV(await resp.text());
    pontos.forEach(criarPonto);

	const retrato = matchMedia('(max-aspect-ratio: 6/5)');   // tela mais alta que larga (ou quase quadrada)
	const aplicarRetrato = async () => {
	  if (!retrato.matches) return;
	  const { garantirLargura } = await import('./ajuste-retrato.js');
	  garantirLargura({ camera, controls, alvos, CONFIG, H });
	};
	aplicarRetrato();
	retrato.addEventListener('change', aplicarRetrato);
    
    aplicarTema(temaAtual); // aplica as cores do tema aos itens recém-criados
  } catch (e) {
    const el = document.getElementById('erro');
    el.style.display = 'flex';
    el.innerHTML = 'Não foi possível ler <b>' + CONFIG.arquivoCSV + '</b>.<br>' +
      'Se abriu o arquivo direto no navegador (file://), rode um servidor local, por exemplo:<br>' +
      '<code>python -m http.server</code> e acesse http://localhost:8000';
    console.error(e);
  }
}
carregar();

// ---------- Interação ----------
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
const tooltip = document.getElementById('tooltip');
let downX = 0, downY = 0;

function pegar(ev, lista) {
  mouse.set((ev.clientX / innerWidth) * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(lista, false);
  return hits.length ? hits[0].object : null;
}
const pegarAlvo = ev => pegar(ev, alvos);
const pegarEixo = ev => pegar(ev, eixoAlvos);

// Som ao encostar num ponto
const somHover = CONFIG.somHover ? new Audio(CONFIG.somHover) : null;
if (somHover) {
  somHover.volume = CONFIG.somHoverVolume;
  somHover.preload = 'auto';
}
function tocarSomHover() {
  if (!somHover) return;
  somHover.currentTime = 0;
  somHover.play().catch(() => {}); // o navegador bloqueia até o visitante interagir com a página
}

let eixoHover = null; // eixo sob o mouse (ou null)
let ladoHover = 0;    // lado tocado: +1 (positivo) ou -1 (negativo)

// Cor de cada ponto: laranja se está sob o mouse; senão depende do eixo em destaque
function corDoPonto(h) {
  if (h === hover) return CONFIG.pontoCorHover;
  if (eixoHover) {
    const v = h.userData.ponto[eixoHover.coord] * ladoHover; // > 0 = mesmo lado do que foi tocado
    if (v > 0) return eixoHover.cor;
    if (v < 0) return CONFIG.pontoCinza;
  }
  return CONFIG.pontoCor;
}

function atualizarCores() {
  for (const h of alvos) h.userData.visivel.material.color.setHex(corDoPonto(h));
}

function definirHover(alvo) {
  if (alvo === hover) return;
  if (hover) {
    hover.userData.visivel.scale.setScalar(1);
    if (hover.userData.linha) estilizarLinha(hover.userData.linha, false);
  }
  hover = alvo;
  if (hover) {
    hover.userData.visivel.scale.setScalar(CONFIG.pontoHoverEscala);
    if (hover.userData.linha) estilizarLinha(hover.userData.linha, true);
    tocarSomHover();
  }
  atualizarCores();
  renderer.domElement.style.cursor = hover && hover.userData.ponto.link ? 'pointer' : 'grab';
}

function definirEixoHover(eixo, lado = 0) {
  if (eixo === eixoHover && lado === ladoHover) return;
  if (eixoHover) for (const m of eixoHover.visiveis) m.scale.set(1, 1, 1);
  eixoHover = eixo;
  ladoHover = lado;
  if (eixoHover) {
    const k = CONFIG.eixoHoverEscala;
    eixoHover.visiveis[lado === 1 ? 0 : 1].scale.set(k, 1, k); // engrossa só o lado tocado
  }
  atualizarCores();
}

renderer.domElement.addEventListener('pointermove', ev => {
  if (ev.buttons) { tooltip.style.display = 'none'; return; } // arrastando
  const alvo = pegarAlvo(ev);
  definirHover(alvo);
  const areaEixo = alvo ? null : pegarEixo(ev);
  definirEixoHover(
    areaEixo ? areaEixo.userData.eixo : null,
    areaEixo ? areaEixo.userData.sinal : 0
  );
  if (alvo) {
    const p = alvo.userData.ponto;
    tooltip.textContent = `${p.nome}  (${p.x}, ${p.y}, ${p.z})`;
    tooltip.style.left = ev.clientX + 'px';
    tooltip.style.top = ev.clientY + 'px';
    tooltip.style.display = 'block';
  } else {
    tooltip.style.display = 'none';
  }
});

renderer.domElement.addEventListener('pointerdown', ev => { downX = ev.clientX; downY = ev.clientY; });

renderer.domElement.addEventListener('pointerleave', () => {
  definirHover(null);
  definirEixoHover(null);
  tooltip.style.display = 'none';
});

renderer.domElement.addEventListener('pointerup', ev => {
  if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 5) return; // foi arraste, não clique
  const alvo = pegarAlvo(ev);
  if (alvo && alvo.userData.ponto.link) {
    if (CONFIG.abrirEmNovaAba) window.open(alvo.userData.ponto.link, '_blank');
    else window.location.href = alvo.userData.ponto.link;
  }
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  controls.handleResize();
});

// ---------- Loop ----------
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
