'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { reconcile } = require('../src/document-metadata/reconcile');

const fixtureRoot = path.resolve(__dirname, '../test/fixtures/document-metadata/INTERNO');
const profile = JSON.parse(fs.readFileSync(path.join(fixtureRoot, 'profile.json'), 'utf8'));
assert.equal(profile.type, 'INTERNO');
assert.equal(profile.relation_basis, 'directory_scope');
for (const required of ['Escopo', 'Modelagem', 'Decisoes']) assert.ok(profile.required_sections.includes(required));
for (const scenario of ['HTML_CONVERTIBLE', 'EVIDENCE', 'EXTERNAL_REFERENCE', 'NON_HTML_SOURCE_PRESERVED', 'MIGRATION_DEBT', 'QUARANTINE', 'CROSS_PROJECT_REVIEW', 'SOURCE_HASH_CHANGED', 'SOURCE_ABSENT_PRESERVED']) assert.ok(profile.scenarios.includes(scenario));
const source = [{ document_id: 'fixture:Escopo/README.md', source_hash: 'sha256:a' }, { document_id: 'fixture:Nao-HTML/planilha.xlsx', source_hash: 'sha256:b' }];
const target = [{ document_id: 'fixture:Escopo/README.md', source_hash: 'sha256:c' }, { document_id: 'fixture:Quarentena/origem-incerta.bin', source_hash: 'sha256:d' }];
const classifications = reconcile(source, target).map((item) => item.classification);
assert.deepEqual(classifications.sort(), ['SOURCE_ABSENT_PRESERVED', 'SOURCE_HASH_CHANGED', 'NEW_SOURCE'].sort());
process.stdout.write(JSON.stringify({ status: 'OK', fixture: profile.fixture_id, scenarios: profile.scenarios.length, writes: 0 }) + '\n');
