const { validateReconcileSessionCommand } = require('../contracts/writers/reconcile-session');
const { validateSessionAlignment } = require('../contracts/session-alignment');
const { classifyReconciliation } = require('./reconcile-session-policy');

class ReconcileSessionDryRun {
  constructor({ sessions, tasks, blocks }) { this.sessions = sessions; this.tasks = tasks; this.blocks = blocks; }

  preview(command) {
    const normalized = validateReconcileSessionCommand(command);
    const session = this.sessions.getCurrent();
    const issues = [];
    const observations = [];
    const checks = [];
    if (!session) {
      issues.push('SESSION_NOT_FOUND');
      return { mode: 'READ_ONLY_DRY_RUN', writer: 'reconcile-session', operation_id: normalized.operation_id, requested_by: normalized.requested_by, persisted: false, status: 'REQUIRES_REVIEW', issues, observations, policy: classifyReconciliation(issues, observations), checks, source_refs: ['sessions', 'tasks', 'time_blocks'] };
    }
    const task = this.tasks.get(session.task_ativa);
    const activeBlocks = this.blocks.list().filter((block) => block.status === 'EM_ANDAMENTO');
    const alignment = validateSessionAlignment({ session, task, activeBlocks });
    issues.push(...alignment.issues);
    observations.push(...alignment.observations);
    checks.push(...alignment.checks);
    return { mode: 'READ_ONLY_DRY_RUN', writer: 'reconcile-session', operation_id: normalized.operation_id, requested_by: normalized.requested_by, persisted: false, status: issues.length ? 'REQUIRES_REVIEW' : 'RECONCILED', issues, observations, policy: classifyReconciliation(issues, observations), checks, session, task_ref: task ? { id: task.id, status: task.status, projeto: task.projeto } : null, active_blocks: activeBlocks, source_refs: ['sessions', 'tasks', 'time_blocks'] };
  }
}

module.exports = { ReconcileSessionDryRun };
