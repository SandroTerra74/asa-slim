function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateSession(session) {
  if (!session || typeof session !== 'object') throw new Error('SESSION_INVALID');
  requiredText(session.id, 'id');
  requiredText(session.schema_version, 'schema_version');
  requiredText(session.timestamp, 'timestamp');
  requiredText(session.estado, 'estado');
  requiredText(session.resumo, 'resumo');
  requiredText(String(session.task_ativa || ''), 'task_ativa');
  requiredText(session.snapshot, 'snapshot');
  if (!Array.isArray(session.pendencias) || session.pendencias.some((item) => typeof item !== 'string')) throw new Error('PENDENCIAS_INVALID');
  if (session.encoding !== null && session.encoding !== undefined && typeof session.encoding !== 'string') throw new Error('ENCODING_INVALID');
  return session;
}

module.exports = { validateSession };
