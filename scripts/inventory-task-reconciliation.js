'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');

function readJson(file) { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); }
function countBy(items, key) { return items.reduce((out, item) => { const value = item[key] || 'NULL'; out[value] = (out[value] || 0) + 1; return out; }, {}); }

async function main() {
  const asaRoot = path.resolve(__dirname, '../../../asa-core');
  const projectsRoot = path.join(asaRoot, 'registry', 'projects');
  const source = [];
  for (const entry of fs.readdirSync(projectsRoot, { withFileTypes: true }).filter((item) => item.isDirectory())) {
    const file = path.join(projectsRoot, entry.name, 'tasklist.json');
    if (!fs.existsSync(file)) continue;
    const tasklist = readJson(file);
    for (const task of tasklist.tasks || []) source.push({ ...task, source_project: entry.name, source_file: `registry/projects/${entry.name}/tasklist.json` });
  }
  const globalFile = path.join(asaRoot, 'registry', 'global', 'tarefas_core.json');
  if (fs.existsSync(globalFile)) {
    const global = readJson(globalFile);
    for (const task of global.tasks || []) {
      if (task.projeto === 'core_governance') source.push({ ...task, source_project: 'core_governance', source_scope: 'GLOBAL_SOURCE', source_file: 'registry/global/tarefas_core.json' });
    }
  }
  const store = await new SqliteWasmStore({ dataDir: path.resolve(__dirname, '../data'), fileName: 'asa-slim.sqlite' }).open();
  const target = store.listTasks();
  const sourceIds = source.map((task) => String(task.id));
  const targetIds = target.map((task) => String(task.id));
  const sourceIdSet = new Set(sourceIds);
  const targetIdSet = new Set(targetIds);
  const duplicateSourceIds = [...new Set(sourceIds.filter((id, index) => sourceIds.indexOf(id) !== index))];
  const sourceOnly = [...new Set(sourceIds)].filter((id) => !targetIdSet.has(id));
  const targetOnly = [...new Set(targetIds)].filter((id) => !sourceIdSet.has(id));
  const shared = [...new Set(sourceIds)].filter((id) => targetIdSet.has(id));
  const sourceById = new Map(source.map((task) => [String(task.id), task]));
  const targetById = new Map(target.map((task) => [String(task.id), task]));
  const fieldMismatches = [];
  for (const id of shared) {
    const a = sourceById.get(id); const b = targetById.get(id); const fields = ['projeto', 'status', 'descricao', 'inicio', 'fim'];
    const differences = fields.filter((field) => String(a[field] ?? '') !== String(b[field] ?? ''));
    if (differences.length) fieldMismatches.push({ id, fields: differences, source: Object.fromEntries(differences.map((field) => [field, a[field] ?? null])), target: Object.fromEntries(differences.map((field) => [field, b[field] ?? null])) });
  }
  const report = {
    schema: 'asa-slim.task-reconciliation-inventory', version: '1.0.0', mode: 'READ_ONLY_INVENTORY', persisted: false,
    sources: { asa_core: asaRoot, sqlite: store.filePath, included_global_scope: 'core_governance' },
    summary: { source_count: source.length, source_unique_count: sourceIdSet.size, target_count: target.length, shared_count: shared.length, source_only_count: sourceOnly.length, target_only_count: targetOnly.length, duplicate_source_id_count: duplicateSourceIds.length, field_mismatch_count: fieldMismatches.length },
    distributions: { source_status: countBy(source, 'status'), target_status: countBy(target, 'status'), source_project: countBy(source, 'projeto'), target_project: countBy(target, 'projeto') },
    duplicate_source_ids: duplicateSourceIds,
    source_only_ids: sourceOnly,
    target_only_ids: targetOnly,
    source_records: source,
    field_mismatches: fieldMismatches
  };
  store.close();
  const out = path.resolve(__dirname, '../reports/task-reconciliation-inventory-20261208.json');
  fs.writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  process.stdout.write(`${JSON.stringify({ ...report.summary, report: out }, null, 2)}\n`);
}
main().catch((error) => { console.error(error.stack || error.message); process.exitCode = 1; });
