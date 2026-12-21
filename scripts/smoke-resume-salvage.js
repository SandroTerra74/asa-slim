const assert = require('node:assert/strict');
const { ResumeSalvageExecutor } = require('../src/executors/resume-salvage');

const sessions = { getCurrent: () => ({ task_ativa: 'TASK-001', estado: 'ATIVO' }) };
const tasks = { get: (id) => id === 'TASK-001' ? { id, projeto: 'asa_core_slim', status: 'PAUSADO', continuidade: { resumo: 'feito', pendencias: ['pendente'], proxima_acao: 'continuar' } } : null };
const blocks = { list: () => [{ id: 'TT-001', task_id: 'TASK-001', status: 'PAUSADO' }] };
const executor = new ResumeSalvageExecutor({ sessions, tasks, blocks });
const active = executor.resolve({ command: 'resume:salvage' });
assert.equal(active.status, 'READY');
assert.equal(active.resolution_scope, 'ACTIVE_SESSION_TASK');
assert.equal(active.salvage.resumo, 'feito');
assert.deepEqual(active.writes, []);
const explicit = executor.resolve({ command: 'resume:salvage', task_id: 'TASK-001' });
assert.equal(explicit.resolution_scope, 'EXPLICIT_TASK');
const missing = executor.resolve({ command: 'resume:salvage', task_id: 'MISSING' });
assert.equal(missing.code, 'TASK_NOT_FOUND');
console.log(JSON.stringify({ status: 'OK', scenarios: 3, writes: [] }));
