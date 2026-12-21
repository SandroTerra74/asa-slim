const crypto = require('node:crypto');
const { CommandCatalogAdapter } = require('./command-catalog-adapter');

function requestId(input) { return String(input.request_id || `REQ-${crypto.randomUUID()}`); }
function stableValue(value) {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === 'object') return Object.keys(value).sort().reduce((result, key) => { result[key] = stableValue(value[key]); return result; }, {});
  return value;
}
function signature(command, mode, args, context) {
  return JSON.stringify(stableValue({ command, mode, args, context: context || null }));
}
function envelope(input, overrides = {}) {
  return { command: overrides.command || input.command || null, status: overrides.status || 'BLOCKED', code: overrides.code || 'COMMAND_NOT_ENABLED', request_id: requestId(input), execution_mode: overrides.execution_mode || String(input.mode || 'READ_ONLY'), execution_authorized: false, writes: [], result: overrides.result || null, findings: overrides.findings || [], audit_ref: null, next_action: overrides.next_action || null };
}
class CommandGateway {
  constructor({ executors, catalog = new CommandCatalogAdapter() }) { this.executors = executors; this.catalog = catalog; this.replays = new Map(); }
  diagnose() { return this.catalog.diagnose(); }
  dispatch(input = {}) {
    const request = input && typeof input === 'object' ? input : {};
    const requested = String(request.command || '').trim();
    if (!requested) return envelope(request, { code: 'COMMAND_REQUIRED' });
    const resolution = this.catalog.resolve(requested);
    if (resolution.error_code) return envelope(request, { command: resolution.command || requested, code: resolution.error_code, findings: resolution.detail ? [{ code: resolution.error_code, detail: resolution.detail }] : [] });
    const definition = resolution.definition;
    const mode = String(request.mode || 'READ_ONLY').trim();
    const base = envelope(request, { command: definition.command, execution_mode: mode });
    const authorizationConfirmed = request.authorization && request.authorization.confirmed === true;
    const idempotencyKey = request.idempotency_key ? String(request.idempotency_key).trim() : '';
    const args = request.args && typeof request.args === 'object' ? request.args : {};
    const context = request.context && typeof request.context === 'object' ? request.context : null;
    if (mode === 'WRITE' && !authorizationConfirmed) return { ...base, code: 'AUTHORIZATION_REQUIRED' };
    if (mode === 'WRITE' && !idempotencyKey) return { ...base, code: 'IDEMPOTENCY_REQUIRED' };
    if (idempotencyKey) {
      const keySignature = signature(definition.command, mode, args, context);
      const prior = this.replays.get(idempotencyKey);
      if (prior && prior.signature !== keySignature) return { ...base, code: 'IDEMPOTENCY_CONFLICT' };
      if (prior) return { ...prior.response, status: 'REPLAY', code: 'REPLAY', request_id: requestId(request), next_action: null };
    }
    if (!definition.supported_modes.includes(mode)) return { ...base, code: 'MODE_NOT_SUPPORTED' };
    const executor = this.executors[definition.executor];
    if (!executor || typeof executor.resolve !== 'function') return { ...base, code: 'EXECUTOR_UNAVAILABLE' };
    const command = { ...args, command: definition.command, mode: 'READ_ONLY_DRY_RUN', task_id: args.task_id || request.task_id || context?.task_id || null };
    let result;
    try { result = executor.resolve(command); } catch (error) { return { ...base, code: 'EXECUTOR_FAILED', findings: [{ code: 'EXECUTOR_FAILED', detail: error.message }] }; }
    if (Array.isArray(result.writes) && result.writes.length > 0) return { ...base, code: 'WRITES_FORBIDDEN', findings: [{ code: 'WRITES_FORBIDDEN', detail: 'Read-only executor returned writes.' }] };
    const status = result.status === 'READY' ? (mode === 'DRY_RUN' ? 'PREVIEW_READY' : 'READY') : result.status === 'BLOCKED' ? 'BLOCKED' : 'REVIEW_REQUIRED';
    const response = { ...base, status, code: status === 'PREVIEW_READY' ? 'PREVIEW_READY' : status === 'READY' ? 'READY' : result.code || 'EXECUTOR_BLOCKED', result, findings: result.findings || [], next_action: result.next_action || null, writes: [] };
    if (idempotencyKey) this.replays.set(idempotencyKey, { signature: signature(definition.command, mode, args, context), response });
    return response;
  }
}

module.exports = { CommandGateway };
