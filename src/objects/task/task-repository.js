const { validateTask } = require('../../contracts/task');

class TaskRepository {
  constructor(store) {
    this.store = store;
  }

  create(input) {
    const task = {
      id: String(input.id),
      id_origem: input.id_origem ?? null,
      reconciliacao_status: input.reconciliacao_status || 'NORMALIZADA',
      projeto: input.projeto,
      project_id: input.project_id ?? (input.reconciliacao_status === 'QUARENTENA' ? null : input.projeto),
      descricao: input.descricao,
      status: input.status || 'PLANEJADO',
      tipo: input.tipo ?? null,
      tipo_fluxo: input.tipo_fluxo ?? null,
      continuidade: input.continuidade ?? null,
      fase: input.fase ?? null,
      gate: input.gate ?? null,
      wbs_id: input.wbs_id ?? null,
      parent_task_id: input.parent_task_id ?? null,
      ticket_ref: input.ticket_ref ?? null,
      data_inclusao: input.data_inclusao ?? null,
      inicio: input.inicio ?? null,
      fim: input.fim ?? null,
      origem: input.origem ?? 'api',
      observacao: input.observacao ?? null
    };
    validateTask(task);
    return this.store.insertTask(task);
  }

  get(id) { return this.store.getTask(String(id)); }

  update(id, input) {
    const current = this.get(id);
    if (!current) throw new Error('TASK_NOT_FOUND');
    const task = { ...current, ...input, id: current.id, id_origem: current.id_origem, projeto: current.projeto, project_id: current.project_id, origem: current.origem };
    validateTask(task);
    return this.store.updateTask(task);
  }

  list() { return this.store.listTasks(); }
}

module.exports = { TaskRepository };
