'use strict';

const fs = require('node:fs');
const path = require('node:path');

function arg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

function readJson(file) { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); }

const asaCore = arg('--asa-core', path.resolve(__dirname, '../../../asa-core'));
const previewPath = path.resolve(arg('--preview', path.resolve(__dirname, '../reports/project-status-migration-preview-20261208.json')));
const targetPath = path.join(asaCore, 'registry', 'project-status-state.json');
const receiptPath = path.resolve(arg('--receipt', path.resolve(__dirname, '../reports/project-status-migration-20261208-receipt.json')));
const preview = readJson(previewPath);

if (preview.schema !== 'asa-slim.project-status-migration-preview') throw new Error('MIGRATION_PREVIEW_SCHEMA_INVALID');
if (preview.persisted_operational_state !== false || preview.summary.writable_records !== 0) throw new Error('MIGRATION_PREVIEW_NOT_SAFE');
if (fs.existsSync(targetPath)) throw new Error('PROJECT_STATUS_STATE_ALREADY_EXISTS');
if (!Array.isArray(preview.projects) || preview.projects.length !== preview.summary.project_count) throw new Error('MIGRATION_PREVIEW_COUNT_INVALID');
for (const project of preview.projects) {
  if (project.disposition !== 'REQUIRES_REVIEW' || project.proposed_record.status !== null || project.proposed_record.administrative_status !== 'WAITING_REVIEW') throw new Error(`MIGRATION_RECORD_NOT_PRESERVING:${project.project_id}`);
}

const migratedAt = new Date().toISOString();
const state = {
  schema: 'asa-core.project-status-state',
  version: '1.0.0',
  updated_at: migratedAt,
  migration: { mode: 'PRESERVE_AS_IS', source_preview: previewPath, migrated_at: migratedAt, inferred_statuses: false },
  projects: preview.projects.map((project) => ({
    project_id: project.project_id,
    status: null,
    administrative_status: 'WAITING_REVIEW',
    last_activity_at: project.proposed_record.last_activity_at,
    last_transition_at: null,
    last_event: 'MIGRATION_IMPORTED_UNRESOLVED',
    source_task_id: null,
    policy_version: '1.0.0',
    alert: null,
    source_status: project.proposed_record.source_status,
    observations: project.preserved_observations,
    administrative_reason: 'NO_CANONICAL_PROJECT_STATUS'
  }))
};

fs.mkdirSync(path.dirname(targetPath), { recursive: true });
const tempPath = `${targetPath}.tmp-${process.pid}`;
fs.writeFileSync(tempPath, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
fs.renameSync(tempPath, targetPath);

const receipt = { schema: 'asa-core.project-status-migration-receipt', version: '1.0.0', mode: 'PERSISTED_MIGRATION', persisted: true, target: targetPath, source_preview: previewPath, migrated_at: migratedAt, project_count: state.projects.length, inferred_statuses: false, source_values_rewritten: false };
fs.writeFileSync(receiptPath, `${JSON.stringify(receipt, null, 2)}\n`, 'utf8');
process.stdout.write(`${JSON.stringify(receipt, null, 2)}\n`);
