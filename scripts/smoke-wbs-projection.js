const assert = require('node:assert/strict');
const { WbsProjection } = require('../src/projections/wbs-query');
const project = { id: 'fixture', reconciliacao_status: 'NORMALIZADA' };
const tasks = [
  { id: 'child', projeto: 'fixture', project_id: 'fixture', wbs_id: 'G1.1', parent_task_id: 'root', descricao: 'Filha', status: 'PLANEJADO', reconciliacao_status: 'NORMALIZADA', origem: 'fixture' },
  { id: 'root', projeto: 'fixture', project_id: 'fixture', wbs_id: 'G1', parent_task_id: null, descricao: 'Raiz', status: 'EM_ANDAMENTO', reconciliacao_status: 'NORMALIZADA', origem: 'fixture' },
  { id: 'orphan', projeto: 'fixture', project_id: 'fixture', wbs_id: 'G2', parent_task_id: 'missing', descricao: 'Orfa', status: 'PLANEJADO', reconciliacao_status: 'NORMALIZADA', origem: 'fixture' },
  { id: 'unclassified', projeto: 'fixture', project_id: 'fixture', wbs_id: null, parent_task_id: null, descricao: 'Sem WBS', status: 'PLANEJADO', reconciliacao_status: 'NORMALIZADA', origem: 'fixture' }
];
const store = { getProject: (id) => id === 'fixture' ? project : null, listTasks: () => tasks, listTimeBlocks: () => [], getSession: () => null, listTaskReconciliationStates: () => [] };
const validStore = { ...store, listTasks: () => tasks.filter((task) => task.id !== 'orphan') };
const result = new WbsProjection(validStore).query({ project_id: 'fixture' });
assert.equal(result.status, 'WBS_AVAILABLE'); assert.equal(result.summary.root_nodes, 1); assert.equal(result.nodes[0].children[0].task_id, 'child'); assert.equal(result.unclassified_tasks.length, 1);
const orphan = new WbsProjection(store).query({ project_id: 'fixture' });
assert.equal(orphan.status, 'WBS_INVALID'); assert.equal(orphan.diagnostics.some((item) => item.code === 'PARENT_TASK_NOT_FOUND'), true);
assert.equal(new WbsProjection(store).query({ project_id: 'missing' }).status, 'PROJECT_NOT_FOUND');
const duplicateStore = { ...validStore, listTasks: () => [...validStore.listTasks(), { ...tasks[0], id: 'duplicate', descricao: 'Duplicada' }] };
const duplicate = new WbsProjection(duplicateStore).query({ project_id: 'fixture' });
assert.equal(duplicate.status, 'WBS_INVALID'); assert.equal(duplicate.diagnostics[0].code, 'WBS_ID_DUPLICATED'); assert.equal(duplicate.unclassified_tasks.filter((item) => item.reason === 'STRUCTURAL_CONFLICT').length, 2);
console.log(JSON.stringify({ status: 'OK', projection: 'project-wbs', scenarios: 4 }));
