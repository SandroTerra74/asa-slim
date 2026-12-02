const fs = require('node:fs');
const path = require('node:path');
const { validateProject } = require('../src/contracts/project');

const DEFAULT_ROOT = path.resolve(__dirname, '..', '..', '..', 'asa-core', 'registry', 'projects');

function argument(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

function readJson(filePath) { return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '')); }

function normalize(manifestPath, manifest, projectDir) {
  const source = manifest.project || {};
  return {
    id: source.id || `QUARENTENA:${projectDir}`,
    id_origem: source.id || `manifest:registry/projects/${projectDir}/manifest.json`,
    name: source.name || `Quarentena ${projectDir}`,
    type: source.type || 'DESCONHECIDO',
    status: String(source.status || 'DRAFT').toUpperCase(),
    priority: source.priority ?? null,
    flow_type: source.flow_type ?? null,
    manifest_path: path.relative(path.resolve(DEFAULT_ROOT, '..', '..'), manifestPath).replaceAll(path.sep, '/'),
    tasklist_path: manifest.paths?.tasklist || manifest.tasklist_path || null,
    scope_path: manifest.paths?.scope || null,
    observations: Array.isArray(source.observations) ? source.observations : (Array.isArray(manifest.observations) ? manifest.observations : []),
    origem: 'asa-core.registry.projects.manifest'
  };
}

const projectsRoot = path.resolve(argument('--source', DEFAULT_ROOT));
const reportPath = path.resolve(argument('--report', path.join(__dirname, '..', 'reports', 'import-projects-simulation.json')));
const manifestPaths = fs.readdirSync(projectsRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => path.join(projectsRoot, entry.name, 'manifest.json'))
  .filter((filePath) => fs.existsSync(filePath));

const records = manifestPaths.map((manifestPath) => {
  const manifest = readJson(manifestPath);
  const projectDir = path.basename(path.dirname(manifestPath));
  const record = normalize(manifestPath, manifest, projectDir);
  const findings = [];
  if (manifest.contract !== 'asa-core.project-manifest' || manifest.version !== '1.0.0') findings.push({ code: 'MANIFEST_CONTRACT_REQUIRES_REVIEW' });
  try { validateProject(record); } catch (error) { findings.push({ code: error.message }); }
  record.reconciliacao_status = findings.length ? 'QUARENTENA' : 'NORMALIZADA';
  return { status: findings.length ? 'REQUIRES_REVIEW' : 'READY', source: manifestPath, record, findings };
});

const ids = records.map((entry) => entry.record.id).filter(Boolean);
const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
const report = {
  schema: 'asa-slim.import-projects.v1',
  mode: 'READ_ONLY_SIMULATION',
  source: projectsRoot,
  target: 'asa-slim',
  writes_to_asa_core: false,
  writes_to_slim_storage: false,
  generated_at: new Date().toISOString(),
  summary: {
    source_count: records.length,
    ready_count: records.filter((item) => item.status === 'READY').length,
    requires_review_count: records.filter((item) => item.status === 'REQUIRES_REVIEW').length,
    duplicate_id_count: [...new Set(duplicateIds)].length
  },
  records
};
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ status: 'OK', mode: report.mode, summary: report.summary, report: reportPath }));
