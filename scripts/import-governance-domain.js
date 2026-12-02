const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const sourceRoot = path.resolve(root, '..', '..', 'asa-core', 'registry', 'projects', 'core_governance');
const outputPath = path.resolve(process.argv[2] || path.join(root, 'reports', 'import-governance-domain-simulation.json'));
const files = {
  dependencies: 'dependencies.json',
  traceability: 'rastreabilidade-tickets-tasks.json',
  wave_bindings: 'wave_bindings.json'
};
function read(name) { return JSON.parse(fs.readFileSync(path.join(sourceRoot, name), 'utf8').replace(/^\uFEFF/, '')); }
let repairCount = 0;
const cp1252SpecialBytes = new Map([
  ['\u20AC', 0x80], ['\u201A', 0x82], ['\u0192', 0x83], ['\u201E', 0x84],
  ['\u2026', 0x85], ['\u2020', 0x86], ['\u2021', 0x87], ['\u02C6', 0x88],
  ['\u2030', 0x89], ['\u0160', 0x8A], ['\u2039', 0x8B], ['\u0152', 0x8C],
  ['\u017D', 0x8E], ['\u2018', 0x91], ['\u2019', 0x92], ['\u201C', 0x93],
  ['\u201D', 0x94], ['\u2022', 0x95], ['\u2013', 0x96], ['\u2014', 0x97],
  ['\u02DC', 0x98], ['\u2122', 0x99], ['\u0161', 0x9A], ['\u203A', 0x9B],
  ['\u0153', 0x9C], ['\u017E', 0x9E], ['\u0178', 0x9F]
]);
function decodeWindows1252AsUtf8(value) {
  const bytes = Buffer.from([...value].map((character) => {
    const code = character.codePointAt(0);
    return code <= 0xFF ? code : (cp1252SpecialBytes.get(character) ?? 0x3F);
  }));
  return bytes.toString('utf8');
}
function repairText(value) {
  if (typeof value !== 'string' || !/[ÃÂâï¿½�]/.test(value)) return value;
  let repaired = value;
  for (let pass = 0; pass < 2 && /[ÃÂâï¿½�]/.test(repaired); pass += 1) {
    const candidate = decodeWindows1252AsUtf8(repaired);
    if (candidate === repaired) break;
    repaired = candidate;
  }
  if (repaired !== value) repairCount += 1;
  return repaired;
}
function repairSnapshot(value) {
  if (typeof value === 'string') return repairText(value);
  if (Array.isArray(value)) return value.map(repairSnapshot);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, repairSnapshot(item)]));
  return value;
}
const findings = [];
const sources = {};
for (const [key, file] of Object.entries(files)) {
  const filePath = path.join(sourceRoot, file);
  if (!fs.existsSync(filePath)) { findings.push({ code: 'SOURCE_MISSING', source: key, path: file }); continue; }
  sources[key] = read(file);
}
// A segunda aplicação cobre textos que chegaram com três ciclos de corrupção
// de encoding, sem alterar os arquivos-fonte do asa-core.
const repairedSources = repairSnapshot(repairSnapshot(sources));
if (sources.dependencies && !Array.isArray(sources.dependencies.dependencies)) findings.push({ code: 'DEPENDENCIES_ARRAY_REQUIRED' });
if (sources.traceability && !Array.isArray(sources.traceability.items)) findings.push({ code: 'TRACEABILITY_ITEMS_ARRAY_REQUIRED' });
if (sources.wave_bindings && !Array.isArray(sources.wave_bindings.wave_bindings)) findings.push({ code: 'WAVE_BINDINGS_ARRAY_REQUIRED' });
const report = {
  schema: 'asa-slim.import-governance-domain.v1', mode: 'READ_ONLY_SIMULATION', source: sourceRoot,
  target: 'asa-slim', writes_to_asa_core: false, writes_to_slim_storage: false,
  generated_at: new Date().toISOString(), status: findings.length ? 'REQUIRES_REVIEW' : 'READY_FOR_CONTRACT', findings,
  summary: {
    dependencies: sources.dependencies?.dependencies?.length || 0,
    traceability_items: sources.traceability?.items?.length || 0,
    traceability_actions: sources.traceability?.actions?.length || 0,
    wave_bindings: sources.wave_bindings?.wave_bindings?.length || 0,
    finding_count: findings.length
  },
  records: repairedSources,
  presentation: { encoding: 'UTF-8', repaired_mojibake_strings: repairCount, source_unchanged: true },
  source_refs: Object.values(files).map((file) => `registry/projects/core_governance/${file}`)
};
fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ status: 'OK', mode: report.mode, result: report.status, summary: report.summary, report: outputPath }));
