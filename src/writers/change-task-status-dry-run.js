const { validateChangeTaskStatusCommand, buildStatusChange } = require('../contracts/writers/change-task-status');

class ChangeTaskStatusDryRun {
  constructor({ tasks }) { this.tasks = tasks; }

  preview(command) {
    const normalized = validateChangeTaskStatusCommand(command);
    const before = this.tasks.get(normalized.task_id);
    if (!before) throw new Error('TASK_NOT_FOUND');
    const after = buildStatusChange(before, normalized.status, normalized.observacao);
    return {
      mode: 'READ_ONLY_DRY_RUN',
      writer: 'change-task-status',
      operation_id: normalized.operation_id,
      requested_by: normalized.requested_by,
      persisted: false,
      would_update: true,
      task_id: normalized.task_id,
      before,
      after,
      source_refs: ['contracts/task-v1', 'tasks']
    };
  }
}

module.exports = { ChangeTaskStatusDryRun };
