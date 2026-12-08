const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');
const { KanbanProjection } = require('../src/projections/kanban/kanban-query');
const { DailyProjection } = require('../src/projections/daily/daily-query');
const { KiViewerProjection } = require('../src/projections/ki-viewer/ki-viewer-query');
const { ReportsProjection } = require('../src/projections/reports/reports-query');

const root = path.resolve(__dirname, '..');
const date = process.argv[2] || '2026-12-01';
const outputPath = path.join(root, 'reports', 'projections-integration-gate-20261201.json');

function writeJson(filePath, value) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8'); }

async function main() {
  const store = await new SqliteWasmStore({ persistOnOpen: false }).open();
  try {
    const kanban = new KanbanProjection(store).query({ limit: 1000 });
    const daily = new DailyProjection(store).query({ date, limit: 1000 });
    const kiViewer = new KiViewerProjection(store).query({ limit: 1000 });
    const reports = new ReportsProjection(store).query({ limit: 1000 });
    const session = store.getSession('SESSION-CURRENT');
    const activeBlocks = store.listTimeBlocks().filter((block) => block.status === 'EM_ANDAMENTO');
    const checks = [
      { id: 'COMMON_TASK_COUNT', pass: kanban.diagnostics.source_counts.tasks === daily.diagnostics.source_counts.tasks && daily.diagnostics.source_counts.tasks === kiViewer.summary.tasks && kiViewer.summary.tasks === reports.summary.tasks },
      { id: 'COMMON_TIME_BLOCK_COUNT', pass: kanban.diagnostics.source_counts.time_blocks === daily.diagnostics.source_counts.time_blocks && daily.diagnostics.source_counts.time_blocks === kiViewer.diagnostics.source_counts.time_blocks },
      { id: 'SESSION_PRESENT', pass: Boolean(session && kiViewer.session) },
      { id: 'SESSION_ACTIVE_TASK_ALIGNED', pass: Boolean(session && activeBlocks.length && activeBlocks.every((block) => block.task_id === session.task_ativa)) },
      { id: 'REPORT_TOTAL_BLOCKS', pass: reports.summary.total_blocks === store.listTimeBlocks().length },
      { id: 'NO_KI_VIEWER_ISSUES', pass: kiViewer.diagnostics.issues.length === 0 }
    ];
    const report = {
      schema: 'asa-slim.projections-integration-gate.v1', gate: 'PROJECTIONS_INTEGRATION', mode: 'READ_ONLY_VALIDATION', generated_at: new Date().toISOString(), date,
      writes_to_asa_core: false, writes_to_slim_storage: false,
      status: checks.every((check) => check.pass) ? 'APPROVED' : 'REQUIRES_REVIEW', checks,
      sources: { kanban, daily, ki_viewer: kiViewer, reports },
      active_context: { session, active_blocks: activeBlocks }
    };
    writeJson(outputPath, report);
    console.log(JSON.stringify({ status: report.status, gate: report.gate, checks: checks.map((check) => ({ id: check.id, pass: check.pass })), report: outputPath }));
  } finally { store.close(); }
}

main().catch((error) => { console.error(error.message); process.exit(1); });
