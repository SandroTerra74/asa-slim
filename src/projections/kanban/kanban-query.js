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
      const activeBlock = taskBlocks.find((block) => block.status === 'EM_ANDAMENTO' || (!block.fim && block.status !== 'CONCLUIDO')) || null;
      return {
        task_id: task.id,
        projeto: task.projeto,
        descricao: task.descricao,
        status: task.status,
        fase: task.fase,
        gate: task.gate,
        time_blocks_count: taskBlocks.length,
        hours_total: taskBlocks.reduce((total, block) => total + Number(block.duracao_horas || 0), 0),
        apontamentos_count: taskNotes.length,
        ticket: task.ticket_ref ? {
          id: task.ticket_ref,
          status: null,
          summary: null,
          source: 'asa-core.tasklist'
        } : null,
        wbs: {
          id: task.wbs_id || null,
          source: 'asa-core.tasklist'
        },
        rastreabilidade: {
          evidencias: [],
          documentos: [],
          links: []
        },
        bloco_ativo: activeBlock ? {
          id: activeBlock.id,
          task_id: activeBlock.task_id,
          status: activeBlock.status,
          inicio: activeBlock.inicio,
          fim: activeBlock.fim,
          observacao: activeBlock.observacao,
          source: activeBlock.origem || 'asa-core.time_tracking'
        } : null,
        apontamentos: taskNotes.map((note) => ({
          id: note.id,
          task_id: note.task_id,
          titulo: note.titulo,
          conteudo: note.conteudo,
          status: note.status,
          criado_em: note.criado_em,
          atualizado_em: note.atualizado_em,
          origem: note.origem
        }))
      };
    });
    const result = {
      projection_id: 'kanban',
      generated_at: new Date().toISOString(),
      source_refs: ['tasks', 'time_blocks', 'apontamentos', 'traceability_not_imported'],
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
