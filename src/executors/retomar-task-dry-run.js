const { validateRetomarTaskCommand } = require('../contracts/executors/retomar-task');

class RetomarTaskDryRun {
  constructor({ sessions, blocks, tasks, continuity = {} }) {
    this.sessions = sessions;
    this.blocks = blocks;
    this.tasks = tasks;
    this.continuity = continuity;
  }

  preview(command) {
    const normalized = validateRetomarTaskCommand(command);
    const session = this.sessions.getCurrent();
    const task = this.tasks.get(normalized.task_id);
    const allBlocks = this.blocks.list();
    const activeBlocks = allBlocks.filter((block) => block.status === 'EM_ANDAMENTO');
    const taskBlocks = allBlocks.filter((block) => block.task_id === normalized.task_id);
    const issues = [];
    const observations = [];
    const checks = [];

    checks.push({ code: 'SESSION_EXISTS', pass: Boolean(session) });
    if (!session) issues.push('SESSION_NOT_FOUND');

    checks.push({ code: 'TASK_EXISTS', pass: Boolean(task), task_id: normalized.task_id });
    if (!task) issues.push('TASK_NOT_FOUND');

    const eligible = Boolean(task && ['PLANEJADO', 'PAUSADO', 'SUSPENSO'].includes(task.status));
    checks.push({ code: 'TASK_ELIGIBLE', pass: eligible, status: task?.status || null });
    if (task && !eligible) issues.push('TASK_NOT_ELIGIBLE');

    checks.push({ code: 'NO_ACTIVE_BLOCK', pass: activeBlocks.length === 0, active_block_ids: activeBlocks.map((block) => block.id) });
    if (activeBlocks.length) issues.push('ACTIVE_BLOCK_EXISTS');

    const taskContinuity = this.continuity[normalized.task_id] ?? task?.continuidade ?? null;
    const salvageRequired = task?.status === 'PAUSADO';
    const salvageAvailable = Boolean(taskContinuity);
    checks.push({ code: 'SALVAGE_AVAILABLE_WHEN_REQUIRED', pass: !salvageRequired || salvageAvailable, required: salvageRequired, available: salvageAvailable });
    if (salvageRequired && !salvageAvailable) issues.push('SALVAGE_REQUIRED');

    const rawSessionTask = session?.task_ativa ?? null;
    const sessionTask = rawSessionTask === null || rawSessionTask === undefined || rawSessionTask === 'null' ? null : rawSessionTask;
    const sessionTaskRecord = sessionTask ? this.tasks.get(sessionTask) : null;
    const replaceablePriorContext = Boolean(sessionTask && sessionTask !== normalized.task_id && activeBlocks.length === 0 && sessionTaskRecord && ['PLANEJADO', 'PAUSADO', 'SUSPENSO'].includes(sessionTaskRecord.status));
    const sessionAligned = !sessionTask || sessionTask === normalized.task_id || replaceablePriorContext;
    checks.push({ code: 'SESSION_TASK_ALIGNMENT', pass: sessionAligned, session_task_id: sessionTask, requested_task_id: normalized.task_id, replaceable_prior_context: replaceablePriorContext });
    if (!sessionAligned) issues.push('SESSION_TASK_DIVERGENCE');

    if (session && session.estado === 'ATIVO' && activeBlocks.length === 0) {
      observations.push('SESSION_ACTIVE_WITHOUT_ACTIVE_BLOCK');
    }
    if (replaceablePriorContext) observations.push('SESSION_TASK_CONTEXT_REPLACED');

    const priorBlock = taskBlocks[taskBlocks.length - 1] || null;
    const syntheticBlockId = `TT-DRY-RUN-${normalized.operation_id}`;
    const nextTaskStatus = task ? 'EM_ANDAMENTO' : null;
    const executable = issues.length === 0;
    const plan = {
      executable,
      block: task && executable ? {
        id: syntheticBlockId,
        task_id: task.id,
        projeto: task.projeto,
        inicio: normalized.inicio,
        from_status: priorBlock?.status || null,
        to_status: 'EM_ANDAMENTO',
        new_block: true
      } : null,
      task: task && executable ? {
        task_id: task.id,
        from_status: task.status,
        to_status: nextTaskStatus
      } : null,
      session: session && executable ? {
        from_estado: session.estado,
        to_estado: 'ATIVO',
        from_task_ativa: session.task_ativa ?? null,
        to_task_ativa: task?.id || null
      } : null,
      continuity: taskContinuity ? { action: 'PRESERVE_AND_APPEND', reference: taskContinuity } : { action: 'NOT_AVAILABLE' },
      journal: {
        operation_id: normalized.operation_id,
        before_write: 'PRE_MUTATION',
        after_write: 'COMMITTED_SYNC_PENDING',
        replay_key: normalized.operation_id
      }
    };

    return {
      mode: 'READ_ONLY_DRY_RUN',
      writer: 'retomar-task',
      operation_id: normalized.operation_id,
      requested_by: normalized.requested_by,
      persisted: false,
      status: issues.length ? 'REQUIRES_REVIEW' : 'READY',
      issues,
      observations,
      checks,
      plan,
      source_refs: ['sessions', 'time_blocks', 'tasks', 'continuity', 'operation_journal']
    };
  }
}

module.exports = { RetomarTaskDryRun };
