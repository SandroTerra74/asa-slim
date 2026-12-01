const { validateConvertApontamentoCommand } = require('../contracts/writers/convert-apontamento');

class ConvertApontamentoWriter {
  constructor({ store, apontamentos, tasks }) { this.store = store; this.apontamentos = apontamentos; this.tasks = tasks; }

  nextTaskId() {
    const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = day;
    const used = this.tasks.list().map((task) => String(task.id)).filter((id) => id.startsWith(prefix)).map((id) => Number(id.slice(prefix.length))).filter(Number.isFinite);
    const next = used.length ? Math.max(...used) + 1 : 1;
    return `${prefix}${String(next).padStart(3, '0')}`;
  }

  execute(command) {
    const normalized = validateConvertApontamentoCommand(command);
    const prior = this.store.getJournal(normalized.operation_id);
    if (prior) {
      if (prior.status === 'COMMITTED' && prior.response_json) return { status: 'REPLAY', operation_id: normalized.operation_id, ...JSON.parse(prior.response_json), journal: prior };
      throw new Error('OPERATION_PREVIOUSLY_FAILED');
    }
    const now = new Date().toISOString();
    this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'convert-apontamento', status: 'RECEIVED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: null, created_at: now, updated_at: now });
    try {
      const note = this.apontamentos.get(normalized.note_id);
      if (!note) throw new Error('APONTAMENTO_NOT_FOUND');
      let task;
      if (normalized.task_id) {
        task = this.tasks.get(normalized.task_id);
        if (!task) throw new Error('TASK_NOT_FOUND');
        if (task.projeto !== note.projeto) throw new Error('TASK_PROJECT_MISMATCH');
      } else {
        task = this.tasks.create({
          id: this.nextTaskId(),
          projeto: note.projeto,
          descricao: note.titulo,
          status: 'PLANEJADO',
          inicio: normalized.inicio,
          data_inclusao: now,
          origem: 'writer:convert-apontamento',
          observacao: note.conteudo
        });
      }
      const item = this.apontamentos.convert(note.id, task.id);
      const response = { item, task };
      this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'convert-apontamento', status: 'COMMITTED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: JSON.stringify(response), created_at: now, updated_at: new Date().toISOString() });
      return { status: 'COMMITTED', operation_id: normalized.operation_id, ...response };
    } catch (error) {
      this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'convert-apontamento', status: 'FAILED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: JSON.stringify({ error: error.message }), created_at: now, updated_at: new Date().toISOString() });
      throw error;
    }
  }
}

module.exports = { ConvertApontamentoWriter };
