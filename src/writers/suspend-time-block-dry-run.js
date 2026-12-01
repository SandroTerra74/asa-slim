const { validateSuspendTimeBlockCommand, buildSuspendedBlock } = require('../contracts/writers/suspend-time-block');

class SuspendTimeBlockDryRun {
  constructor({ blocks }) { this.blocks = blocks; }

  preview(command) {
    const normalized = validateSuspendTimeBlockCommand(command);
    const before = this.blocks.get(normalized.block_id);
    if (!before) throw new Error('TIME_BLOCK_NOT_FOUND');
    const after = buildSuspendedBlock(before, normalized.evento_em, normalized.motivo);
    return { mode: 'READ_ONLY_DRY_RUN', writer: 'suspend-time-block', operation_id: normalized.operation_id, requested_by: normalized.requested_by, persisted: false, would_update: true, block_id: normalized.block_id, before, after, source_refs: ['contracts/time-block-v1', 'time_blocks'] };
  }
}

module.exports = { SuspendTimeBlockDryRun };
