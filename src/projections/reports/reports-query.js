const { validateProjectionQuery, validateProjectionResult } = require('../../contracts/projection');

class ReportsProjection {
  constructor(store) { this.store = store; }

  query(input = {}) {
    const query = { projection_id: 'reports', projeto: null, status: null, limit: 100, ...input };
    validateProjectionQuery(query);
    const tasks = this.store.listTasks();
    const allBlocks = this.store.listTimeBlocks();
    const blocks = allBlocks.filter((block) => (!query.projeto || block.projeto === query.projeto) && (!query.status || block.status === query.status));
    const groups = blocks.reduce((map, block) => {
      const key = block.projeto || 'SEM_PROJETO';
      if (!map[key]) map[key] = { projeto: key, blocks: 0, hours: 0, em_andamento: 0, pausados: 0, concluidos: 0, suspensos: 0 };
      const item = map[key]; item.blocks += 1; item.hours += Number(block.duracao_horas || 0);
      if (block.status === 'EM_ANDAMENTO') item.em_andamento += 1;
      if (block.status === 'PAUSADO') item.pausados += 1;
      if (block.status === 'CONCLUIDO') item.concluidos += 1;
      if (block.status === 'SUSPENSO') item.suspensos += 1;
      return map;
    }, {});
    const items = Object.values(groups).sort((a, b) => b.hours - a.hours || a.projeto.localeCompare(b.projeto)).slice(0, query.limit);
    const result = {
      projection_id: 'reports', generated_at: new Date().toISOString(), source_refs: ['time_blocks', 'tasks'], filters: { projeto: query.projeto, status: query.status, limit: query.limit }, items,
      summary: { total_hours: blocks.reduce((total, block) => total + Number(block.duracao_horas || 0), 0), total_blocks: blocks.length, projects: Object.keys(groups).length, active_blocks: blocks.filter((block) => block.status === 'EM_ANDAMENTO').length, tasks: tasks.length },
      distribution: { by_status: blocks.reduce((map, block) => { map[block.status] = (map[block.status] || 0) + 1; return map; }, {}) },
      diagnostics: { source_counts: { tasks: tasks.length, time_blocks: allBlocks.length }, returned_project_count: items.length, truncated: Object.keys(groups).length > items.length }
    };
    return validateProjectionResult(result);
  }
}

module.exports = { ReportsProjection };
