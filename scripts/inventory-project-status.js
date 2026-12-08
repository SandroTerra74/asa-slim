'use strict';

const fs = require('node:fs');
const path = require('node:path');

function arg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

function readJson(file) { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); }

function localDateKey(value, timezone) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const values = Object.fromEntries(parts.filter((part) => part.type !== 'literal').map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function parseOperationalDate(value) {
  if (!value) return null;
  const match = String(value).match(/^(\d{2})\/(\d{2})\/(\d{4})(?: (\d{2}):(\d{2}))?$/);
  if (match) return new Date(Date.UTC(Number(match[3]), Number(match[2]) - 1, Number(match[1]), Number(match[4] || 0), Number(match[5] || 0)));
  const direct = new Date(value);
  return Number.isNaN(direct.getTime()) ? null : direct;
}

function counts(values) {
  return values.reduce((result, value) => { result[value] = (result[value] || 0) + 1; return result; }, {});
}

const asaCore = arg('--asa-core', path.resolve(__dirname, '../../../asa-core'));
const projectsRoot = path.join(asaCore, 'registry', 'projects');
const trackingPath = path.join(asaCore, 'registry', 'time_tracking.json');
const timezone = arg('--timezone', 'America/Sao_Paulo');
const evaluatedAt = arg('--at', new Date().toISOString());
const evaluatedDate = localDateKey(evaluatedAt, timezone);
const tracking = fs.existsSync(trackingPath) ? readJson(trackingPath) : { logs: [] };
const statePath = path.join(asaCore, 'registry', 'project-status-state.json');

const projects = fs.existsSync(projectsRoot) ? fs.readdirSync(projectsRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => {
  const projectId = entry.name;
  const projectRoot = path.join(projectsRoot, projectId);
  const manifestPath = path.join(projectRoot, 'manifest.json');
  const tasklistPath = path.join(projectRoot, 'tasklist.json');
  const manifest = fs.existsSync(manifestPath) ? readJson(manifestPath) : null;
  const tasklist = fs.existsSync(tasklistPath) ? readJson(tasklistPath) : { tasks: [] };
  const tasks = Array.isArray(tasklist.tasks) ? tasklist.tasks : [];
  const blocks = (tracking.logs || []).filter((block) => String(block.projeto) === projectId);
  const activeBlocks = blocks.filter((block) => String(block.status) === 'EM_ANDAMENTO');
  const datedBlocks = blocks.filter((block) => localDateKey(parseOperationalDate(block.inicio), timezone) === evaluatedDate);
  const taskDates = tasks.map((task) => parseOperationalDate(task.inicio || task.data_inclusao || task.fim)).filter(Boolean);
  const blockDates = blocks.map((block) => parseOperationalDate(block.inicio || block.fim)).filter(Boolean);
  const observedDates = [...taskDates, ...blockDates].sort((a, b) => b - a);
  const reasons = ['PROJECT_STATUS_STATE_NOT_FOUND'];
  if (!fs.existsSync(tasklistPath)) reasons.push('TASKLIST_NOT_FOUND');
  if (!fs.existsSync(manifestPath)) reasons.push('MANIFEST_NOT_FOUND');
  return {
    project_id: projectId,
    project_status: 'NÃO_RESOLVIDO',
    readiness: 'REQUIRES_REVIEW',
    reasons,
    source_files: { manifest: fs.existsSync(manifestPath), tasklist: fs.existsSync(tasklistPath) },
    observed_manifest_status: manifest ? (manifest.status ?? null) : null,
    task_count: tasks.length,
    task_status_counts: counts(tasks.map((task) => task.status || 'SEM_STATUS')),
    block_count: blocks.length,
    active_block_count: activeBlocks.length,
    activity_today: datedBlocks.length > 0,
    blocks_today: datedBlocks.length,
    last_observed_activity_at: observedDates.length ? observedDates[0].toISOString() : null
  };
}).sort((a, b) => a.project_id.localeCompare(b.project_id)) : [];

const report = {
  schema: 'asa-slim.project-status-inventory',
  version: '1.0.0',
  mode: 'READ_ONLY_INVENTORY',
  persisted_operational_state: false,
  evaluated_at: evaluatedAt,
  evaluated_date: evaluatedDate,
  timezone,
  source: { asa_core: asaCore, project_status_state_exists: fs.existsSync(statePath), policy_or_state_created: false },
  summary: { project_count: projects.length, readiness_counts: counts(projects.map((project) => project.readiness)), activity_today_count: projects.filter((project) => project.activity_today).length },
  projects
};

const output = JSON.stringify(report, null, 2);
const out = arg('--out', null);
if (out) fs.writeFileSync(path.resolve(out), `${output}\n`, 'utf8');
process.stdout.write(`${output}\n`);
