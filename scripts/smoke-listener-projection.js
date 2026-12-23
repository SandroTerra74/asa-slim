const assert = require('node:assert/strict');
const { ListenerProjection } = require('../src/projections/listener/listener-query');

const projection = new ListenerProjection();
const result = projection.query();
assert.equal(result.projection_id, 'listener-diagnostic');
assert.equal(result.item.contract, 'listener-diagnostic/v1');
assert.equal(result.item.status, 'LISTENING');
assert.equal(result.item.severity, 'INFO');
assert.equal(result.item.diagnostic.code, 'LISTENER_CONFIRMED');
assert.equal(result.read_only, true);
assert.deepEqual(result.writes, []);
assert.equal(result.item.read_only, true);
assert.deepEqual(result.item.writes, []);
assert.equal(typeof result.freshness.fresh, 'boolean');
console.log(JSON.stringify({ status: 'OK', projection: result.projection_id, state: result.item.status, code: result.item.diagnostic.code, fresh: result.freshness.fresh, writes: result.writes.length }));
