const assert = require('node:assert/strict');
const { CommandGateway } = require('../src/execution/command-gateway');
const { CommandCatalogAdapter } = require('../src/execution/command-catalog-adapter');
const { ResumeSalvageExecutor } = require('../src/executors/resume-salvage');

const sessions = { getCurrent: () => ({ task_ativa: 'TASK-001' }) };
const tasks = { get: (id) => id === 'TASK-001' ? { id, projeto: 'asa_core_slim', status: 'PAUSADO', continuidade: { resumo: 'Fixture' } } : null };
const blocks = { list: () => [] };
const catalog = new CommandCatalogAdapter({ catalog: { commands: [
  { par_canonico: 'resume:salvage', status: 'ATIVO', perfil_acao: 'append-audit-read', contexto: 'workspace', aliases: '' },
  { par_canonico: 'retomar:task', status: 'ATIVO', perfil_acao: 'append-preserve-template', contexto: 'workspace', aliases: 'task:retomar' }
] } });
const gateway = new CommandGateway({ catalog, executors: { 'resume-salvage': new ResumeSalvageExecutor({ sessions, tasks, blocks }) } });
const canonical = catalog.resolve('resume:salvage');
assert.equal(canonical.definition.command, 'resume:salvage'); assert.deepEqual(canonical.definition.supported_modes, ['READ_ONLY', 'DRY_RUN']);
const alias = catalog.resolve('salvage:resume');
assert.equal(alias.definition.command, 'resume:salvage');
const diagnosis = catalog.diagnose();
assert.equal(diagnosis.status, 'READY'); assert.equal(diagnosis.code, 'CATALOG_READY'); assert.equal(diagnosis.execution_authorized, false); assert.deepEqual(diagnosis.writes, []);
const disabledAlias = catalog.resolve('task:retomar');
assert.equal(disabledAlias.error_code, 'COMMAND_NOT_ENABLED');
const ready = gateway.dispatch({ command: 'resume:salvage', mode: 'READ_ONLY', request_id: 'G3-001' });
assert.equal(ready.status, 'READY'); assert.equal(ready.code, 'READY'); assert.deepEqual(ready.writes, []); assert.equal(ready.execution_authorized, false);
assert.equal(ready.result.task.projeto, 'asa_core_slim');
const dryRun = gateway.dispatch({ command: 'resume:salvage', mode: 'DRY_RUN', request_id: 'G3-002' });
assert.equal(dryRun.status, 'PREVIEW_READY'); assert.equal(dryRun.code, 'PREVIEW_READY'); assert.deepEqual(dryRun.writes, []);
const write = gateway.dispatch({ command: 'resume:salvage', mode: 'WRITE', request_id: 'G3-003' });
assert.equal(write.status, 'BLOCKED'); assert.equal(write.code, 'AUTHORIZATION_REQUIRED'); assert.deepEqual(write.writes, []);
const writeWithoutKey = gateway.dispatch({ command: 'resume:salvage', mode: 'WRITE', authorization: { confirmed: true }, request_id: 'G3-004' });
assert.equal(writeWithoutKey.code, 'IDEMPOTENCY_REQUIRED'); assert.deepEqual(writeWithoutKey.writes, []);
const replayFirst = gateway.dispatch({ command: 'resume:salvage', mode: 'READ_ONLY', idempotency_key: 'G4-REPLAY-001', request_id: 'G3-005' });
const replaySecond = gateway.dispatch({ command: 'resume:salvage', mode: 'READ_ONLY', idempotency_key: 'G4-REPLAY-001', request_id: 'G3-006' });
assert.equal(replayFirst.status, 'READY'); assert.equal(replaySecond.status, 'REPLAY'); assert.equal(replaySecond.code, 'REPLAY'); assert.deepEqual(replaySecond.writes, []);
const conflict = gateway.dispatch({ command: 'resume:salvage', mode: 'DRY_RUN', idempotency_key: 'G4-REPLAY-001', request_id: 'G3-007' });
assert.equal(conflict.status, 'BLOCKED'); assert.equal(conflict.code, 'IDEMPOTENCY_CONFLICT'); assert.deepEqual(conflict.writes, []);
const unknown = gateway.dispatch({ command: 'unknown:command', mode: 'READ_ONLY', request_id: 'G3-008' });
assert.equal(unknown.status, 'BLOCKED'); assert.equal(unknown.code, 'COMMAND_NOT_FOUND'); assert.deepEqual(unknown.writes, []);
const retomarOutside = gateway.dispatch({ command: 'retomar:task', mode: 'READ_ONLY', request_id: 'G5-009' });
assert.equal(retomarOutside.status, 'BLOCKED'); assert.equal(retomarOutside.code, 'COMMAND_NOT_ENABLED'); assert.deepEqual(retomarOutside.writes, []);
const unavailable = new CommandGateway({ catalog: new CommandCatalogAdapter({ sourcePath: 'missing-verbs.json' }), executors: {} }).dispatch({ command: 'resume:salvage', mode: 'READ_ONLY', request_id: 'C1-010' });
assert.equal(unavailable.status, 'BLOCKED'); assert.equal(unavailable.code, 'SOURCE_UNAVAILABLE'); assert.deepEqual(unavailable.writes, []);
const drift = new CommandCatalogAdapter({ catalog: { commands: [{ par_canonico: 'resume:salvage', status: 'PAUSADO' }] } }).diagnose();
assert.equal(drift.status, 'BLOCKED'); assert.equal(drift.code, 'CATALOG_DRIFT'); assert.equal(drift.findings[0].code, 'COMMAND_INACTIVE');
console.log(JSON.stringify({ status: 'OK', scenarios: 12, writes: 0, gateway: 'read-only', catalog: 'verbs.json', authority: 'asa-core', diagnostics: 'CATALOG_READY', drift: 'CATALOG_DRIFT', dry_run: 'PREVIEW_READY', replay: 'REPLAY', retomar_task: 'OUTSIDE_GATEWAY', unavailable: 'SOURCE_UNAVAILABLE' }));
