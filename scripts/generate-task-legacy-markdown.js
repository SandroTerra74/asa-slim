'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');

function md(value) { return String(value ?? '—').replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>'); }

async function main() {
  const dryRunPath = path.resolve(__dirname, '../reports/task-reconciliation-dry-run-20261208.json');
  const dryRun = JSON.parse(fs.readFileSync(dryRunPath, 'utf8').replace(/^\uFEFF/, ''));
  const legacyIds = new Set(dryRun.target_only.map((item) => String(item.task_id)));
  const store = await new SqliteWasmStore({ dataDir: path.resolve(__dirname, '../data'), fileName: 'asa-slim.sqlite' }).open();
  const tasks = store.listTasks().filter((task) => legacyIds.has(String(task.id))).sort((a, b) => String(a.projeto || '').localeCompare(String(b.projeto || '')) || String(a.id).localeCompare(String(b.id)));
  const groups = new Map();
  for (const task of tasks) { const key = task.projeto || 'SEM_PROJETO'; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(task); }
  const lines = [
    '# Tasks legadas somente no SQLite', '',
    '**Data:** 08/12/2026  ',
    '**Quantidade:** 108  ',
    '**Fonte da seleção:** `reports/task-reconciliation-dry-run-20261208.json`  ',
    '**Modo:** listagem analítica, sem escrita operacional', '',
    '## Como interpretar', '',
    'Estas tasks existem no SQLite, mas não foram encontradas nas tasklists atuais do `asa-core`. Elas foram preservadas para decisão de proveniência. Esta listagem não recomenda exclusão, promoção para a fonte atual ou sobrescrita.', '',
    '## Resumo por projeto', '',
    '| Projeto | Quantidade | Status | Reconciliação |', '|---|---:|---|---|'
  ];
  for (const [project, projectTasks] of groups) {
    const statuses = [...new Set(projectTasks.map((task) => task.status || '—'))].join(', ');
    const reconciliation = [...new Set(projectTasks.map((task) => task.reconciliacao_status || '—'))].join(', ');
    lines.push(`| ${md(project)} | ${projectTasks.length} | ${md(statuses)} | ${md(reconciliation)} |`);
  }
  lines.push('', '## Listagem detalhada', '');
  for (const [project, projectTasks] of groups) {
    lines.push(`### ${md(project)} (${projectTasks.length})`, '');
    for (const task of projectTasks) {
      lines.push(`#### ${md(task.id)} — ${md(task.descricao)}`, '',
        `- **Status:** ${md(task.status)}`,
        `- **Reconciliação:** ${md(task.reconciliacao_status)}`,
        `- **Origem registrada:** ${md(task.origem)}`,
        `- **ID de origem:** ${md(task.id_origem)}`,
        `- **Tipo/fluxo:** ${md(task.tipo)} / ${md(task.tipo_fluxo)}`,
        `- **WBS/fase/gate:** ${md(task.wbs_id)} / ${md(task.fase)} / ${md(task.gate)}`,
        `- **Projeto:** ${md(task.projeto)}`,
        `- **Inclusão/início/fim:** ${md(task.data_inclusao)} / ${md(task.inicio)} / ${md(task.fim)}`,
        `- **Continuidade:** ${md(task.continuidade)}`,
        `- **Observação:** ${md(task.observacao)}`, '');
    }
  }
  const out = path.resolve(__dirname, '../docs/inventory/task-legacy-only-sqlite-20261208.md');
  fs.writeFileSync(out, `${lines.join('\n')}\n`, 'utf8');
  store.close();
  process.stdout.write(JSON.stringify({ path: out, count: tasks.length, project_count: groups.size }, null, 2));
}
main().catch((error) => { console.error(error.stack || error.message); process.exitCode = 1; });
