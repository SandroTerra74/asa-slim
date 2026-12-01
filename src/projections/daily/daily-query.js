const { validateProjectionQuery, validateProjectionResult } = require('../../contracts/projection');

function isoDateToday() { return new Date().toISOString().slice(0, 10); }
function toSourceDate(isoDate) { return isoDate.split('-').reverse().join('/'); }
function blockMatchesDate(block, isoDate) {
  const sourceDate = toSourceDate(isoDate);
  return block.data === isoDate || block.data === sourceDate || String(block.inicio || '').startsWith(sourceDate);
}

class DailyProjection {
  constructor(store) { this.store = store; }

  query(input = {}) {
    const query = { projection_id: 'daily', date: input.date || isoDateToday(), projeto: input.projeto ?? null, limit: input.limit ?? 100 };
    validateProjectionQuery(query);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(query.date)) throw new Error('DATE_FILTER_INVALID');
    const tasks = this.store.listTasks();
    const allBlocks = this.store.listTimeBlocks();
    const blocks = allBlocks.filter((block) => blockMatchesDate(block, query.date) && (!query.projeto || block.projeto === query.projeto));
    const notes = this.store.listApontamentos().filter((note) => !query.projeto || note.projeto === query.projeto);
    const session = this.store.getSession('SESSION-CURRENT');
    const taskById = new Map(tasks.map((task) => [task.id, task]));
    const doneBlocks = blocks.filter((block) => block.status === 'CONCLUIDO');
    const done = doneBlocks.slice(0, query.limit).map((block) => ({ task_id: block.task_id, projeto: block.projeto, inicio: block.inicio, fim: block.fim, duracao_horas: Number(block.duracao_horas || 0), descricao: taskById.get(block.task_id)?.descricao || block.tarefa || null }));
    const inProgress = tasks.filter((task) => task.status === 'EM_ANDAMENTO' && (!query.projeto || task.projeto === query.projeto)).slice(0, query.limit).map((task) => ({ task_id: task.id, projeto: task.projeto, descricao: task.descricao, status: task.status }));
    const result = {
      projection_id: 'daily', generated_at: new Date().toISOString(), date: query.date,
      source_refs: ['tasks', 'time_blocks', 'sessions'], filters: { date: query.date, projeto: query.projeto, limit: query.limit },
      summary: { blocks: blocks.length, hours: blocks.reduce((total, block) => total + Number(block.duracao_horas || 0), 0), events: notes.length, tasks_in_progress: inProgress.length },
      items: done, feito_hoje: done, em_andamento: inProgress, pendencias: session?.pendencias || [], proxima_acao: session?.pendencias?.[0] || null,
      diagnostics: { source_counts: { tasks: tasks.length, time_blocks: allBlocks.length, sessions: session ? 1 : 0, apontamentos: notes.length }, returned_done_count: done.length, returned_in_progress_count: inProgress.length, truncated: doneBlocks.length > done.length }
    };
    return validateProjectionResult(result);
  }
}

module.exports = { DailyProjection };
