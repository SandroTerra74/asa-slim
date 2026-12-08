'use strict';

const STATUSES = new Set(['NÃO_INICIADO', 'EM_ANDAMENTO', 'PAUSADO', 'SEM_ANDAMENTO']);
const ADMINISTRATIVE_STATUSES = new Set(['WAITING_REVIEW', 'REVIEWED']);

function assertPolicy(policy) {
  if (!policy || policy.schema !== 'asa-core.project-status-policy') throw new Error('PROJECT_STATUS_POLICY_INVALID');
  if (!Number.isInteger(policy.inactivity?.threshold) || policy.inactivity.threshold < 1) throw new Error('PROJECT_STATUS_THRESHOLD_INVALID');
  if (policy.inactivity.unit !== 'BUSINESS_DAYS') throw new Error('PROJECT_STATUS_UNIT_UNSUPPORTED');
  if (!Array.isArray(policy.inactivity.workdays) || policy.inactivity.workdays.length === 0) throw new Error('PROJECT_STATUS_WORKDAYS_INVALID');
  if (policy.inactivity.timezone !== 'America/Sao_Paulo') throw new Error('PROJECT_STATUS_TIMEZONE_UNSUPPORTED');
}

function parseDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error('PROJECT_STATUS_DATE_INVALID');
  return date;
}

function localDateKey(value, timezone) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(parseDate(value));
  const values = Object.fromEntries(parts.filter((part) => part.type !== 'literal').map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function businessDaysSince(lastActivityAt, evaluatedAt, workdays, timezone = 'America/Sao_Paulo') {
  const start = parseDate(lastActivityAt);
  const end = parseDate(evaluatedAt);
  if (end < start) return 0;
  const startKey = localDateKey(start, timezone);
  const endKey = localDateKey(end, timezone);
  const cursor = new Date(`${startKey}T00:00:00Z`);
  const endDay = new Date(`${endKey}T00:00:00Z`);
  cursor.setUTCDate(cursor.getUTCDate() + 1);
  let count = 0;
  while (cursor <= endDay) {
    const isoDay = cursor.getUTCDay() === 0 ? 7 : cursor.getUTCDay();
    if (workdays.includes(isoDay)) count += 1;
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return count;
}

function evaluateProjectStatus({ project, policy, evaluatedAt }) {
  assertPolicy(policy);
  if (!project || !project.project_id) throw new Error('PROJECT_STATUS_PROJECT_INVALID');
  const result = {
    project_id: project.project_id,
    mode: 'READ_ONLY_DRY_RUN',
    persisted: false,
    policy_version: policy.version,
    evaluated_at: evaluatedAt,
    current_status: project.status ?? null,
    proposed_status: project.status ?? null,
    event: null,
    alert: project.alert ?? null,
    issues: [],
    checks: []
  };

  if (!STATUSES.has(project.status)) {
    if (!ADMINISTRATIVE_STATUSES.has(project.administrative_status)) result.issues.push('ADMINISTRATIVE_STATUS_REQUIRED');
    result.administrative_status = project.administrative_status ?? null;
    result.issues.push('PROJECT_STATUS_UNRESOLVED');
    result.checks.push({ code: 'STATUS_IS_CANONICAL', pass: false });
    return result;
  }
  if (project.administrative_status && !ADMINISTRATIVE_STATUSES.has(project.administrative_status)) result.issues.push('ADMINISTRATIVE_STATUS_INVALID');
  result.administrative_status = project.administrative_status ?? null;
  result.checks.push({ code: 'STATUS_IS_CANONICAL', pass: true });

  if (project.status === 'PAUSADO' || project.status === 'NÃO_INICIADO') {
    result.checks.push({ code: 'NON_EXPIRING_STATUS', pass: true, status: project.status });
    return result;
  }
  if (!project.last_activity_at) {
    result.issues.push('LAST_ACTIVITY_UNRESOLVED');
    result.checks.push({ code: 'LAST_ACTIVITY_RESOLVED', pass: false });
    return result;
  }
  const days = businessDaysSince(project.last_activity_at, evaluatedAt, policy.inactivity.workdays, policy.inactivity.timezone);
  result.checks.push({ code: 'BUSINESS_DAYS_SINCE_ACTIVITY', pass: true, value: days, threshold: policy.inactivity.threshold });
  if (project.status === 'EM_ANDAMENTO' && days >= policy.inactivity.threshold) {
    result.proposed_status = 'SEM_ANDAMENTO';
    result.event = 'INACTIVITY_EXPIRED';
    result.alert = { code: 'PROJECT_INACTIVITY_REVIEW', persisted: false };
  }
  return result;
}

module.exports = { STATUSES, ADMINISTRATIVE_STATUSES, assertPolicy, businessDaysSince, evaluateProjectStatus, localDateKey };
