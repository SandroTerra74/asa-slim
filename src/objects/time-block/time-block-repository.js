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
  list() { return this.store.listTimeBlocks(); }
}

module.exports = { TimeBlockRepository };
