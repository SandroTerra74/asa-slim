const { validateRetomarTaskWriteCommand } = require('../contracts/executors/retomar-task-write');

class RetomarTaskWriter {
  constructor({ store, sessions, blocks, tasks }) {
    this.store = store;
    this.sessions = sessions;
    this.blocks = blocks;
    this.tasks = tasks;
  }

  nextBlockId() {
    const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = `TT-${day}-`;
    const used = this.blocks.list().map((block) => block.id).filter((id) => String(id).startsWith(prefix)).map((id) => Number(String(id).slice(prefix.length))).filter(Number.isFinite);
    return `${prefix}${String(used.length ? Math.max(...used) + 1 : 1).padStart(3, '0')}`;
  }

  execute(command) {
    const normalized = validateRetomarTaskWriteCommand(command);
    const prior = this.store.getJournal(normalized.operation_id);
    if (prior) {
      if (prior.status === 'COMMITTED_SYNC_PENDING' && prior.response_json) return { status: 'REPLAY', operation_id: normalized.operation_id, ...JSON.parse(prior.response_json), journal: prior };
      throw new Error('OPERATION_PREVIOUSLY_FAILED');
    }

    const session = this.sessions.getCurrent();
    const task = this.tasks.get(normalized.task_id);
    const activeBlocks = this.blocks.list().filter((block) => block.status === 'EM_ANDAMENTO');
    if (!session) throw new Error('SESSION_NOT_FOUND');
    if (!task) throw new Error('TASK_NOT_FOUND');
    if (!['PLANEJADO', 'PAUSADO', 'SUSPENSO'].includes(task.status)) throw new Error('TASK_NOT_ELIGIBLE');
    if (activeBlocks.length) throw new Error('ACTIVE_BLOCK_EXISTS');
    if (task.status === 'PAUSADO' && !task.continuidade) throw new Error('SALVAGE_REQUIRED');
    const sessionTask = session.task_ativa === 'null' ? null : session.task_ativa;
    const sessionTaskRecord = sessionTask ? this.tasks.get(sessionTask) : null;
    const replaceablePriorContext = Boolean(sessionTask && sessionTask !== task.id && activeBlocks.length === 0 && sessionTaskRecord && ['PLANEJADO', 'PAUSADO', 'SUSPENSO'].includes(sessionTaskRecord.status));
    if (sessionTask && sessionTask !== task.id && !replaceablePriorContext) throw new Error('SESSION_TASK_DIVERGENCE');

    const block = {
      id: this.nextBlockId(), task_id: task.id, projeto: task.projeto,
      inicio: normalized.inicio, status: 'EM_ANDAMENTO',
      observacao: normalized.observacao, origem: 'executor:retomar-task'
    };
    const priorTask = { ...task };
    const priorSession = { ...session };
    const now = new Date().toISOString();
    const request = JSON.stringify({ ...normalized, block });
    this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'retomar-task', status: 'RECEIVED', requested_by: normalized.requested_by, request_json: request, response_json: null, created_at: now, updated_at: now });

    let createdBlock = null;
    let updatedTask = null;
    let updatedSession = null;
    try {
      createdBlock = this.blocks.create(block);
      updatedTask = this.tasks.update(task.id, { status: 'EM_ANDAMENTO', inicio: task.inicio || normalized.inicio, observacao: normalized.observacao });
      updatedSession = this.sessions.save({ ...session, estado: 'ATIVO', task_ativa: task.id, timestamp: normalized.inicio, resumo: session.resumo || `Retomada da task ${task.id}` });
      const response = { block: createdBlock, task: updatedTask, session: updatedSession, continuity: task.continuidade || null };
      const committedAt = new Date().toISOString();
      const journal = this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'retomar-task', status: 'COMMITTED_SYNC_PENDING', requested_by: normalized.requested_by, request_json: request, response_json: JSON.stringify(response), created_at: now, updated_at: committedAt });
      return { status: 'COMMITTED', operation_id: normalized.operation_id, ...response, journal };
    } catch (error) {
      const partial = Boolean(createdBlock || updatedTask || updatedSession);
      const failure = { error: error.message, partial, backup: { task: priorTask, session: priorSession, block: createdBlock } };
      this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'retomar-task', status: partial ? 'FAILED_PARTIAL' : 'FAILED', requested_by: normalized.requested_by, request_json: request, response_json: JSON.stringify(failure), created_at: now, updated_at: new Date().toISOString() });
      throw error;
    }
  }
}

module.exports = { RetomarTaskWriter };
