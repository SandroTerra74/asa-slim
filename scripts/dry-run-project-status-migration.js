'use strict';

const fs = require('node:fs');
const path = require('node:path');

function arg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

function readJson(file) { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); }

const inventoryPath = path.resolve(arg('--inventory', path.resolve(__dirname, '../reports/project-status-inventory-20261208.json')));
const report = readJson(inventoryPath);
const preview = {
  schema: 'asa-slim.project-status-migration-preview',
  version: '1.0.0',
  mode: 'READ_ONLY_DRY_RUN',
  persisted_operational_state: false,
  source_inventory: inventoryPath,
  evaluated_at: report.evaluated_at,
  policy_state: { canonical_state_created: false, migration_mode: 'PRESERVE_AS_IS', infer_legacy_status: false, rewrite_source_values: false },
  summary: { project_count: report.projects.length, candidates: report.projects.length, requires_review: report.projects.length, writable_records: 0 },
  projects: report.projects.map((project) => ({
    project_id: project.project_id,
    disposition: 'REQUIRES_REVIEW',
    proposed_record: {
      project_id: project.project_id,
      status: null,
      administrative_status: 'WAITING_REVIEW',
      source_status: project.observed_manifest_status,
      last_activity_at: project.last_observed_activity_at,
      alert: null
    },
    preserved_observations: {
      task_count: project.task_count,
      task_status_counts: project.task_status_counts,
      block_count: project.block_count,
      activity_today: project.activity_today,
      source_files: project.source_files
    },
    reasons: ['NO_CANONICAL_PROJECT_STATUS', 'NO_STATUS_INFERENCE_ALLOWED', ...(project.reasons || []).filter((reason) => reason.endsWith('_NOT_FOUND'))]
  }))
};

const output = JSON.stringify(preview, null, 2);
const out = arg('--out', null);
if (out) fs.writeFileSync(path.resolve(out), `${output}\n`, 'utf8');
process.stdout.write(`${output}\n`);
