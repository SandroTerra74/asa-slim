const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const DEFAULT_SOURCE = path.resolve(__dirname, '../../../../asa-core/governance/config/verbs.json');
const GATEWAY_POLICY = Object.freeze({
  'resume:salvage': Object.freeze({ supported_modes: ['READ_ONLY', 'DRY_RUN'], executor: 'resume-salvage', authority: 'asa-core', writes_allowed: false })
});
const COMMAND_ALIASES = Object.freeze({ 'salvage:resume': 'resume:salvage' });

function aliasesOf(record) {
  if (Array.isArray(record.aliases)) return record.aliases.map(String).filter(Boolean);
  if (typeof record.aliases === 'string') return record.aliases.split(/\s+/).filter(Boolean);
  return [];
}

class CommandCatalogAdapter {
  constructor({ sourcePath = process.env.ASA_CORE_VERBS_PATH || DEFAULT_SOURCE, catalog = null, fsModule = fs } = {}) {
    this.sourcePath = sourcePath;
    this.catalog = catalog;
    this.fs = fsModule;
  }
  readSnapshot() {
    if (this.catalog) return { catalog: this.catalog, hash: null, source: 'in-memory' };
    const content = this.fs.readFileSync(this.sourcePath, 'utf8').replace(/^\uFEFF/, '');
    return { catalog: JSON.parse(content), hash: crypto.createHash('sha256').update(content, 'utf8').digest('hex'), source: this.sourcePath };
  }
  readCatalog() {
    return this.readSnapshot().catalog;
  }
  resolve(requested) {
    const normalizedRequested = COMMAND_ALIASES[requested] || requested;
    let snapshot;
    try { snapshot = this.readSnapshot(); } catch (error) { return { error_code: 'SOURCE_UNAVAILABLE', detail: error.message }; }
    const catalog = snapshot.catalog;
    const records = Array.isArray(catalog.commands) ? catalog.commands : Array.isArray(catalog.verbs) ? catalog.verbs : [];
    const record = records.find((item) => item.par_canonico === normalizedRequested || aliasesOf(item).includes(normalizedRequested));
    if (!record) return { error_code: 'COMMAND_NOT_FOUND' };
    const command = String(record.par_canonico || '');
    const policy = GATEWAY_POLICY[command];
    if (!policy || record.status !== 'ATIVO') return { error_code: 'COMMAND_NOT_ENABLED', command, catalog_status: record.status || null };
    return { definition: { command, aliases: aliasesOf(record), status: record.status, catalog_profile: record.perfil_acao || null, catalog_context: record.contexto || null, catalog_source: snapshot.source, catalog_hash: snapshot.hash, ...policy } };
  }
  diagnose() {
    let snapshot;
    try { snapshot = this.readSnapshot(); } catch (error) {
      return { status: 'BLOCKED', code: 'SOURCE_UNAVAILABLE', catalog_source: this.sourcePath, catalog_hash: null, commands_loaded: 0, execution_authorized: false, writes: [], findings: [{ code: 'SOURCE_UNAVAILABLE', detail: error.message }] };
    }
    const records = Array.isArray(snapshot.catalog.commands) ? snapshot.catalog.commands : Array.isArray(snapshot.catalog.verbs) ? snapshot.catalog.verbs : [];
    const findings = [];
    for (const command of Object.keys(GATEWAY_POLICY)) {
      const record = records.find((item) => item.par_canonico === command);
      if (!record) findings.push({ code: 'COMMAND_MISSING', command });
      else if (record.status !== 'ATIVO') findings.push({ code: 'COMMAND_INACTIVE', command, status: record.status || null });
    }
    return { status: findings.length ? 'BLOCKED' : 'READY', code: findings.length ? 'CATALOG_DRIFT' : 'CATALOG_READY', catalog_source: snapshot.source, catalog_hash: snapshot.hash, commands_loaded: records.length, execution_authorized: false, writes: [], findings };
  }
}

module.exports = { CommandCatalogAdapter, GATEWAY_POLICY, DEFAULT_SOURCE };
