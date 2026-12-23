class ResumeSalvageExecutor {
  constructor({ sessions, blocks, tasks }) {
    this.sessions = sessions;
    this.blocks = blocks;
    this.tasks = tasks;
  }

  resolve(command = {}) {
    const requestedCommand = command.command;
    const normalizedCommand = requestedCommand === 'salvage:resume' ? 'resume:salvage' : requestedCommand;
    const mode = command.mode || 'READ_ONLY_DRY_RUN';
    const requestedTaskId = command.task_id ? String(command.task_id) : null;
    const session = this.sessions.getCurrent();
    const sessionTaskId = session && session.task_ativa && session.task_ativa !== 'null' ? String(session.task_ativa) : null;
    const taskId = requestedTaskId || sessionTaskId;
    const resolutionScope = requestedTaskId ? 'EXPLICIT_TASK' : 'ACTIVE_SESSION_TASK';
    const base = {
      command: 'resume:salvage', requested_command: requestedCommand || 'resume:salvage', mode, read_only: true, execution_authorized: false,
      resolution_scope: resolutionScope, task_id: taskId, session_task_id: sessionTaskId,
      writes: [], source_refs: ['sessions', 'tasks', 'time_blocks', 'operation_journal']
    };
    if (normalizedCommand && normalizedCommand !== 'resume:salvage') return { ...base, status: 'BLOCKED', classification: 'COMMAND_INVALID', code: 'COMMAND_INVALID' };
    if (mode !== 'READ_ONLY_DRY_RUN') return { ...base, status: 'BLOCKED', classification: 'READ_ONLY_MODE_REQUIRED', code: 'READ_ONLY_MODE_REQUIRED' };
    if (!taskId) return { ...base, status: 'BLOCKED', classification: 'TASK_SELECTION_REQUIRED', code: 'TASK_SELECTION_REQUIRED', next_action: 'TASK_SELECTION_REQUIRED' };
    const task = this.tasks.get(taskId);
    if (!task) return { ...base, status: 'BLOCKED', classification: 'TASK_NOT_FOUND', code: 'TASK_NOT_FOUND', next_action: 'REVIEW_REQUIRED' };
    const allBlocks = this.blocks.list();
    const taskBlocks = allBlocks.filter((block) => String(block.task_id) === taskId);
    const activeBlocks = allBlocks.filter((block) => block.status === 'EM_ANDAMENTO');
    const continuity = task.continuidade || null;
    const priorBlock = taskBlocks[taskBlocks.length - 1] || null;
    const salvage = {
      resumo: typeof continuity === 'object' ? (continuity.resumo || continuity.summary || null) : continuity,
      pendencias: typeof continuity === 'object' && Array.isArray(continuity.pendencias) ? continuity.pendencias : [],
      decisoes: typeof continuity === 'object' && Array.isArray(continuity.decisoes) ? continuity.decisoes : [],
      evidencias: typeof continuity === 'object' && Array.isArray(continuity.evidencias) ? continuity.evidencias : [],
      proxima_acao: typeof continuity === 'object' ? (continuity.proxima_acao || continuity.next_action || null) : null,
      ultimo_bloco_id: priorBlock?.id || null
    };
    return {
      ...base, status: 'READY', classification: 'COERENTE', code: 'READY',
      task: { id: task.id, projeto: task.projeto, status: task.status },
      salvage, active_block_ids: activeBlocks.map((block) => block.id),
      next_action: activeBlocks.length ? 'CONTINUE_EXISTING_BLOCK' : 'RUN_RETOMAR_TASK',
      observations: activeBlocks.length ? ['ACTIVE_BLOCK_REQUIRES_ATTENTION'] : [],
      continuation: { ...salvage, arquivos_para_releitura: [] }
    };
  }
}

module.exports = { ResumeSalvageExecutor };
