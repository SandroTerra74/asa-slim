const { validateTimeBlock } = require('../../contracts/time-block');

class TimeBlockRepository {
  constructor(store) { this.store = store; }

  create(input) {
    const block = {
      id: String(input.id),
      id_origem: input.id_origem ?? null,
      task_id: String(input.task_id),
      projeto: input.projeto,
      tarefa: input.tarefa ?? null,
      data: input.data ?? null,
      inicio: input.inicio,
      fim: input.fim ?? null,
      status: input.status,
      duracao_horas: input.duracao_horas ?? null,
      observacao: input.observacao ?? null,
      origem: input.origem || 'api'
    };
    validateTimeBlock(block);
    return this.store.insertTimeBlock(block);
  }

  get(id) { return this.store.getTimeBlock(String(id)); }

  update(input) {
    const current = this.get(input.id);
    if (!current) throw new Error('TIME_BLOCK_NOT_FOUND');
    const block = { ...current, ...input, id: current.id };
    validateTimeBlock(block);
    return this.store.updateTimeBlock(block);
  }

  pause(id, input) {
    const current = this.get(id);
    if (!current) throw new Error('TIME_BLOCK_NOT_FOUND');
    const block = { ...current, ...input, id: current.id, task_id: current.task_id, projeto: current.projeto, status: 'PAUSADO' };
    validateTimeBlock(block);
    return this.store.pauseTimeBlock(block);
  }

  close(id, input) {
    const current = this.get(id);
    if (!current) throw new Error('TIME_BLOCK_NOT_FOUND');
    const block = { ...current, ...input, id: current.id, task_id: current.task_id, projeto: current.projeto, status: 'CONCLUIDO' };
    validateTimeBlock(block);
    return this.store.closeTimeBlock(block);
  }

  suspend(id, input) {
    const current = this.get(id);
    if (!current) throw new Error('TIME_BLOCK_NOT_FOUND');
    const block = { ...current, ...input, id: current.id, task_id: current.task_id, projeto: current.projeto, status: 'SUSPENSO' };
    validateTimeBlock(block);
    return this.store.suspendTimeBlock(block);
  }

  list() { return this.store.listTimeBlocks(); }
}

module.exports = { TimeBlockRepository };
