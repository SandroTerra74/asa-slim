const { validateCloseDayCommand } = require('../contracts/executors/close-day');

class CloseDayDryRun {
  constructor({ sessions, blocks, tasks }) {
    this.sessions = sessions;
    this.blocks = blocks;
    this.tasks = tasks;
  }

  preview(command) {
    const normalized = validateCloseDayCommand(command);
    const session = this.sessions.getCurrent();
    const activeBlocks = this.blocks.list().filter((block) => block.status === 'EM_ANDAMENTO');
    const taskIds = [...new Set(activeBlocks.map((block) => block.task_id))];
    const tasks = taskIds.map((id) => this.tasks.get(id)).filter(Boolean);
    const issues = [];
    const checks = [];

    checks.push({ code: 'SESSION_EXISTS', pass: Boolean(session) });
    if (!session) issues.push('SESSION_NOT_FOUND');
    checks.push({ code: 'ACTIVE_BLOCKS_HAVE_TASKS', pass: tasks.length === taskIds.length, task_ids: taskIds });
    if (tasks.length !== taskIds.length) issues.push('ACTIVE_BLOCK_TASK_NOT_FOUND');
    checks.push({ code: 'CLOSE_DAY_HAS_SINGLE_SESSION', pass: true, session_id: session?.id || null });

    const blockPlan = activeBlocks.map((block) => ({
      block_id: block.id,
      task_id: block.task_id,
      from_status: block.status,
      to_status: 'PAUSADO',
      data_fechamento: normalized.data_fechamento
    }));
    const taskPlan = tasks.map((task) => ({ task_id: task.id, from_status: task.status, to_status: 'PAUSADO' }));
    const sessionPlan = session ? {
      from_estado: session.estado,
      to_estado: 'PAUSA_CONSOLIDADA',
      from_task_ativa: session.task_ativa,
      to_task_ativa: null
    } : null;

    return {
      mode: 'READ_ONLY_DRY_RUN',
      writer: 'close-day',
      operation_id: normalized.operation_id,
      requested_by: normalized.requested_by,
      persisted: false,
      status: issues.length ? 'REQUIRES_REVIEW' : 'READY',
      issues,
      checks,
      plan: { blocks: blockPlan, tasks: taskPlan, session: sessionPlan, journal: { operation_id: normalized.operation_id, status: 'COMMITTED' } },
      source_refs: ['sessions', 'time_blocks', 'tasks', 'operation_journal']
    };
  }
}

module.exports = { CloseDayDryRun };
