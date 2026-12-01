const { validateProjectionQuery, validateProjectionResult } = require('../../contracts/projection');

class KanbanProjection {
  constructor(store) { this.store = store; }

  query(input = {}) {
    const query = { projection_id: 'kanban', limit: 100, projeto: null, status: null, ...input };
    validateProjectionQuery(query);
    const tasks = this.store.listTasks();
    const blocks = this.store.listTimeBlocks();
    const notes = this.store.listApontamentos();
    const filteredTasks = tasks.filter((task) => (!query.projeto || task.projeto === query.projeto) && (!query.status || task.status === query.status));
    const items = filteredTasks.slice(0, query.limit).map((task) => {
      const taskBlocks = blocks.filter((block) => block.task_id === task.id);
      const taskNotes = notes.filter((note) => note.task_id === task.id || (note.task_ids || []).includes(task.id));
      return {
        task_id: task.id,
        projeto: task.projeto,
        descricao: task.descricao,
        status: task.status,
        fase: task.fase,
        gate: task.gate,
        time_blocks_count: taskBlocks.length,
        hours_total: taskBlocks.reduce((total, block) => total + Number(block.duracao_horas || 0), 0),
        apontamentos_count: taskNotes.length
      };
    });
    const result = {
      projection_id: 'kanban',
      generated_at: new Date().toISOString(),
      source_refs: ['tasks', 'time_blocks', 'apontamentos'],
      filters: { projeto: query.projeto, status: query.status, limit: query.limit },
      items,
      diagnostics: {
        source_counts: { tasks: tasks.length, time_blocks: blocks.length, apontamentos: notes.length },
        matched_task_count: filteredTasks.length,
        returned_task_count: items.length,
        truncated: filteredTasks.length > items.length
      }
    };
    return validateProjectionResult(result);
  }
}

module.exports = { KanbanProjection };
