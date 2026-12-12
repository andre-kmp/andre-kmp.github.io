// ===== Configuração: ajuste os caminhos se mudar a estrutura de pastas =====
const CFG = {
  shapefile: 'data/tupa.zip',      // zip com .shp, .dbf, .shx e .prj
  planilha:  'data/membros.csv',   // aceita .csv ou .xlsx
  fotos:     'images/pictures/',
  centro:    [-21.9345, -50.5135],
  cidade:    'Tupã',
  novosAPartirDe: 2025,             // ← DATA DE CORTE: quem entrou neste ano ou depois conta como membro novo
  emailNominatim: ''                // opcional: seu e-mail, identifica o uso no OpenStreetMap
};

const $ = id => document.getElementById(id);
const aviso = t => $('aviso').textContent = t;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const semAcento = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

let membros = [], cabecalho = [], alterado = false, soNovos = false;
const anoDesde = m => +(String(m.desde).match(/\d{4}/) || [0])[0];
const ehNovo = m => !m._vol && anoDesde(m) >= CFG.novosAPartirDe;

// ===== Mapa =====
const map = L.map('map').setView(CFG.centro, 14);
const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  {maxZoom: 19, attribution: '© OpenStreetMap'}).addTo(map);
const controle = L.control.layers({'OpenStreetMap': osm}, {}).addTo(map);
const camadaMembros = L.layerGroup().addTo(map);
controle.addOverlay(camadaMembros, 'Membros');

async function carregarShapefile() {
  try {
    const geo = await shp(CFG.shapefile);
    const camada = L.geoJSON(geo, {style: {color: '#5b6770', weight: 1, fillOpacity: 0.04}}).addTo(map);
    controle.addOverlay(camada, 'Shapefile de Tupã');
    camada.bringToBack();
    map.fitBounds(camada.getBounds());
    return true;
  } catch (e) {
    console.warn('Shapefile:', e);
    return false;
  }
}

// ===== Planilha =====
async function carregarPlanilha() {
  const resp = await fetch(CFG.planilha);
  if (!resp.ok) throw new Error('Planilha não encontrada em ' + CFG.planilha);
  const wb = CFG.planilha.endsWith('.csv')
    ? XLSX.read(await resp.text(), {type: 'string', raw: true})
    : XLSX.read(await resp.arrayBuffer(), {type: 'array'});
  const ws = wb.Sheets[wb.SheetNames[0]];
  cabecalho = XLSX.utils.sheet_to_json(ws, {header: 1})[0].map(String);
  for (const c of ['lat', 'lon', 'missionario_ref', 'geo_status', 'geo_endereco', 'ultima_visita']) if (!cabecalho.includes(c)) cabecalho.push(c);
  membros = XLSX.utils.sheet_to_json(ws, {defval: '', raw: false}).map(m => ({
    ...m,
    id: String(m.id).trim(),
    missionario_ref: String(m.missionario_ref ?? '').trim(),
    _vol: semAcento(m.categoria).startsWith('missio'),
    _ll: [parseFloat(String(m.lat).replace(',', '.')), parseFloat(String(m.lon).replace(',', '.'))]
  }));
}

const missionarios = () => membros.filter(m => m._vol && !isNaN(m._ll[0]));
const volPorId = id => missionarios().find(v => v.id === id);
const distancia = (a, b) => map.distance(a._ll, b._ll); // metros (haversine)

function maisProximo(f) {
  let melhor = null, d = Infinity;
  for (const v of missionarios()) { const x = distancia(f, v); if (x < d) { d = x; melhor = v; } }
  return melhor;
}

// todos=false: só preenche quem está vazio ou com referência inválida (respeita edição manual)
function atribuir(todos) {
  let n = 0;
  for (const m of membros) {
    if (m._vol || isNaN(m._ll[0])) continue;
    if (todos || !volPorId(m.missionario_ref)) {
      const v = maisProximo(m);
      if (v && v.id !== m.missionario_ref) { m.missionario_ref = v.id; n++; }
    }
  }
  if (n) marcarAlterado();
  return n;
}

function marcarAlterado() { alterado = true; $('btnBaixar').disabled = false; }

function corDe(m) {
  if (m._vol) return m.cor || '#888';
  const v = volPorId(m.missionario_ref);
  return v ? (v.cor || '#888') : '#bbb';
}

// ===== Desenho =====
function avatar(nome, cor) {
  const ini = String(nome).split(/\s+/).map(p => p[0] || '').slice(0, 2).join('').toUpperCase();
  return 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${cor}"/>` +
    `<text x="32" y="41" font-size="24" text-anchor="middle" fill="#fff" font-family="sans-serif">${esc(ini)}</text></svg>`);
}

