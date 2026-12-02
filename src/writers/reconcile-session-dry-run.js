const { validateReconcileSessionCommand } = require('../contracts/writers/reconcile-session');
const { classifyReconciliation } = require('./reconcile-session-policy');

class ReconcileSessionDryRun {
  constructor({ sessions, tasks, blocks }) { this.sessions = sessions; this.tasks = tasks; this.blocks = blocks; }

  preview(command) {
    const normalized = validateReconcileSessionCommand(command);
    const session = this.sessions.getCurrent();
    const issues = [];
    const checks = [];
    if (!session) {
      issues.push('SESSION_NOT_FOUND');
      return { mode: 'READ_ONLY_DRY_RUN', writer: 'reconcile-session', operation_id: normalized.operation_id, requested_by: normalized.requested_by, persisted: false, status: 'REQUIRES_REVIEW', issues, policy: classifyReconciliation(issues), checks, source_refs: ['sessions', 'tasks', 'time_blocks'] };
    }
    const task = this.tasks.get(session.task_ativa);
    checks.push({ code: 'ACTIVE_TASK_EXISTS', pass: Boolean(task), task_id: session.task_ativa });
    if (!task) issues.push('ACTIVE_TASK_NOT_FOUND');
    const activeBlocks = this.blocks.list().filter((block) => block.status === 'EM_ANDAMENTO');
    const activeForTask = activeBlocks.filter((block) => block.task_id === session.task_ativa);
    checks.push({ code: 'ACTIVE_BLOCK_FOR_SESSION_TASK', pass: activeForTask.length > 0, count: activeForTask.length });
    if (session.estado === 'ATIVO' && activeForTask.length === 0) issues.push('SESSION_ACTIVE_TASK_WITHOUT_ACTIVE_BLOCK');
    const mismatches = activeBlocks.filter((block) => block.task_id !== session.task_ativa).map((block) => ({ block_id: block.id, task_id: block.task_id }));
    checks.push({ code: 'ACTIVE_BLOCKS_ALIGNED', pass: mismatches.length === 0, mismatches });
    if (mismatches.length) issues.push('ACTIVE_BLOCK_TASK_MISMATCH');
    if (task && session.estado === 'ATIVO' && task.status !== 'EM_ANDAMENTO') issues.push('SESSION_TASK_STATUS_MISMATCH');
    return { mode: 'READ_ONLY_DRY_RUN', writer: 'reconcile-session', operation_id: normalized.operation_id, requested_by: normalized.requested_by, persisted: false, status: issues.length ? 'REQUIRES_REVIEW' : 'RECONCILED', issues, policy: classifyReconciliation(issues), checks, session, task_ref: task ? { id: task.id, status: task.status, projeto: task.projeto } : null, active_blocks: activeBlocks, source_refs: ['sessions', 'tasks', 'time_blocks'] };
  }
}

module.exports = { ReconcileSessionDryRun };
