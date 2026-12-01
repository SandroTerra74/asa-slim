const { validateSaveSessionCommand } = require('../contracts/writers/save-session');

class SaveSessionDryRun {
  constructor({ sessions, tasks }) { this.sessions = sessions; this.tasks = tasks; }

  preview(command) {
    const normalized = validateSaveSessionCommand(command);
    const task = this.tasks.get(normalized.session.task_ativa);
    if (!task) throw new Error('TASK_NOT_FOUND');
    const before = this.sessions.getCurrent();
    return { mode: 'READ_ONLY_DRY_RUN', writer: 'save-session', operation_id: normalized.operation_id, requested_by: normalized.requested_by, persisted: false, would_create: !before, would_replace_current: Boolean(before), before, after: normalized.session, task_ref: { id: task.id, projeto: task.projeto }, source_refs: ['contracts/session-v1', 'sessions', 'tasks'] };
  }
}

module.exports = { SaveSessionDryRun };
