const STATUSES = ['ABERTA', 'RESOLVIDA', 'CONVERTIDA_EM_TASK', 'ARQUIVADA'];
const PRIORITIES = ['P0', 'P1', 'P2', 'P3'];

function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateApontamento(note) {
  if (!note || typeof note !== 'object') throw new Error('APONTAMENTO_INVALID');
  requiredText(note.id, 'id');
  if (note.id_origem !== undefined && note.id_origem !== null) requiredText(note.id_origem, 'id_origem');
  requiredText(note.projeto, 'projeto');
  requiredText(note.titulo, 'titulo');
  requiredText(note.conteudo, 'conteudo');
  requiredText(note.origem, 'origem');
  if (!/^NOTE-\d{8}-\d{3}$/.test(note.id)) throw new Error('ID_INVALID');
  if (!PRIORITIES.includes(note.prioridade)) throw new Error('PRIORIDADE_INVALID');
  if (!STATUSES.includes(note.status)) throw new Error('STATUS_INVALID');
  if (note.task_id !== null && note.task_id !== undefined && typeof note.task_id !== 'string') throw new Error('TASK_ID_INVALID');
  if (note.task_ids !== undefined && (!Array.isArray(note.task_ids) || new Set(note.task_ids).size !== note.task_ids.length)) throw new Error('TASK_IDS_INVALID');
  return note;
}

module.exports = { STATUSES, PRIORITIES, validateApontamento };
