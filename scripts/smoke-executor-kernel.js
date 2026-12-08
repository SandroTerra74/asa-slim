const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');
const { EXECUTION_STATES, buildExecutorContext, executeComposite } = require('../src/execution/executor-kernel');

async function main() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'asa-slim-executor-kernel-'));
  const store = await new SqliteWasmStore({ dataDir, fileName: 'kernel.sqlite' }).open();
  try {
    const context = buildExecutorContext({ operation_id: 'SMOKE-EXECUTOR-001', command: 'smoke:composite' });
    const first = executeComposite({ store, context, preflight: () => ({ ok: true, fixture: 'isolated' }), execute: () => ({ value: 42 }) });
    if (first.status !== EXECUTION_STATES.COMMITTED || first.result.value !== 42) throw new Error('EXECUTOR_COMMIT_FAILED');
    const replay = executeComposite({ store, context, execute: () => { throw new Error('REPLAY_EXECUTED'); } });
    if (replay.status !== EXECUTION_STATES.REPLAY || replay.result.result.value !== 42) throw new Error('EXECUTOR_REPLAY_FAILED');
    const failureContext = buildExecutorContext({ operation_id: 'SMOKE-EXECUTOR-002', command: 'smoke:failure' });
    try { executeComposite({ store, context: failureContext, preflight: () => ({ ok: true }), execute: () => { throw new Error('EXPECTED_FAILURE'); } }); throw new Error('EXECUTOR_FAILURE_NOT_PROPAGATED'); } catch (error) { if (error.message !== 'EXPECTED_FAILURE') throw error; }
    if (store.getJournal(failureContext.operation_id)?.status !== EXECUTION_STATES.FAILED) throw new Error('EXECUTOR_FAILURE_NOT_JOURNALED');
    console.log(JSON.stringify({ status: 'OK', checks: ['context', 'commit', 'replay', 'failure-journal'] }));
  } finally { store.close(); fs.rmSync(dataDir, { recursive: true, force: true }); }
}

main().catch((error) => { console.error(error.stack || error.message); process.exitCode = 1; });