// Aceita dd/mm/aaaa (como se digita no Excel) ou aaaa-mm-dd
function ultimaVisita(m) {
  const t = String(m.ultima_visita ?? '').trim();
  if (!t) return 'nenhuma registrada';
  let d = null, x;
  if ((x = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/))) d = new Date(+(x[3].length === 2 ? '20' + x[3] : x[3]), x[2] - 1, +x[1]);
  else if ((x = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) d = new Date(+x[1], x[2] - 1, +x[3]);
  if (!d || isNaN(d)) return esc(t); // formato desconhecido: mostra como está
  const dias = Math.round((new Date().setHours(0, 0, 0, 0) - d) / 864e5);
  const quando = dias < 0 ? 'data futura' : dias === 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${dias} dias`;
  return `${d.toLocaleDateString('pt-BR')} (${quando})`;
}

function conteudoPopup(m) {
  const el = document.createElement('div');
  el.className = 'card';
  const v = volPorId(m.missionario_ref);
  const extra = m._vol
    ? `<p>Cuidando de ${membros.filter(x => !x._vol && x.missionario_ref === m.id).length} membros</p>`
    : `<p>Missionário: <select>${missionarios().map(o =>
        `<option value="${esc(o.id)}" ${o.id === m.missionario_ref ? 'selected' : ''}>${esc(o.nome)}</option>`).join('')}</select></p>
       ${v ? `<p>Distância: ${Math.round(distancia(m, v))} m</p>` : ''}
       <p>Última visita: ${ultimaVisita(m)}</p>`;
  el.innerHTML = `<img alt=""><div>
    <h3>${esc(m.nome)}</h3>
    <p><b>${m._vol ? 'Missionário' : 'Membro regular'}</b> desde ${esc(m.desde)}</p>
    <p>${esc(m.endereco)}, ${esc(m.numero)} – ${esc(m.bairro)}</p>
    <p>${esc(m.telefone)}</p>${extra}</div>`;
  const img = el.querySelector('img');
  img.onerror = () => { img.onerror = null; img.src = avatar(m.nome, corDe(m)); };
  img.src = m.foto ? CFG.fotos + m.foto : avatar(m.nome, corDe(m));
  const sel = el.querySelector('select');
  if (sel) sel.onchange = () => { m.missionario_ref = sel.value; marcarAlterado(); desenhar(); };
  return el;
}

function desenhar() {
  camadaMembros.clearLayers();
  const ordem = [...membros].sort((a, b) => a._vol - b._vol); // missionários por cima
  for (const m of ordem) {
    if (isNaN(m._ll[0]) || (soNovos && !m._vol && !ehNovo(m))) continue;
    L.circleMarker(m._ll, {
      radius: m._vol ? 11 : 7, color: m._vol ? '#1b1b1b' : '#fff', weight: m._vol ? 3 : 1.5,
      fillColor: corDe(m), fillOpacity: 0.92
    }).bindPopup(() => conteudoPopup(m)).bindTooltip(m.nome).addTo(camadaMembros);
  }
  legenda.atualizar();
}

const legenda = L.control({position: 'bottomright'});
legenda.onAdd = () => (legenda.div = L.DomUtil.create('div', 'legenda'));
legenda.atualizar = () => {
  legenda.div.innerHTML = '<b>Missionários</b><br>' + missionarios().map(v =>
    `<span class="dot" style="background:${esc(v.cor)}"></span>${esc(v.nome)} ` +
    `(${membros.filter(x => !x._vol && x.missionario_ref === v.id).length})`).join('<br>');
};
legenda.addTo(map);

// ===== Botões =====
$('btnRecalc').onclick = () => {
  if (!confirm('Recalcular apaga as atribuições manuais e liga cada regular ao missionário mais próximo. Continuar?')) return;
  const n = atribuir(true);
  map.closePopup(); desenhar();
  aviso(n ? `${n} regular(es) mudaram de missionário. Baixe a planilha para salvar.` : 'Nenhuma mudança: todos já estão com o missionário mais próximo.');
};

$('btnBaixar').onclick = () => {
  const linhas = membros.map(m => Object.fromEntries(cabecalho.map(c => [c, m[c] ?? ''])));
  const csv = XLSX.utils.sheet_to_csv(XLSX.utils.json_to_sheet(linhas, {header: cabecalho}));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], {type: 'text/csv;charset=utf-8'}));
  a.download = 'membros.csv';
  a.click();
};

// ===== Filtro de membros novos =====
const rotuloNovos = () => soNovos ? 'Mostrar todos' : `Só novos (desde ${CFG.novosAPartirDe})`;
$('btnNovos').textContent = rotuloNovos();
$('btnNovos').onclick = () => {
  soNovos = !soNovos;
  $('btnNovos').classList.toggle('pri', soNovos);
  $('btnNovos').textContent = rotuloNovos();
  map.closePopup(); desenhar();
};

// ===== Geocodificação (OpenStreetMap / Nominatim) =====
// Regras de uso do Nominatim: no máximo 1 consulta por segundo e resultados guardados (na planilha).
const espera = ms => new Promise(r => setTimeout(r, ms));
const NAO_SERVE = ['city', 'town', 'village', 'municipality', 'county', 'state', 'country', 'region'];

async function nominatim(params) {
  const url = new URL('https://nominatim.openstreetmap.org/search');
  const extra = CFG.emailNominatim ? {email: CFG.emailNominatim} : {};
  Object.entries({...params, ...extra, format: 'jsonv2', limit: 1, addressdetails: 1, countrycodes: 'br'})
    .forEach(([k, v]) => url.searchParams.set(k, v));
  const [resp] = await Promise.all([fetch(url), espera(1100)]); // garante o intervalo de 1 s
  if (!resp.ok) throw new Error('Nominatim respondeu ' + resp.status);
  const r = (await resp.json())[0];
  return r && !NAO_SERVE.includes(r.addresstype) ? r : null; // descarta "achou só a cidade"
}

// geo_endereco guarda o endereço que gerou as coordenadas; se o endereço mudar, geocodifica de novo
const endTexto = m => `${String(m.endereco).trim()}, ${String(m.numero).trim()}`;
const precisaGeo = m => String(m.endereco).trim() !== '' &&
  (isNaN(m._ll[0]) || (String(m.geo_endereco ?? '').trim() !== '' && m.geo_endereco !== endTexto(m)));

async function geocodificar() {
  const pend = membros.filter(precisaGeo);
  if (!pend.length) return aviso('Todos os membros com endereço já têm coordenadas.');
  if (!confirm(`Geocodificar ${pend.length} endereço(s)? Leva cerca de ${Math.ceil(pend.length * 1.2 / 60)} min. Deixe esta aba aberta até terminar.`)) return;
  $('btnGeo').disabled = $('btnRecalc').disabled = true;
  const cont = {'ok': 0, 'aproximado': 0, 'não encontrado': 0};
  for (const [i, m] of pend.entries()) {
    aviso(`Geocodificando ${i + 1}/${pend.length}: ${m.nome}…`);
    let r = null, status = 'não encontrado';
    try {
      r = await nominatim({street: `${m.numero} ${m.endereco}`.trim(), city: CFG.cidade, state: 'São Paulo'});
      if (r) status = r.address?.house_number ? 'ok' : 'aproximado';
      else if ((r = await nominatim({q: `${m.endereco}, ${CFG.cidade}, SP`}))) status = 'aproximado';
    } catch (e) { console.warn(m.nome, e); }
    m.geo_status = status; cont[status]++;
    if (r) { m.lat = (+r.lat).toFixed(6); m.lon = (+r.lon).toFixed(6); m._ll = [+m.lat, +m.lon]; }
    else { m.lat = m.lon = ''; m._ll = [NaN, NaN]; } // não deixa a bolinha no endereço antigo
    m.geo_endereco = endTexto(m);
    if (i % 10 === 9) desenhar(); // mostra o progresso no mapa
  }
  marcarAlterado(); atribuir(false); desenhar();
  $('btnGeo').disabled = $('btnRecalc').disabled = false;
  $('btnGeo').hidden = !membros.some(precisaGeo);
  aviso(`Concluído: ${cont.ok} exatos, ${cont.aproximado} aproximados, ${cont['não encontrado']} não encontrados. Baixe a planilha para salvar.`);
}
$('btnGeo').onclick = geocodificar;

// ===== Início =====
(async () => {
  const temShape = await carregarShapefile();
  try {
    await carregarPlanilha();
  } catch (e) { aviso(e.message); return; }
  const n = atribuir(false);
  desenhar();
  if (!temShape) {
    const pts = membros.filter(m => !isNaN(m._ll[0])).map(m => m._ll);
    if (pts.length) map.fitBounds(pts, {padding: [30, 30]});
  }
  const semCoord = membros.filter(precisaGeo).length;
  $('btnGeo').hidden = !semCoord;
  const novos = membros.filter(ehNovo).length;
  aviso(`${membros.length} membros, ${novos} novos (desde ${CFG.novosAPartirDe}), ${missionarios().length} missionários.` +
    (semCoord ? ` ${semCoord} sem coordenadas ou com endereço alterado — use "Geocodificar endereços".` : '') +
    (n ? ` ${n} atribuição(ões) calculada(s) agora — baixe a planilha para salvar.` : '') +
    (temShape ? '' : ` Shapefile não encontrado em ${CFG.shapefile}.`));
})();
