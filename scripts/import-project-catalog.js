'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');

function readJson(file) { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); }
function value(obj, key, fallback = null) { return obj && obj[key] !== undefined ? obj[key] : fallback; }

async function main() {
  const asaRoot = path.resolve(__dirname, '../../../asa-core');
  const projectsRoot = path.join(asaRoot, 'registry', 'projects');
  const dirs = fs.readdirSync(projectsRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  const store = await new SqliteWasmStore({ dataDir: path.resolve(__dirname, '../data'), fileName: 'asa-slim.sqlite' }).open();
  let imported = 0;
  let quarantined = 0;
  for (const entry of dirs) {
    const projectId = entry.name;
    const projectRoot = path.join(projectsRoot, projectId);
    const manifestPath = path.join(projectRoot, 'manifest.json');
    const tasklistPath = path.join(projectRoot, 'tasklist.json');
    const hasManifest = fs.existsSync(manifestPath);
    const hasTasklist = fs.existsSync(tasklistPath);
    const manifest = hasManifest ? readJson(manifestPath) : {};
    const source = manifest.project || {};
    const paths = manifest.paths || {};
    const findings = [];
    if (!hasManifest) findings.push('MANIFEST_NOT_FOUND');
    if (!hasTasklist) findings.push('TASKLIST_NOT_FOUND');
    const record = {
      id: projectId,
      id_origem: `asa-core:registry/projects/${projectId}`,
      name: value(source, 'name', projectId),
      type: value(source, 'type', 'DESCONHECIDO'),
      status: String(value(source, 'status', 'DRAFT')).toUpperCase(),
      priority: value(source, 'priority'),
      flow_type: value(source, 'flow_type'),
      manifest_path: `registry/projects/${projectId}/manifest.json`,
      tasklist_path: value(paths, 'tasklist', `registry/projects/${projectId}/tasklist.json`),
      scope_path: value(paths, 'scope'),
      observations: [...(Array.isArray(source.observations) ? source.observations : []), ...(findings.length ? [{ code: 'SOURCE_GAP', findings }] : []), { source_manifest_status: value(manifest, 'status') }],
      reconciliacao_status: findings.length ? 'QUARENTENA' : 'NORMALIZADA',
      origem: 'asa-core.registry.projects.catalog-migration'
    };
    store.upsertProject(record);
    imported += 1;
    if (findings.length) quarantined += 1;
  }
  const result = { schema: 'asa-slim.project-catalog-import-receipt', version: '1.0.0', persisted: true, imported, quarantined, total_catalog_rows: store.listProjects().length, database: store.filePath };
  fs.writeFileSync(path.resolve(__dirname, '../reports/project-catalog-import-20261208-receipt.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  store.close();
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}
main().catch((error) => { console.error(error.stack || error.message); process.exitCode = 1; });
