const assert = require('node:assert/strict');
const { KanbanProjection } = require('../src/projections/kanban/kanban-query');

const task = {
  id: '20261222003', projeto: 'asa_core_slim', descricao: 'Task de fixture', status: 'EM_ANDAMENTO',
  fase: 'F1', gate: 'G1', ticket_ref: 'TICKET-20261218-002', wbs_id: 'G1.1'
};
const block = { id: 'TT-20261222-003', task_id: task.id, status: 'EM_ANDAMENTO', inicio: '2026-12-22T08:00:00Z', fim: null, observacao: 'fixture', origem: 'fixture', duracao_horas: 1.25 };
const note = { id: 'NOTE-001', task_id: task.id, task_ids: [], titulo: 'Planejamento', conteudo: 'Conteúdo controlado', status: 'ABERTA', criado_em: '2026-12-22T08:00:00Z', atualizado_em: null, origem: 'fixture' };
const store = { listTasks: () => [task], listTimeBlocks: () => [block], listApontamentos: () => [note] };
const result = new KanbanProjection(store).query({ projeto: 'asa_core_slim', limit: 10 });
const item = result.items[0];
assert.equal(item.ticket.id, 'TICKET-20261218-002');
assert.equal(item.wbs.id, 'G1.1');
assert.equal(item.bloco_ativo.id, 'TT-20261222-003');
assert.equal(item.apontamentos.length, 1);
assert.deepEqual(item.rastreabilidade, { evidencias: [], documentos: [], links: [] });
assert.equal(result.source_refs.includes('traceability_not_imported'), true);
console.log(JSON.stringify({ status: 'OK', projection: 'kanban', scenarios: 1, item: item.task_id }));
