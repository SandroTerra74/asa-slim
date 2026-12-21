'use strict';

const assert = require('node:assert/strict');
const { reconcile } = require('../src/document-metadata/reconcile');

const base = { document_id: 'doc-1', source_hash: 'sha256:a' };
assert.equal(reconcile([base], [base])[0].classification, 'UNCHANGED');
assert.equal(reconcile([{ ...base }, { document_id: 'doc-2', source_hash: 'sha256:b' }], [base]).find((item) => item.document_id === 'doc-2').classification, 'NEW_SOURCE');
assert.equal(reconcile([{ ...base, source_hash: 'sha256:c' }], [base])[0].classification, 'SOURCE_HASH_CHANGED');
assert.equal(reconcile([], [base])[0].classification, 'SOURCE_ABSENT_PRESERVED');
process.stdout.write(JSON.stringify({ status: 'OK', scenarios: 4, writes: 0 }) + '\n');
