// In-memory, presentation-only measurements. No clock, browser inspection or I/O.
// elapsed is the observed frame interval in seconds; all *Ms values are CPU time.
const CAPACITY = 180;
const CPU_FIELDS = ['cpuMs', 'simulationMs', 'meshMs', 'drawMs', 'uiMs'];
const COUNT_FIELDS = ['staticTriangles', 'dynamicTriangles', 'residents'];
const STORED_FIELDS = [...CPU_FIELDS, ...COUNT_FIELDS];
const METRICS = ['fps', 'elapsedMs', ...CPU_FIELDS];

function isDuration(value) {
  return typeof value === 'number' && Number.isFinite(value)
    && value >= 0 && value <= Number.MAX_SAFE_INTEGER;
}

function distribution(values) {
  if (!values.length) return {median: null, p95: null};
  values.sort((a, b) => a - b);
  const middle = Math.floor(values.length / 2);
  return {
    median: values.length % 2 ? values[middle] : values[middle - 1] / 2 + values[middle] / 2,
    // Nearest-rank percentile, including for short windows.
    p95: values[Math.ceil(values.length * .95) - 1],
  };
}

function summarize(samples) {
  const result = {samples: samples.length};
  for (const metric of METRICS) {
    result[metric] = distribution(samples.map(sample => metric === 'fps'
      ? 1 / sample.elapsed : metric === 'elapsedMs' ? sample.elapsed * 1000 : sample[metric]));
  }
  return result;
}

function number(value) {
  return value.toLocaleString('fr-FR', {maximumFractionDigits: 0});
}

function pair(stats) {
  if (stats.median === null) return 'n/d';
  return `${stats.median.toFixed(1).replace('.', ',')}/${stats.p95.toFixed(1).replace('.', ',')}`;
}

/**
 * Records only explicitly supplied scalar measurements in a bounded rolling window.
 * record() returns false without changing the window for inactive or invalid input.
 * snapshot() computes statistics on demand and never exposes retained samples.
 * drawMs measures CPU-side drawing/submission, not asynchronous GPU execution.
 */
export function createRenderDiagnostics() {
  const buffer = new Array(CAPACITY);
  let next = 0, size = 0;

  function record(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return false;
    const {active = true, elapsed, moving, indoors, width, height, webgl} = input;
    if (active !== true || !isDuration(elapsed) || elapsed <= 0
      || elapsed > Number.MAX_SAFE_INTEGER / 1000 || !Number.isFinite(1 / elapsed)) return false;
    if ([moving, indoors, webgl].some(value => typeof value !== 'boolean')) return false;
    if (![width, height].every(value => Number.isSafeInteger(value) && value > 0)
      || !Number.isSafeInteger(width * height)) return false;
    if (!CPU_FIELDS.every(field => isDuration(input[field]))) return false;
    if (!COUNT_FIELDS.every(field => Number.isSafeInteger(input[field]) && input[field] >= 0)) return false;

    // Whitelist scalars: caller objects, extra fields and identifiers are not retained.
    const sample = {elapsed, moving, indoors, width, height, webgl};
    for (const field of STORED_FIELDS) sample[field] = input[field];
    buffer[next] = sample;
    next = (next + 1) % CAPACITY;
    size = Math.min(size + 1, CAPACITY);
    return true;
  }

  function snapshot() {
    const samples = [];
    for (let i = 0; i < size; i++) samples.push(buffer[(next - size + i + CAPACITY) % CAPACITY]);
    const latest = samples.at(-1);
    const context = latest ? {
      webgl: latest.webgl,
      indoors: latest.indoors,
      width: latest.width,
      height: latest.height,
      pixels: latest.width * latest.height,
      staticTriangles: latest.staticTriangles,
      dynamicTriangles: latest.dynamicTriangles,
      residents: latest.residents,
    } : null;
    return {
      capacity: CAPACITY,
      samples: size,
      elapsedSeconds: samples.reduce((total, sample) => total + sample.elapsed, 0),
      context,
      overall: summarize(samples),
      moving: summarize(samples.filter(sample => sample.moving)),
      stationary: summarize(samples.filter(sample => !sample.moving)),
    };
  }

  function formatReport() {
    const data = snapshot();
    if (!data.samples) return `Diagnostic de rendu : aucune image active mesurée (0/${CAPACITY}).\nMesures locales de cadence et CPU, pas de temps GPU.`;
    const {context: c, overall, moving, stationary} = data;
    const motionLine = (label, stats) => `${label} (${stats.samples} images) : ${pair(stats.fps)} images/s ; CPU ${pair(stats.cpuMs)} ms`;
    return [
      `Diagnostic de rendu : ${data.samples}/${CAPACITY} dernières images de promenade (hors menus) ; médiane/p95.`,
      `Dernière image : ${c.webgl ? 'WebGL' : 'compatibilité'} ; ${c.indoors ? 'intérieur' : 'extérieur'} ; ${number(c.width)} × ${number(c.height)} = ${number(c.pixels)} pixels.`,
      `Géométrie de cette image : ${number(c.staticTriangles)} triangles fixes + ${number(c.dynamicTriangles)} mobiles ; ${number(c.residents)} habitants dans la scène avant filtrage visuel.`,
      motionLine('Ensemble', overall),
      motionLine('En mouvement', moving),
      motionLine('Immobile', stationary),
      `CPU (ms) : simulation ${pair(overall.simulationMs)} ; présentation/maillage/envoi ${pair(overall.meshMs)} ; dessin/envoi ${pair(overall.drawMs)} ; reste (UI/entrées/effets) ${pair(overall.uiMs)}.`,
      'WebGL : soumission CPU uniquement, pas le temps d’exécution GPU. Cadence observée. Diagnostic local à partager par copie si vous le souhaitez.',
    ].join('\n');
  }

  return {record, snapshot, formatReport};
}
