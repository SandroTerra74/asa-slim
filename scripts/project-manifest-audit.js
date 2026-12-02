const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const sourceRoot = path.resolve(root, '..', '..', 'asa-core');
const projectsRoot = path.join(sourceRoot, 'registry', 'projects');
const outputPath = path.resolve(process.argv[2] || path.join(root, 'reports', 'project-manifest-audit.json'));

function readJson(filePath) { return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '')); }
function exists(relativePath) { return Boolean(relativePath) && fs.existsSync(path.join(sourceRoot, relativePath)); }

const records = fs.readdirSync(projectsRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => {
  const directory = entry.name;
  const manifestPath = path.join(projectsRoot, directory, 'manifest.json');
  const findings = [];
  if (directory === 'core_governance') {
    return {
      directory, status: 'GOVERNANCE_DOMAIN', manifest_exists: false,
      special_case: 'GOVERNANCE_DOMAIN',
      checks: { dependencies: fs.existsSync(path.join(projectsRoot, directory, 'dependencies.json')), traceability: fs.existsSync(path.join(projectsRoot, directory, 'rastreabilidade-tickets-tasks.json')), wave_bindings: fs.existsSync(path.join(projectsRoot, directory, 'wave_bindings.json')) },
      findings: [{ code: 'SPECIAL_GOVERNANCE_DOMAIN', recommendation: 'Migrar por contrato próprio de governança; não tratar como project.' }]
    };
  }
  if (directory === 'nova_funcionalidade' && fs.readdirSync(path.join(projectsRoot, directory)).length === 0) {
    return { directory, status: 'NAO_CLASSIFICADO_VAZIO', manifest_exists: false, special_case: 'EMPTY_DIRECTORY', findings: [{ code: 'EMPTY_PROJECT_DIRECTORY', recommendation: 'Manter fora da importação até identificar finalidade histórica.' }] };
  }
  if (!fs.existsSync(manifestPath)) {
    findings.push({ code: 'MANIFEST_MISSING', recommendation: 'Criar ou localizar manifesto antes da migração.' });
    return { directory, status: 'REQUIRES_REVIEW', manifest_exists: false, findings };
  }
  const manifest = readJson(manifestPath);
  const project = manifest.project || {};
  if (manifest.contract !== 'asa-core.project-manifest' || manifest.version !== '1.0.0') findings.push({ code: 'MANIFEST_CONTRACT_REQUIRES_REVIEW' });
  if (!project.id) findings.push({ code: 'PROJECT_ID_MISSING' });
  if (project.id && String(project.id) !== directory) findings.push({ code: 'DIRECTORY_ID_MISMATCH', directory, project_id: project.id });
  if (!project.name) findings.push({ code: 'PROJECT_NAME_MISSING' });
  const tasklistPath = manifest.paths?.tasklist || manifest.tasklist_path;
  if (!tasklistPath) findings.push({ code: 'TASKLIST_PATH_MISSING' });
  else if (!exists(tasklistPath)) findings.push({ code: 'TASKLIST_PATH_INVALID', path: tasklistPath });
  return { directory, status: findings.length ? 'REQUIRES_REVIEW' : 'AUDITED', manifest_exists: true, manifest_path: manifestPath, findings };
});

const report = {
  schema: 'asa-slim.project-manifest-audit.v1', mode: 'READ_ONLY_AUDIT', source: projectsRoot,
  writes_to_asa_core: false, writes_to_slim_storage: false, generated_at: new Date().toISOString(),
  summary: { project_directories: records.length, audited_count: records.filter((item) => item.status === 'AUDITED').length, requires_review_count: records.filter((item) => item.status === 'REQUIRES_REVIEW').length, missing_manifest_count: records.filter((item) => !item.manifest_exists && !item.special_case).length, governance_domain_count: records.filter((item) => item.status === 'GOVERNANCE_DOMAIN').length, empty_unclassified_count: records.filter((item) => item.status === 'NAO_CLASSIFICADO_VAZIO').length },
  records
};
fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ status: 'OK', mode: report.mode, summary: report.summary, report: outputPath }));
