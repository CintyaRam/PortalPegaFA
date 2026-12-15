// Lee la planilla de Drive publicada en la web y la convierte en los mismos datos que tenía ofertas.json.
// Si la planilla no responde, la página usa ofertas.json como respaldo.

// Links CSV de cada pestaña de la planilla de Drive
// La planilla tiene que estar compartida como "Cualquier persona con el enlace puede ver".
const ID_PLANILLA = '1J3UIFhZ2Aw5zJjGRMX2CgA2TjgCgpl9FcCEMe-2Ntc8';
const pestana = nombre => `https://docs.google.com/spreadsheets/d/${ID_PLANILLA}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(nombre)}`;
const PLANILLA = {
  ofertas: pestana('Ofertas'),
  recursos: pestana('Portales y recursos'),
  links: pestana('Links sin detalle'),
};

// Regiones de norte a sur, con palabras que aparecen en "Lugar" o "Institución"
const REGIONES = [
  ['Arica y Parinacota', ['arica', 'parinacota']],
  ['Tarapacá', ['tarapaca', 'iquique', 'alto hospicio', 'pozo almonte', 'tamarugal']],
  ['Antofagasta', ['antofagasta', 'calama', 'chuquicamata', 'taltal']],
  ['Atacama', ['atacama', 'copiapo', 'vallenar', 'huasco']],
  ['Coquimbo', ['coquimbo', 'la serena', 'ovalle']],
  ['Valparaíso', ['valparaiso', 'vina del mar', 'el tabo', 'san antonio', 'quilpue', 'putaendo', 'los andes', 'calle larga', 'maitencillo', 'puchuncavi', 'zapallar']],
  ['Metropolitana', ['santiago', ' rm', 'rm,', 'metropolitana', 'providencia', 'vitacura', 'pudahuel',
    'puente alto', 'cerrillos', 'tiltil', 'chicureo', 'lo barnechea', 'nunoa',
    'la granja', 'lampa', 'mapocho', 'cerro navia', 'quilicura', 'recoleta', 'quinta normal',
    'san bernardo', 'pirque', 'el bosque', 'la pintana', 'huechuraba', 'talagante', 'penaflor', 'las condes', 'maipu', 'la florida']],
  ["O'Higgins", ["o'higgins", 'ohiggins', 'rancagua', 'pichilemu', 'malloa']],
  ['Maule', ['maule', 'talca', 'curico', 'linares', 'curepto']],
  ['Ñuble', ['nuble', 'chillan', 'san carlos']],
  ['Biobío', ['biobio', 'concepcion', 'los angeles', 'talcahuano', 'quilaco', 'santa barbara', 'mulchen']],
  ['La Araucanía', ['araucania', 'temuco', 'lautaro', 'villarrica', 'angol']],
  ['Los Ríos', ['los rios', 'valdivia', 'huilo', 'panguipulli', 'neltume']],
  ['Los Lagos', ['los lagos', 'puerto montt', 'pargua', 'ancud', 'chiloe', 'llanquihue', 'osorno', 'calbuco', 'maullin', 'puerto varas', 'chonchi']],
  ['Aysén', ['aysen', 'coyhaique', 'tortel']],
  ['Magallanes', ['magallanes', 'punta arenas', 'rio verde', 'natales']],
];

const sinTildes = t => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function adivinarRegiones(...textos) {
  let junto = ' ' + sinTildes(textos.filter(Boolean).join(' ')) + ' ';
  // San Pedro de Atacama queda en Antofagasta, no en la región de Atacama
  junto = junto.replace(/san pedro de atacama/g, 'san pedro antofagasta');
  return REGIONES.filter(([, claves]) => claves.some(c => junto.includes(c))).map(([nombre]) => nombre);
}

// Lee CSV respetando comillas, comas y saltos de línea dentro de una celda
function leerCSV(texto) {
  const filas = []; let fila = []; let celda = ''; let comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) {
      if (c === '"' && texto[i + 1] === '"') { celda += '"'; i++; }
      else if (c === '"') comillas = false;
      else celda += c;
    } else if (c === '"') comillas = true;
    else if (c === ',') { fila.push(celda); celda = ''; }
    else if (c === '\n') { fila.push(celda); filas.push(fila); fila = []; celda = ''; }
    else if (c !== '\r') celda += c;
  }
  if (celda || fila.length) { fila.push(celda); filas.push(fila); }
  return filas;
}

// Convierte fechas como 04-12-2026, 4/12/2026 o 2026-12-04 a 2026-12-04
function aISO(t) {
  t = String(t ?? '').trim();
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = t.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/);
  if (m) {
    const y = m[3].length === 2 ? '20' + m[3] : m[3];
    return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  return '';
}

async function hoja(url) {
  if (!url) return [];
  const r = await fetch(url, { cache: 'no-store' });
  if (!r.ok) throw new Error('planilla ' + r.status);
  const texto = await r.text();
  if (/^\s*</.test(texto)) throw new Error('la planilla no devolvió CSV');
  const [enc = [], ...resto] = leerCSV(texto);
  const cab = enc.map(h => h.trim());
  return resto
    .filter(f => f.some(v => v.trim()))
    .map(f => Object.fromEntries(cab.map((h, i) => [h, (f[i] ?? '').trim()])));
}

// Fecha de la última edición: la escribe un script de la planilla en la pestaña "Actualizado", celda B1
async function fechaPlanilla() {
  try {
    const r = await fetch(pestana('Actualizado') + '&headers=0&range=B1', { cache: 'no-store' });
    const t = (await r.text()).replace(/"/g, '').trim();
    const m = t.match(/^(\d{4}-\d{2}-\d{2}) (\d{1,2}:\d{2})/);
    return m ? `${m[1]} ${m[2].padStart(5, '0')}` : '';
  } catch { return ''; }
}

async function cargarPlanilla() {
  if (!PLANILLA.ofertas) throw new Error('falta el link de la planilla');
  const [ofertas, recursos, links, actualizado] = await Promise.all([hoja(PLANILLA.ofertas), hoja(PLANILLA.recursos), hoja(PLANILLA.links), fechaPlanilla()]);
  return {
    enVivo: true,
    actualizado,
    ofertas: ofertas.filter(f => f['Cargo']).map(f => ({
      cierre: aISO(f['Cierre']),
      area: f['Área'] || 'Otros',
      cargo: f['Cargo'],
      institucion: f['Institución / empresa'] || '',
      lugar: f['Lugar'] || '',
      renta: f['Renta'] || '',
      jornada: f['Jornada / contrato'] || '',
      requisitos: f['Requisitos clave'] || '',
      postular: f['Cómo postular'] || '',
      publicado: aISO(f['Publicado']),
      regiones: adivinarRegiones(f['Lugar'], f['Institución / empresa']),
    })),
    recursos: recursos.map(f => ({ tipo: f['Tipo'] || '', que: f['Qué es'] || '', link: f['Link / contacto'] || '' })),
    links: links.map(f => ({ publicado: aISO(f['Publicado']), link: f['Link'] || '', pista: f['Pista que venía en el mensaje'] || '' })),
  };
}
