const { validatePauseTimeBlockCommand, buildPausedBlock } = require('../contracts/writers/pause-time-block');

class PauseTimeBlockDryRun {
  constructor({ blocks }) { this.blocks = blocks; }

  preview(command) {
    const normalized = validatePauseTimeBlockCommand(command);
    const before = this.blocks.get(normalized.block_id);
    if (!before) throw new Error('TIME_BLOCK_NOT_FOUND');
    const after = buildPausedBlock(before, normalized.evento_em, normalized.observacao);
    return { mode: 'READ_ONLY_DRY_RUN', writer: 'pause-time-block', operation_id: normalized.operation_id, requested_by: normalized.requested_by, persisted: false, would_update: true, block_id: normalized.block_id, before, after, source_refs: ['contracts/time-block-v1', 'time_blocks'] };
  }
}

module.exports = { PauseTimeBlockDryRun };
