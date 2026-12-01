const { validateProjectionQuery, validateProjectionResult } = require('../../contracts/projection');

class KiViewerProjection {
  constructor(store) { this.store = store; }

  query(input = {}) {
    const query = { projection_id: 'ki-viewer', projeto: null, status: null, limit: 100, ...input };
    validateProjectionQuery(query);
    const tasks = this.store.listTasks();
    const blocks = this.store.listTimeBlocks();
    const notes = this.store.listApontamentos();
    const session = this.store.getSession('SESSION-CURRENT');
    const filteredTasks = tasks.filter((task) => (!query.projeto || task.projeto === query.projeto) && (!query.status || task.status === query.status));
    const activeBlocks = blocks.filter((block) => block.status === 'EM_ANDAMENTO');
    const taskItems = filteredTasks.slice(0, query.limit).map((task) => {
      const taskBlocks = blocks.filter((block) => block.task_id === task.id);
      return { task_id: task.id, projeto: task.projeto, descricao: task.descricao, status: task.status, fase: task.fase, gate: task.gate, time_blocks_count: taskBlocks.length, hours_total: taskBlocks.reduce((total, block) => total + Number(block.duracao_horas || 0), 0) };
    });
    const issues = [];
    const activeTaskIds = [...new Set(activeBlocks.map((block) => block.task_id))];
    if (session?.task_ativa && activeTaskIds.length && !activeTaskIds.includes(session.task_ativa)) issues.push(`SESSION_TASK_MISMATCH:${session.task_ativa}`);
    if (activeTaskIds.length > 1) issues.push('MULTIPLE_ACTIVE_TIME_BLOCK_TASKS');
    if (!session) issues.push('SESSION_CURRENT_MISSING');
    const result = {
      projection_id: 'ki-viewer', generated_at: new Date().toISOString(), source_refs: ['tasks', 'time_blocks', 'sessions', 'apontamentos'],
      filters: { projeto: query.projeto, status: query.status, limit: query.limit }, items: taskItems,
      session: session ? { id: session.id, estado: session.estado, timestamp: session.timestamp, task_ativa: session.task_ativa, resumo: session.resumo } : null,
      active_blocks: activeBlocks.map((block) => ({ id: block.id, task_id: block.task_id, projeto: block.projeto, inicio: block.inicio, status: block.status })),
      summary: { tasks: tasks.length, matched_tasks: filteredTasks.length, active_tasks: tasks.filter((task) => task.status === 'EM_ANDAMENTO').length, active_blocks: activeBlocks.length, hours: blocks.reduce((total, block) => total + Number(block.duracao_horas || 0), 0), apontamentos: notes.length },
      diagnostics: { issues, returned_task_count: taskItems.length, truncated: filteredTasks.length > taskItems.length, source_counts: { tasks: tasks.length, time_blocks: blocks.length, sessions: session ? 1 : 0, apontamentos: notes.length } }
    };
    return validateProjectionResult(result);
  }
}

module.exports = { KiViewerProjection };
