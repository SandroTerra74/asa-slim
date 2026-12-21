'use strict';

const fs = require('node:fs');
const path = require('node:path');
const profilesRoot = path.resolve(__dirname, '../contracts/project-type-profiles');

function loadProfile(type = 'INTERNO') {
  const profile = JSON.parse(fs.readFileSync(path.join(profilesRoot, `${type}.v0.1.json`), 'utf8'));
  if (profile.type !== type || !Array.isArray(profile.required_sections) || !Array.isArray(profile.transport_classes)) throw new Error('PROJECT_TYPE_PROFILE_INVALID');
  return profile;
}

function firstMatch(value, fragments = []) { return fragments.find((fragment) => value.includes(fragment.toLowerCase())) || null; }

function classifyDocument(relativePath, profile) {
  const normalized = relativePath.toLowerCase().replaceAll('\\', '/');
  const rules = profile.status_rules;
  let status = rules.fallback;
  if (firstMatch(normalized, rules.accepted_path_fragments)) status = 'accepted';
  else if (firstMatch(normalized, rules.reviewed_path_fragments)) status = 'reviewed';
  else if (firstMatch(normalized, rules.draft_path_fragments)) status = 'draft';
  let transportClass = 'Wiki';
  for (const candidate of profile.transport_classes) {
    if (candidate !== 'Wiki' && firstMatch(normalized, profile.transport_rules[candidate] || [])) { transportClass = candidate; break; }
  }
  return { status, transportClass, conversionStatus: transportClass === 'Wiki' ? 'html' : (transportClass === 'Quarentena' ? 'pending' : 'source-preserved') };
}

module.exports = { loadProfile, classifyDocument };
