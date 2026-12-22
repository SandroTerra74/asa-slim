const PROJECTION_IDS = ['kanban', 'daily', 'ki-viewer', 'reports', 'apontamentos-inbox'];

function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateProjectionQuery(query) {
  if (!query || typeof query !== 'object') throw new Error('PROJECTION_QUERY_INVALID');
  const projectionId = requiredText(query.projection_id, 'projection_id');
  if (!PROJECTION_IDS.includes(projectionId)) throw new Error('PROJECTION_ID_INVALID');
  if (query.projeto !== undefined && query.projeto !== null && typeof query.projeto !== 'string') throw new Error('PROJETO_FILTER_INVALID');
  if (query.status !== undefined && query.status !== null && typeof query.status !== 'string') throw new Error('STATUS_FILTER_INVALID');
  if (query.limit !== undefined && (!Number.isInteger(query.limit) || query.limit < 1 || query.limit > 1000)) throw new Error('LIMIT_INVALID');
  return query;
}

function validateProjectionResult(result) {
  if (!result || typeof result !== 'object') throw new Error('PROJECTION_RESULT_INVALID');
  const projectionId = requiredText(result.projection_id, 'projection_id');
  if (!PROJECTION_IDS.includes(projectionId)) throw new Error('PROJECTION_ID_INVALID');
  requiredText(result.generated_at, 'generated_at');
  if (!Array.isArray(result.source_refs) || result.source_refs.length === 0) throw new Error('SOURCE_REFS_REQUIRED');
  if (!Array.isArray(result.items)) throw new Error('ITEMS_ARRAY_REQUIRED');
  if (!result.filters || typeof result.filters !== 'object') throw new Error('FILTERS_REQUIRED');
  if (!result.diagnostics || typeof result.diagnostics !== 'object') throw new Error('DIAGNOSTICS_REQUIRED');
  return result;
}

module.exports = { PROJECTION_IDS, validateProjectionQuery, validateProjectionResult };
