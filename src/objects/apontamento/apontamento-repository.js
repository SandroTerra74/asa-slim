const { validateApontamento } = require('../../contracts/apontamento');

class ApontamentoRepository {
  constructor(store) {
    this.store = store;
  }

  create(input) {
    const note = {
      id: input.id || this.nextId(),
      id_origem: input.id_origem ?? null,
      projeto: input.projeto,
      task_id: input.task_id ?? null,
      task_ids: input.task_ids || [],
      titulo: input.titulo,
      conteudo: input.conteudo ?? input.detalhes,
      prioridade: input.prioridade || 'P1',
      data_fim: input.data_fim ?? null,
      status: input.status || 'ABERTA',
      criado_em: input.criado_em || new Date().toISOString(),
      atualizado_em: input.atualizado_em ?? null,
      convertida_em: input.convertida_em ?? null,
      origem: input.origem || 'api',
      observacao: input.observacao ?? null,
      inativado_em: input.inativado_em ?? null
    };
    validateApontamento(note);
    return this.store.insertApontamento(note);
  }

  get(id) {
    return this.store.getApontamento(id);
  }

  update(id, input) {
    const current = this.get(id);
    if (!current) throw new Error('APONTAMENTO_NOT_FOUND');
    const note = {
      ...current,
      ...input,
      id: current.id,
      conteudo: input.conteudo ?? input.detalhes ?? current.conteudo,
      task_ids: input.task_ids ?? current.task_ids,
      atualizado_em: new Date().toISOString()
    };
    validateApontamento(note);
    return this.store.updateApontamento(note);
  }

  inactivate(id, motivo) {
    const current = this.get(id);
    if (!current) throw new Error('APONTAMENTO_NOT_FOUND');
    if (current.status === 'ARQUIVADA') return current;
    const note = {
      ...current,
      status: 'ARQUIVADA',
      observacao: motivo,
      inativado_em: new Date().toISOString(),
      atualizado_em: new Date().toISOString()
    };
    validateApontamento(note);
    return this.store.inactivateApontamento(note);
  }

  convert(id, taskId) {
    const current = this.get(id);
    if (!current) throw new Error('APONTAMENTO_NOT_FOUND');
    if (current.status === 'CONVERTIDA_EM_TASK') throw new Error('NOTE_ALREADY_CONVERTED');
    if (current.status === 'ARQUIVADA') throw new Error('NOTE_NOT_CONVERTIBLE');
    const taskIds = [...new Set([...(current.task_ids || []), taskId])];
    const note = {
      ...current,
      task_id: taskId,
      task_ids: taskIds,
      status: 'CONVERTIDA_EM_TASK',
      convertida_em: new Date().toISOString(),
      atualizado_em: new Date().toISOString()
    };
    validateApontamento(note);
    return this.store.convertApontamento(note);
  }

  list() {
    return this.store.listApontamentos();
  }

  nextId() {
    const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = `NOTE-${day}-`;
    const used = this.list()
      .map((item) => item.id)
      .filter((id) => id.startsWith(prefix))
      .map((id) => Number(id.slice(prefix.length)))
      .filter(Number.isFinite);
    const next = used.length ? Math.max(...used) + 1 : 1;
    return `${prefix}${String(next).padStart(3, '0')}`;
  }
}

module.exports = { ApontamentoRepository };
