const { validateProjectionQuery, validateProjectionResult } = require('../../contracts/projection');

class ApontamentosInboxProjection {
  constructor(store) { this.store = store; }

  query(input = {}) {
    const query = { projection_id: 'apontamentos-inbox', limit: 100, projeto: null, status: null, ...input };
    validateProjectionQuery(query);
    const source = this.store.listApontamentos();
    const canonical = source.filter((note) => note.origem === 'asa-core.organizer.sandbox' && note.id_origem);
    const unlinked = canonical
      .filter((note) => !note.task_id && !(note.task_ids || []).length)
      .filter((note) => !query.projeto || note.projeto === query.projeto)
      .filter((note) => !query.status || note.status === query.status);
    const items = unlinked.slice(0, query.limit).map((note) => ({
      id: note.id,
      id_origem: note.id_origem,
      projeto: note.projeto,
      titulo: note.titulo,
      conteudo: note.conteudo,
      prioridade: note.prioridade,
      status: note.status,
      data_fim: note.data_fim,
      criado_em: note.criado_em,
      atualizado_em: note.atualizado_em,
      origem: note.origem,
      task_id: null,
      task_ids: []
    }));
    return validateProjectionResult({
      projection_id: 'apontamentos-inbox',
      generated_at: new Date().toISOString(),
      source_refs: ['apontamentos'],
      read_only: true,
      filters: { projeto: query.projeto, status: query.status, limit: query.limit },
      items,
      diagnostics: {
        source_count: canonical.length,
        unlinked_count: unlinked.length,
        returned_count: items.length,
        truncated: unlinked.length > items.length
      }
    });
  }
}

module.exports = { ApontamentosInboxProjection };
