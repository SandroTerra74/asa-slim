const { validateResumeTimeBlockCommand, buildResumedBlock } = require('../contracts/writers/resume-time-block');

class ResumeTimeBlockDryRun {
  constructor({ blocks, tasks }) { this.blocks = blocks; this.tasks = tasks; }

  nextId() {
    const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = `TT-${day}-`;
    const used = this.blocks.list().map((block) => block.id).filter((id) => String(id).startsWith(prefix)).map((id) => Number(String(id).slice(prefix.length))).filter(Number.isFinite);
    const next = used.length ? Math.max(...used) + 1 : 1;
    return `${prefix}${String(next).padStart(3, '0')}`;
  }

  preview(command) {
    const normalized = validateResumeTimeBlockCommand(command);
    const before = this.blocks.get(normalized.block_id);
    if (!before) throw new Error('TIME_BLOCK_NOT_FOUND');
    const task = this.tasks.get(before.task_id);
    if (!task) throw new Error('TASK_NOT_FOUND');
    if (task.projeto !== before.projeto) throw new Error('TASK_PROJECT_MISMATCH');
    const newId = this.nextId();
    const block = buildResumedBlock(before, normalized.inicio, newId, normalized.observacao);
    return { mode: 'READ_ONLY_DRY_RUN', writer: 'resume-time-block', operation_id: normalized.operation_id, requested_by: normalized.requested_by, persisted: false, would_create: true, source_block: before, new_block: block, task_ref: { id: task.id, projeto: task.projeto }, source_refs: ['contracts/time-block-v1', 'time_blocks', 'tasks'] };
  }
}

module.exports = { ResumeTimeBlockDryRun };
