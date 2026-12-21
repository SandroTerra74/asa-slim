'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { loadProfile, classifyDocument } = require('../src/document-metadata/profile-resolver');

const asaRoot = path.resolve(__dirname, '../../../asa-core');
const projectId = process.argv[2] || 'asa_core_slim';
const projectType = process.argv[3] || 'INTERNO';
const projectRoot = path.join(asaRoot, 'projects', projectId);
const transportRoot = path.join(projectRoot, '1-Documentacao', '99-Transporte');
const output = path.resolve(__dirname, `../reports/document-projection-${projectId}.json`);
const excluded = new Set(['.git', '.codex', 'node_modules']);

function walk(directory, result = []) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || excluded.has(entry.name)) continue;
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(full, result);
    else if (entry.isFile()) result.push(full);
  }
  return result;
}

function relationsFor(relativePath) {
  const normalized = relativePath.toLowerCase();
  const taskLinked = normalized.includes('decisao-estrutura-documental-migracao-slim')
    || normalized.includes('contrato-importacao-documental');
  return {
    project_id: projectId,
    relation_basis: 'directory_scope',
    task_ids: taskLinked ? ['20261201001'] : [],
    evidence_ids: [],
    decision_ids: []
  };
}

if (!fs.existsSync(projectRoot)) throw new Error(`PROJECT_ROOT_NOT_FOUND: ${projectRoot}`);
const files = walk(projectRoot).sort();
const profile = loadProfile(projectType);
const documents = files.map((fullPath) => {
  const relativePath = path.relative(projectRoot, fullPath).split(path.sep).join('/');
  const hash = crypto.createHash('sha256').update(fs.readFileSync(fullPath)).digest('hex');
  const classification = classifyDocument(relativePath, profile);
  return {
    document_id: `asa_core_slim:${relativePath}`,
    relative_path: relativePath,
    file_name: path.basename(fullPath),
    extension: path.extname(fullPath).toLowerCase(),
    exists: true,
    source_hash: `sha256:${hash}`,
    status: classification.status,
    transport_class: classification.transportClass,
    conversion_status: classification.conversionStatus,
    transport_path: classification.transportClass === 'Wiki' ? null : relativePath,
    references: [],
    relations: relationsFor(relativePath)
  };
});

const projection = {
  meta: {
    schema: 'asa-slim.document-import-pilot',
    version: '0.1.0',
    lifecycle: 'pilot',
    sunset_plan: 'Substituir por contrato versionado de importação documental após aprovação do piloto; preservar este receipt como evidência.'
  },
  project_id: projectId,
  generated_at: new Date().toISOString(),
  source_root: `projects/${projectId}`,
  transport_root: `projects/${projectId}/1-Documentacao/99-Transporte`,
  profile_type: profile.type,
  profile: {
    type: 'INTERNO',
    required_sections: ['Escopo', 'Modelagem', 'Decisoes'],
    optional_sections: ['Aceites', 'Planejamento', 'Procedimento-Classificacao-Projetos']
  },
  documents,
  review: {
    requires_manual_review: documents.filter((document) => document.status === 'unknown').map((document) => ({
      relative_path: document.relative_path,
      reason: 'DOCUMENT_STATUS_NOT_INFERRED'
    })),
    quarantine_count: documents.filter((document) => document.transport_class === 'Quarentena').length,
    migration_debt_count: documents.filter((document) => document.status === 'MIGRATION_DEBT').length,
    documents_without_secondary_links: documents.filter((document) => document.relations.task_ids.length === 0 && document.relations.evidence_ids.length === 0 && document.relations.decision_ids.length === 0).length,
    writes_performed: false
  }
};

fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, `${JSON.stringify(projection, null, 2)}\n`, 'utf8');
process.stdout.write(`${JSON.stringify({ schema: 'asa-slim.document-projection-receipt', persisted: false, project_id: projectId, documents: documents.length, output }, null, 2)}\n`);
