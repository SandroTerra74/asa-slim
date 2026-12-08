'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { assertPolicy, evaluateProjectStatus } = require('../src/queries/project-status-dry-run');

function arg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

function readJson(file) { return JSON.parse(fs.readFileSync(file, 'utf8')); }

const asaCore = arg('--asa-core', path.resolve(__dirname, '../../../asa-core'));
const policyPath = arg('--policy', path.join(asaCore, 'governance', 'config', 'project-status-policy.json'));
const statePath = arg('--state', path.join(asaCore, 'registry', 'project-status-state.json'));
const evaluatedAt = arg('--at', new Date().toISOString());
const policy = readJson(policyPath);
assertPolicy(policy);

const report = {
  mode: 'READ_ONLY_DRY_RUN',
  persisted: false,
  evaluated_at: evaluatedAt,
  policy: { schema: policy.schema, version: policy.version, threshold: policy.inactivity.threshold, unit: policy.inactivity.unit, timezone: policy.inactivity.timezone },
  source: { policy: policyPath, state: statePath },
  projects: [],
  issues: []
};

if (!fs.existsSync(statePath)) {
  report.issues.push({ code: 'PROJECT_STATUS_STATE_NOT_FOUND', action: 'REQUIRES_REVIEW', message: 'A fonte canônica não existe; nenhum status legado foi inferido.' });
} else {
  const state = readJson(statePath);
  for (const project of state.projects || []) report.projects.push(evaluateProjectStatus({ project, policy, evaluatedAt }));
}

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
