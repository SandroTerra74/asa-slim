const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');

async function main() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'asa-slim-smoke-'));
  const store = await new SqliteWasmStore({ dataDir }).open();
  const created = store.createApontamento({
    projeto: 'core_governance',
    titulo: 'Smoke test do ASA Core Slim',
    detalhes: 'Registro isolado; não pertence ao asa-core.'
  });
  const items = store.listApontamentos();
  if (items.length !== 1 || items[0].id !== created.id) throw new Error('SMOKE_ASSERTION_FAILED');
  store.close();
  console.log(JSON.stringify({ status: 'OK', storage: 'sqlite-wasm', created_id: created.id }));
}

main().catch((error) => { console.error(error); process.exit(1); });
