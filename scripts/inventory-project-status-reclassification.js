'use strict';

const fs = require('node:fs');
const path = require('node:path');

function arg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

function readJson(file) { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); }

const asaCore = arg('--asa-core', path.resolve(__dirname, '../../../asa-core'));
const statePath = path.join(asaCore, 'registry', 'project-status-state.json');
const state = readJson(statePath);
const trackingPath = path.join(asaCore, 'registry', 'time_tracking.json');
const tracking = fs.existsSync(trackingPath) ? readJson(trackingPath) : { logs: [] };
const projects = state.projects.map((project) => {
  const observations = project.observations || {};
  const sourceCompleteness = Number(Boolean(observations.source_files?.manifest)) + Number(Boolean(observations.source_files?.tasklist));
  const active = tracking.logs.filter((block) => String(block.projeto) === project.project_id && String(block.status) === 'EM_ANDAMENTO').length;
  const activity = Number(Boolean(observations.activity_today));
  const recency = project.last_activity_at ? new Date(project.last_activity_at).getTime() : 0;
  const priority = active > 0 ? 'P0' : activity ? 'P1' : sourceCompleteness === 2 && recency > 0 ? 'P2' : 'P3';
  return {
    project_id: project.project_id,
    priority,
    current_status: project.status,
    administrative_status: project.administrative_status,
    last_activity_at: project.last_activity_at,
    evidence: {
      active_block_count: active,
      activity_today: Boolean(observations.activity_today),
      task_count: observations.task_count || 0,
      block_count: observations.block_count || 0,
      source_files: observations.source_files || {}
    },
    decision: project.status,
    reviewer: project.review?.reviewer || null,
    reviewed_at: project.review?.reviewed_at || null,
    rationale: project.review?.rationale || null
  };
}).sort((a, b) => a.priority.localeCompare(b.priority) || String(b.last_activity_at || '').localeCompare(String(a.last_activity_at || '')) || a.project_id.localeCompare(b.project_id));

const queue = {
  schema: 'asa-slim.project-status-reclassification-queue',
  version: '1.0.0',
  mode: 'REVIEW_QUEUE_ONLY',
  persisted_operational_state: false,
  source_state: statePath,
  rules: { automatic_classification: false, required_decision: 'status_operational_or_remain_WAITING_REVIEW', required_evidence: true },
  summary: { total: projects.length, by_priority: projects.reduce((out, project) => { out[project.priority] = (out[project.priority] || 0) + 1; return out; }, {}), reviewed: projects.filter((project) => project.decision !== null).length, pending: projects.filter((project) => project.decision === null).length },
  projects
};

const output = JSON.stringify(queue, null, 2);
const out = arg('--out', null);
if (out) fs.writeFileSync(path.resolve(out), `${output}\n`, 'utf8');
process.stdout.write(`${output}\n`);
