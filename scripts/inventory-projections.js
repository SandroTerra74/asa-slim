const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const asaCore = path.resolve(root, '..', '..', 'asa-core');
const outputPath = path.resolve(process.argv[2] || path.join(root, 'reports', 'projection-inventory-20261201.json'));

const sources = [
  { id: 'projection.kanban', name: 'Kanban', source_paths: ['dev-desk/dev-docs/kanban.html', 'registry/master_tasklist.json', 'registry/time_tracking.json', 'registry/project_notes.json'], consumers: ['operator web UI'], mutability: 'DERIVED_READ_MODEL' },
  { id: 'projection.daily', name: 'Daily', source_paths: ['scripts/render-daily.ps1', 'dev-desk/dev-docs/Daily_Federated.md', 'registry/master_tasklist.json', 'registry/project_notes.json', 'registry/time_tracking.json', 'governance/config/daily-planner.json'], consumers: ['operator daily briefing', 'Daily_Federated.md'], mutability: 'DERIVED_DOCUMENT' },
  { id: 'projection.ki-viewer', name: 'KI Viewer', source_paths: ['dev-desk/dev-docs/ki_viewer.html', 'registry/master_tasklist.json', 'registry/time_tracking.json', 'registry/session-state.json'], consumers: ['analytical viewer', 'operator task controls'], mutability: 'DERIVED_READ_MODEL' },
  { id: 'projection.reports', name: 'Reports', source_paths: ['scripts/export-time-by-project.ps1', 'registry/time_tracking.json', 'registry/master_tasklist.json'], consumers: ['hours and governance reports'], mutability: 'DERIVED_REPORT'
  }
];

const report = {
  schema: 'asa-slim.projection-inventory.v1',
  mode: 'READ_ONLY_INVENTORY',
  generated_at: new Date().toISOString(),
  source_root: asaCore,
  writes_to_asa_core: false,
  writes_to_slim_storage: false,
  rule: 'Projections are derived views; they never become the primary source of operational state.',
  projections: sources.map((item) => ({ ...item, source_status: item.source_paths.map((relative) => ({ path: relative, exists: fs.existsSync(path.join(asaCore, relative)) })) }))
};
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ status: 'OK', mode: report.mode, projection_count: report.projections.length, report: outputPath }));
