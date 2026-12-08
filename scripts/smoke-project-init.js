const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');
const { ProjectRepository } = require('../src/objects/project/project-repository');
const { TaskRepository } = require('../src/objects/task/task-repository');
const { ProjectInitExecutor } = require('../src/executors/project-init-executor');

async function main() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'asa-slim-project-init-'));
  const store = await new SqliteWasmStore({ dataDir, fileName: 'project-init.sqlite' }).open();
  try {
    const projects = new ProjectRepository(store); const tasks = new TaskRepository(store); const executor = new ProjectInitExecutor({ store, projects, tasks });
    const command = { operation_id: 'SMOKE-PROJECT-INIT-001', requested_by: 'smoke-test', project: { id: 'smoke-project', name: 'Projeto Smoke', type: 'operational', flow_type: 'governance' }, initial_task: { id: '20261208001', descricao: 'Preparar projeto smoke' } };
    const first = executor.execute(command);
    if (first.status !== 'COMMITTED' || first.result.project.id !== 'smoke-project' || first.result.initial_task.project_id !== 'smoke-project') throw new Error('PROJECT_INIT_COMMIT_FAILED');
    if (executor.execute(command).status !== 'REPLAY') throw new Error('PROJECT_INIT_REPLAY_FAILED');
    let conflict = null; try { executor.execute({ ...command, operation_id: 'SMOKE-PROJECT-INIT-002' }); } catch (error) { conflict = error.message; }
    if (conflict !== 'PROJECT_ID_ALREADY_EXISTS') throw new Error('PROJECT_INIT_CONFLICT_GUARD_FAILED');
    if (projects.list().length !== 1 || tasks.list().length !== 1) throw new Error('PROJECT_INIT_DUPLICATED_DATA');
    console.log(JSON.stringify({ status: 'OK', checks: ['project-scaffold', 'initial-task', 'replay', 'conflict-guard', 'counts'] }));
  } finally { store.close(); fs.rmSync(dataDir, { recursive: true, force: true }); }
}

main().catch((error) => { console.error(error.stack || error.message); process.exitCode = 1; });
