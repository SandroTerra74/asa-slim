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
const findings = [];
const sources = {};
for (const [key, file] of Object.entries(files)) {
  const filePath = path.join(sourceRoot, file);
  if (!fs.existsSync(filePath)) { findings.push({ code: 'SOURCE_MISSING', source: key, path: file }); continue; }
  sources[key] = read(file);
}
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
  source_refs: Object.values(files).map((file) => `registry/projects/core_governance/${file}`)
};
fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ status: 'OK', mode: report.mode, result: report.status, summary: report.summary, report: outputPath }));
