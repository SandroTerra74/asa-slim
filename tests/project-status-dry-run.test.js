'use strict';

const assert = require('node:assert/strict');
const { businessDaysSince, evaluateProjectStatus } = require('../src/queries/project-status-dry-run');

const policy = {
  schema: 'asa-core.project-status-policy',
  version: '1.0.0',
  inactivity: { threshold: 5, unit: 'BUSINESS_DAYS', timezone: 'America/Sao_Paulo', workdays: [1, 2, 3, 4, 5] }
};

assert.equal(businessDaysSince('2026-12-01T12:00:00Z', '2026-12-08T12:00:00Z', [1, 2, 3, 4, 5], 'America/Sao_Paulo'), 5);
assert.equal(businessDaysSince('2026-12-01T12:00:00Z', '2026-12-01T23:00:00Z', [1, 2, 3, 4, 5], 'America/Sao_Paulo'), 0);
assert.equal(evaluateProjectStatus({ project: { project_id: 'p1', status: 'PAUSADO' }, policy, evaluatedAt: '2026-12-20T12:00:00Z' }).proposed_status, 'PAUSADO');
assert.equal(evaluateProjectStatus({ project: { project_id: 'p2', status: 'EM_ANDAMENTO', last_activity_at: '2026-12-01T12:00:00Z' }, policy, evaluatedAt: '2026-12-08T12:00:00Z' }).proposed_status, 'SEM_ANDAMENTO');
assert.equal(evaluateProjectStatus({ project: { project_id: 'p3', status: 'PLANEJADO' }, policy, evaluatedAt: '2026-12-08T12:00:00Z' }).issues.includes('PROJECT_STATUS_UNRESOLVED'), true);
assert.equal(evaluateProjectStatus({ project: { project_id: 'p4', status: null, administrative_status: 'WAITING_REVIEW' }, policy, evaluatedAt: '2026-12-08T12:00:00Z' }).issues.includes('ADMINISTRATIVE_STATUS_REQUIRED'), false);
assert.equal(evaluateProjectStatus({ project: { project_id: 'p5', status: null }, policy, evaluatedAt: '2026-12-08T12:00:00Z' }).issues[0], 'ADMINISTRATIVE_STATUS_REQUIRED');

console.log('project-status-dry-run: ok');
