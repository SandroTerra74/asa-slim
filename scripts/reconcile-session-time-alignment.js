const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');

const root = path.resolve(__dirname, '..');
const outputPath = path.resolve(process.argv[2] || path.join(root, 'reports', 'reconcile-session-time-alignment.json'));
const canonicalRegistry = path.resolve(root, '..', '..', 'asa-core', 'registry');
function writeJson(filePath, value) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8'); }
function rows(store, table) { const result = store.db.exec(`SELECT * FROM ${table}`); if (!result.length) return []; return result[0].values.map((row) => Object.fromEntries(result[0].columns.map((column, index) => [column, row[index]]))); }

async function main() {
  const store = await new SqliteWasmStore().open();
  const sessions = rows(store, 'sessions');
  const tasks = rows(store, 'tasks');
  const blocks = rows(store, 'time_blocks');
  const findings = [];
  const observations = [];
  const session = sessions.find((entry) => entry.id === 'SESSION-CURRENT') || sessions[0] || null;
  if (!session) findings.push({ severity: 'ERROR', code: 'CURRENT_SESSION_NOT_FOUND' });
  const activeBlocks = blocks.filter((block) => block.status === 'EM_ANDAMENTO');
  const activeTask = session?.task_ativa ? tasks.find((task) => String(task.id) === String(session.task_ativa)) : null;
  if (session?.estado === 'ATIVO' && !activeTask) findings.push({ severity: 'ERROR', code: 'ACTIVE_SESSION_TASK_NOT_FOUND', task_id: session.task_ativa });
  if (session?.estado === 'ATIVO' && activeBlocks.length === 0) findings.push({ severity: 'ERROR', code: 'ACTIVE_SESSION_WITHOUT_OPEN_BLOCK' });
  if (session?.estado === 'ATIVO' && activeBlocks.length > 1) findings.push({ severity: 'ERROR', code: 'ACTIVE_SESSION_WITH_MULTIPLE_OPEN_BLOCKS', count: activeBlocks.length });
  if (activeTask && activeTask.status !== 'EM_ANDAMENTO') findings.push({ severity: 'ERROR', code: 'SESSION_TASK_STATUS_NOT_ACTIVE', task_id: activeTask.id, status: activeTask.status });
  for (const block of activeBlocks) {
    if (!activeTask || String(block.task_id) !== String(activeTask.id)) findings.push({ severity: 'ERROR', code: 'OPEN_BLOCK_NOT_ALIGNED_WITH_SESSION_TASK', block_id: block.id, block_task_id: block.task_id, session_task_id: session?.task_ativa });
  }
  if (session?.estado === 'PAUSA_LOGICA' && activeBlocks.length) findings.push({ severity: 'ERROR', code: 'PAUSED_SESSION_WITH_OPEN_BLOCK', count: activeBlocks.length });
  if (session) observations.push({ code: 'SESSION_SOURCE', id: session.id, estado: session.estado, task_ativa: session.task_ativa, snapshot: session.snapshot });
  const canonicalSessionPath = path.join(canonicalRegistry, 'session-state.json');
  const canonicalTrackingPath = path.join(canonicalRegistry, 'time_tracking.json');
  let canonicalSession = null;
  let canonicalActiveBlocks = [];
  if (fs.existsSync(canonicalSessionPath) && fs.existsSync(canonicalTrackingPath)) {
    canonicalSession = JSON.parse(fs.readFileSync(canonicalSessionPath, 'utf8').replace(/^\uFEFF/, ''));
    const canonicalTracking = JSON.parse(fs.readFileSync(canonicalTrackingPath, 'utf8').replace(/^\uFEFF/, ''));
    canonicalActiveBlocks = (canonicalTracking.logs || []).filter((block) => block.status === 'EM_ANDAMENTO');
    if (session && canonicalSession.task_ativa !== session.task_ativa) findings.push({ severity: 'ERROR', code: 'SLIM_CANONICAL_SESSION_TASK_DRIFT', slim_task_id: session.task_ativa, canonical_task_id: canonicalSession.task_ativa });
    const slimBlockId = activeBlocks[0]?.id || null;
    const canonicalBlockId = canonicalActiveBlocks[0]?.id || null;
    if (slimBlockId !== canonicalBlockId) findings.push({ severity: 'ERROR', code: 'SLIM_CANONICAL_ACTIVE_BLOCK_DRIFT', slim_block_id: slimBlockId, canonical_block_id: canonicalBlockId });
    observations.push({ code: 'CANONICAL_COMPARISON', canonical_session: canonicalSessionPath, canonical_active_block_id: canonicalBlockId, slim_active_block_id: slimBlockId });
  } else observations.push({ code: 'CANONICAL_COMPARISON_UNAVAILABLE', canonical_registry: canonicalRegistry });
  const report = {
    schema: 'asa-slim.reconcile-session-time-alignment.v1', mode: 'READ_ONLY_DRY_RUN', operation_id: 'session-time-alignment-20261202-001', persisted: false,
    status: findings.some((finding) => finding.severity === 'ERROR') ? 'REQUIRES_REVIEW' : 'READY_FOR_GATE',
    source_refs: ['sessions', 'tasks', 'time_blocks'],
    summary: { sessions: sessions.length, tasks: tasks.length, time_blocks: blocks.length, active_blocks: activeBlocks.length, findings: findings.length, observations: observations.length },
    findings, observations, session, active_task: activeTask, active_blocks: activeBlocks, canonical_session: canonicalSession, canonical_active_blocks: canonicalActiveBlocks,
    policy: { read_only: true, auto_correction: false, active_session_requires_one_aligned_open_block: true, paused_session_requires_no_open_block: true }
  };
  store.close();
  writeJson(outputPath, report);
  console.log(JSON.stringify({ status: 'OK', result: report.status, summary: report.summary, report: outputPath }));
}
main().catch((error) => { console.error(error?.stack || String(error)); process.exit(1); });
