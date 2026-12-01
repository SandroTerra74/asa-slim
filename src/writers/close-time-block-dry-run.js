const { validateCloseTimeBlockCommand, buildClosedBlock } = require('../contracts/writers/close-time-block');

class CloseTimeBlockDryRun {
  constructor({ blocks }) { this.blocks = blocks; }

  preview(command) {
    const normalized = validateCloseTimeBlockCommand(command);
    const before = this.blocks.get(normalized.block_id);
    if (!before) throw new Error('TIME_BLOCK_NOT_FOUND');
    const after = buildClosedBlock(before, normalized.evento_em, normalized.observacao);
    return { mode: 'READ_ONLY_DRY_RUN', writer: 'close-time-block', operation_id: normalized.operation_id, requested_by: normalized.requested_by, persisted: false, would_update: true, block_id: normalized.block_id, before, after, source_refs: ['contracts/time-block-v1', 'time_blocks'] };
  }
}

module.exports = { CloseTimeBlockDryRun };
