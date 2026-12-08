'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');

async function main() {
  const asaCore = path.resolve(__dirname, '../../../asa-core');
  const statePath = path.join(asaCore, 'registry', 'project-status-state.json');
  const state = JSON.parse(fs.readFileSync(statePath, 'utf8').replace(/^\uFEFF/, ''));
  const store = await new SqliteWasmStore({ dataDir: path.resolve(__dirname, '../data'), fileName: 'asa-slim.sqlite' }).open();
  let imported = 0;
  for (const project of state.projects) {
    store.upsertProjectStatusState({ ...project, origem: 'asa-core-project-status', updated_at: state.updated_at });
    const historyId = `migration-20261208-${project.project_id}`;
    if (!store.listProjectStatusHistory(project.project_id).some((event) => event.id === historyId)) {
      store.insertProjectStatusHistory({
        id: historyId,
        project_id: project.project_id,
        event: project.last_event || 'MIGRATION_IMPORTED_UNRESOLVED',
        status_from: null,
        status_to: project.status,
        administrative_status_from: null,
        administrative_status_to: project.administrative_status,
        effective_at: project.last_transition_at || state.updated_at,
        actor: 'migration-20261208',
        rationale: project.administrative_reason || 'Preservação da fonte canônica sem inferência.',
        operation_id: 'migration-project-status-20261208',
        source_ref: state.migration?.source_preview || 'asa-core/registry/project-status-state.json'
      });
    }
    imported += 1;
  }
  const result = { schema: 'asa-slim.project-status-sqlite-import-receipt', version: '1.0.0', persisted: true, imported, state_rows: store.listProjectStatusStates().length, history_rows: state.projects.reduce((total, project) => total + store.listProjectStatusHistory(project.project_id).length, 0), database: store.filePath };
  store.close();
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

main().catch((error) => { console.error(error.stack || error.message); process.exitCode = 1; });
