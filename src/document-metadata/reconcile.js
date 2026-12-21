'use strict';

function reconcile(sourceDocuments, targetDocuments) {
  const source = new Map(sourceDocuments.map((item) => [item.document_id, item]));
  const target = new Map(targetDocuments.map((item) => [item.document_id, item]));
  const results = [];
  for (const [id, item] of source) {
    const prior = target.get(id);
    if (!prior) results.push({ document_id: id, classification: 'NEW_SOURCE', source_hash: item.source_hash });
    else if (prior.source_hash !== item.source_hash) results.push({ document_id: id, classification: 'SOURCE_HASH_CHANGED', previous_hash: prior.source_hash, source_hash: item.source_hash });
    else results.push({ document_id: id, classification: 'UNCHANGED', source_hash: item.source_hash });
  }
  for (const [id, item] of target) {
    if (!source.has(id)) results.push({ document_id: id, classification: 'SOURCE_ABSENT_PRESERVED', previous_hash: item.source_hash });
  }
  return results.sort((a, b) => a.document_id.localeCompare(b.document_id));
}

module.exports = { reconcile };
