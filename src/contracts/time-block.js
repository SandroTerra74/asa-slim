const STATUSES = ['EM_ANDAMENTO', 'PAUSADO', 'CONCLUIDO', 'SUSPENSO'];

function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateTimeBlock(block) {
  if (!block || typeof block !== 'object') throw new Error('TIME_BLOCK_INVALID');
  requiredText(block.id, 'id');
  requiredText(String(block.task_id || ''), 'task_id');
  requiredText(block.projeto, 'projeto');
  if (!STATUSES.includes(block.status)) throw new Error('STATUS_INVALID');
  if (typeof block.inicio !== 'string' || block.inicio.trim() === '') throw new Error('INICIO_REQUIRED');
  if (block.fim !== null && block.fim !== undefined && typeof block.fim !== 'string') throw new Error('FIM_INVALID');
  if (block.duracao_horas !== null && block.duracao_horas !== undefined && !Number.isFinite(Number(block.duracao_horas))) throw new Error('DURACAO_INVALID');
  return block;
}

module.exports = { STATUSES, validateTimeBlock };
