const { validateRegisterTimeBlockCommand } = require('../contracts/writers/register-time-block');

class RegisterTimeBlockDryRun {
  constructor({ blocks, tasks }) { this.blocks = blocks; this.tasks = tasks; }

  nextId() {
    const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = `TT-${day}-`;
    const used = this.blocks.list().map((block) => block.id).filter((id) => String(id).startsWith(prefix)).map((id) => Number(String(id).slice(prefix.length))).filter(Number.isFinite);
    const next = used.length ? Math.max(...used) + 1 : 1;
    return `${prefix}${String(next).padStart(3, '0')}`;
  }

  preview(command) {
    const normalized = validateRegisterTimeBlockCommand(command);
    const task = this.tasks.get(normalized.block.task_id);
    if (!task) throw new Error('TASK_NOT_FOUND');
    if (task.projeto !== normalized.block.projeto) throw new Error('TASK_PROJECT_MISMATCH');
    const block = { ...normalized.block, id: normalized.block.id || this.nextId() };
    if (this.blocks.get(block.id)) throw new Error('TIME_BLOCK_ID_ALREADY_EXISTS');
    return { mode: 'READ_ONLY_DRY_RUN', writer: 'register-time-block', operation_id: normalized.operation_id, requested_by: normalized.requested_by, persisted: false, would_create: true, block, task_ref: { id: task.id, projeto: task.projeto }, source_refs: ['contracts/time-block-v1', 'time_blocks', 'tasks'] };
  }
}

module.exports = { RegisterTimeBlockDryRun };
