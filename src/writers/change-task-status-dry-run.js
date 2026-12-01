const { validateChangeTaskStatusCommand, buildStatusChange } = require('../contracts/writers/change-task-status');

class ChangeTaskStatusDryRun {
  constructor({ tasks, blocks }) { this.tasks = tasks; this.blocks = blocks; }

  preview(command) {
    const normalized = validateChangeTaskStatusCommand(command);
    const before = this.tasks.get(normalized.task_id);
    if (!before) throw new Error('TASK_NOT_FOUND');
    const activeBlocks = this.blocks.list().filter((block) => block.task_id === normalized.task_id && block.status === 'EM_ANDAMENTO');
    if (normalized.status === 'EM_ANDAMENTO' && activeBlocks.length === 0) throw new Error('TASK_ACTIVE_BLOCK_REQUIRED');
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
      active_block_refs: activeBlocks.map((block) => block.id),
      source_refs: ['contracts/task-v1', 'tasks']
    };
  }
}

module.exports = { ChangeTaskStatusDryRun };
