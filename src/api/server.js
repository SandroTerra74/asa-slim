const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../storage/sqlite-wasm');
const { ApontamentoRepository } = require('../objects/apontamento/apontamento-repository');
const { TaskRepository } = require('../objects/task/task-repository');
const { ProjectionQueryService } = require('../projections/projection-query-service');
const { ProjectQueryService } = require('../queries/project-query-service');
const { ProjectStatusQueryService } = require('../queries/project-status-query-service');
const { GovernanceQueryService } = require('../queries/governance-query-service');
const { RegisterApontamentoWriter } = require('../writers/register-apontamento-writer');
const { UpdateApontamentoWriter } = require('../writers/update-apontamento-writer');
const { InactivateApontamentoWriter } = require('../writers/inactivate-apontamento-writer');
const { ConvertApontamentoWriter } = require('../writers/convert-apontamento-writer');
const { RegisterTaskDryRun } = require('../writers/register-task-dry-run');
const { RegisterTaskWriter } = require('../writers/register-task-writer');
const { UpdateTaskDryRun } = require('../writers/update-task-dry-run');
const { UpdateTaskWriter } = require('../writers/update-task-writer');
const { ChangeTaskStatusDryRun } = require('../writers/change-task-status-dry-run');
const { ChangeTaskStatusWriter } = require('../writers/change-task-status-writer');
const { RegisterTimeBlockDryRun } = require('../writers/register-time-block-dry-run');
const { RegisterTimeBlockWriter } = require('../writers/register-time-block-writer');
const { PauseTimeBlockDryRun } = require('../writers/pause-time-block-dry-run');
const { PauseTimeBlockWriter } = require('../writers/pause-time-block-writer');
const { ResumeTimeBlockDryRun } = require('../writers/resume-time-block-dry-run');
const { ResumeTimeBlockWriter } = require('../writers/resume-time-block-writer');
const { CloseTimeBlockDryRun } = require('../writers/close-time-block-dry-run');
const { CloseTimeBlockWriter } = require('../writers/close-time-block-writer');
const { SuspendTimeBlockDryRun } = require('../writers/suspend-time-block-dry-run');
const { SuspendTimeBlockWriter } = require('../writers/suspend-time-block-writer');
const { SaveSessionDryRun } = require('../writers/save-session-dry-run');
const { SaveSessionWriter } = require('../writers/save-session-writer');
const { ReconcileSessionDryRun } = require('../writers/reconcile-session-dry-run');
const { RetomarTaskDryRun } = require('../executors/retomar-task-dry-run');
const { RetomarTaskWriter } = require('../executors/retomar-task-writer');
const { ResumeSalvageExecutor } = require('../executors/resume-salvage');
const { CommandGateway } = require('../execution/command-gateway');
const { CommandCatalogAdapter } = require('../execution/command-catalog-adapter');

const port = Number(process.env.ASA_SLIM_PORT || 8788);
const webIndex = path.resolve(__dirname, '../web/index.html');
const webDaily = path.resolve(__dirname, '../web/daily.html');
const webKiViewer = path.resolve(__dirname, '../web/ki-viewer.html');
const webReports = path.resolve(__dirname, '../web/reports.html');
const webProjects = path.resolve(__dirname, '../web/projects.html');
const webWbs = path.resolve(__dirname, '../web/wbs.html');
const webDocuments = path.resolve(__dirname, '../web/documents.html');
const webProjectStatus = path.resolve(__dirname, '../web/project-status.html');
const webGovernance = path.resolve(__dirname, '../web/governance.html');
const webListener = path.resolve(__dirname, '../web/listener.html');
const webApontamentos = path.resolve(__dirname, '../web/apontamentos.html');
const webApontamentoEditar = path.resolve(__dirname, '../web/apontamentos-editar.html');
const webApontamentoInativar = path.resolve(__dirname, '../web/apontamentos-inativar.html');
const webApontamentoConverter = path.resolve(__dirname, '../web/apontamentos-converter.html');
// O servidor apenas abre o armazenamento; persistência ocorre exclusivamente
// pelos writers explícitos, evitando gravação durante o startup read-only.
const store = new SqliteWasmStore({ dataDir: process.env.ASA_SLIM_DATA_DIR, persistOnOpen: false });
let apontamentos;
let projectionQuery;
let projectQuery;
let projectStatusQuery;
let governanceQuery;
let registerApontamento;
let updateApontamento;
let inactivateApontamento;
let convertApontamento;
let registerTaskDryRun;
let registerTask;
let updateTaskDryRun;
let updateTask;
let changeTaskStatusDryRun;
let changeTaskStatus;
let registerTimeBlockDryRun;
let registerTimeBlock;
let pauseTimeBlockDryRun;
let pauseTimeBlock;
let resumeTimeBlockDryRun;
let resumeTimeBlock;
let closeTimeBlockDryRun;
let closeTimeBlock;
let suspendTimeBlockDryRun;
let suspendTimeBlock;
let saveSessionDryRun;
let saveSession;
let reconcileSessionDryRun;
let retomarTaskDryRun;
let retomarTask;
let resumeSalvage;
let commandGateway;

function sendJson(response, status, body) {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload)
  });
  response.end(payload);
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.setEncoding('utf8');
    request.on('data', (chunk) => { body += chunk; });
    request.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch (error) { reject(Object.assign(new Error('INVALID_JSON'), { cause: error })); }
    });
    request.on('error', reject);
  });
}

async function handler(request, response) {
  try {
    const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
    if (request.method === 'GET' && url.pathname === '/') {
      const page = fs.readFileSync(webIndex, 'utf8');
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': Buffer.byteLength(page) });
      response.end(page);
      return;
    }
    if (request.method === 'GET' && url.pathname === '/daily') {
      const page = fs.readFileSync(webDaily, 'utf8');
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': Buffer.byteLength(page) });
      response.end(page);
      return;
    }
    if (request.method === 'GET' && url.pathname === '/ki-viewer') {
      const page = fs.readFileSync(webKiViewer, 'utf8');
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': Buffer.byteLength(page) });
      response.end(page);
      return;
    }
    if (request.method === 'GET' && url.pathname === '/reports') {
      const page = fs.readFileSync(webReports, 'utf8');
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': Buffer.byteLength(page) });
      response.end(page);
      return;
    }
    if (request.method === 'GET' && url.pathname === '/projects') {
      const page = fs.readFileSync(webProjects, 'utf8');
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': Buffer.byteLength(page) });
      response.end(page);
      return;
    }
    if (request.method === 'GET' && url.pathname === '/wbs') {
      const page = fs.readFileSync(webWbs, 'utf8');
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': Buffer.byteLength(page) });
      response.end(page);
      return;
    }
    if (request.method === 'GET' && url.pathname === '/documents') {
      const page = fs.readFileSync(webDocuments, 'utf8');
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': Buffer.byteLength(page) });
      response.end(page);
      return;
    }
    if (request.method === 'GET' && url.pathname === '/project-status') {
      const page = fs.readFileSync(webProjectStatus, 'utf8');
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': Buffer.byteLength(page) });
      response.end(page);
      return;
    }
    if (request.method === 'GET' && url.pathname === '/governance') {
      const page = fs.readFileSync(webGovernance, 'utf8');
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': Buffer.byteLength(page) });
      response.end(page);
      return;
    }
    if (request.method === 'GET' && url.pathname === '/listener') {
      const page = fs.readFileSync(webListener, 'utf8');
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': Buffer.byteLength(page) });
      response.end(page);
      return;
    }
    if (request.method === 'GET' && url.pathname === '/apontamentos') {
      const page = fs.readFileSync(webApontamentos, 'utf8');
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': Buffer.byteLength(page) });
      response.end(page);
      return;
    }
    if (request.method === 'GET' && url.pathname === '/apontamentos/editar') {
      const page = fs.readFileSync(webApontamentoEditar, 'utf8');
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': Buffer.byteLength(page) });
      response.end(page);
      return;
    }
    if (request.method === 'GET' && url.pathname === '/apontamentos/inativar') {
      const page = fs.readFileSync(webApontamentoInativar, 'utf8');
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': Buffer.byteLength(page) });
      response.end(page);
      return;
    }
    if (request.method === 'GET' && url.pathname === '/apontamentos/converter') {
      const page = fs.readFileSync(webApontamentoConverter, 'utf8');
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': Buffer.byteLength(page) });
      response.end(page);
      return;
    }
    if (request.method === 'GET' && url.pathname === '/health') {
      return sendJson(response, 200, { status: 'ok', storage: 'sqlite-wasm' });
    }
    if (request.method === 'GET' && url.pathname === '/api/apontamentos') {
      return sendJson(response, 200, { items: store.listApontamentos() });
    }
    if (request.method === 'GET' && url.pathname === '/api/projects') {
      const limitParam = url.searchParams.get('limit');
      return sendJson(response, 200, projectQuery.query({ status: url.searchParams.get('status') || null, reconciliacao_status: url.searchParams.get('reconciliacao_status') || null, limit: limitParam ? Number(limitParam) : 100 }));
    }
    if (request.method === 'GET' && url.pathname === '/api/document-metadata') {
      const projectId = url.searchParams.get('project_id') || null;
      const items = store.listDocumentMetadata(projectId);
      return sendJson(response, 200, { schema: 'asa-slim.document-metadata-query.v1', read_only: true, project_id: projectId, summary: { total: items.length, migration_debt: items.filter((item) => item.status === 'MIGRATION_DEBT').length, accepted: items.filter((item) => item.status === 'accepted').length, reviewed: items.filter((item) => item.status === 'reviewed').length, quarantine: items.filter((item) => item.transport_class === 'Quarentena').length }, items });
    }
    if (request.method === 'GET' && url.pathname === '/api/project-status') {
      return sendJson(response, 200, projectStatusQuery.query({ status: url.searchParams.get('status') || null, administrative_status: url.searchParams.get('administrative_status') || null, limit: url.searchParams.get('limit') ? Number(url.searchParams.get('limit')) : 100 }));
    }
    if (request.method === 'GET' && url.pathname === '/api/governance') {
      return sendJson(response, 200, governanceQuery.query());
    }
    if (request.method === 'GET' && url.pathname === '/api/projections/kanban') {
      const limitParam = url.searchParams.get('limit');
      const query = {
        projeto: url.searchParams.get('projeto') || null,
        status: url.searchParams.get('status') || null,
        limit: limitParam ? Number(limitParam) : 100
      };
      return sendJson(response, 200, projectionQuery.query('kanban', query));
    }
    if (request.method === 'GET' && url.pathname === '/api/projections/daily') {
      const limitParam = url.searchParams.get('limit');
      const query = { date: url.searchParams.get('date') || undefined, projeto: url.searchParams.get('projeto') || null, limit: limitParam ? Number(limitParam) : 100 };
      return sendJson(response, 200, projectionQuery.query('daily', query));
    }
    if (request.method === 'GET' && url.pathname === '/api/projections/ki-viewer') {
      const limitParam = url.searchParams.get('limit');
      const query = { projeto: url.searchParams.get('projeto') || null, status: url.searchParams.get('status') || null, limit: limitParam ? Number(limitParam) : 100 };
      return sendJson(response, 200, projectionQuery.query('ki-viewer', query));
    }
    if (request.method === 'GET' && url.pathname === '/api/projections/reports') {
      const limitParam = url.searchParams.get('limit');
      const query = { projeto: url.searchParams.get('projeto') || null, status: url.searchParams.get('status') || null, limit: limitParam ? Number(limitParam) : 100 };
      return sendJson(response, 200, projectionQuery.query('reports', query));
    }
    if (request.method === 'GET' && url.pathname === '/api/projections/apontamentos-inbox') {
      const limitParam = url.searchParams.get('limit');
      const query = { projeto: url.searchParams.get('projeto') || null, status: url.searchParams.get('status') || null, limit: limitParam ? Number(limitParam) : 100 };
      return sendJson(response, 200, projectionQuery.query('apontamentos-inbox', query));
    }
    if (request.method === 'GET' && url.pathname === '/api/projections/listener-diagnostic') {
      return sendJson(response, 200, projectionQuery.query('listener'));
    }
    if (request.method === 'GET' && url.pathname.startsWith('/api/projects/') && url.pathname.endsWith('/wbs')) {
      const projectId = decodeURIComponent(url.pathname.slice('/api/projects/'.length, -'/wbs'.length));
      const query = { project_id: projectId, view: url.searchParams.get('view') || 'wbs', include_unclassified: url.searchParams.get('include_unclassified') !== 'false', limit: url.searchParams.get('limit') ? Number(url.searchParams.get('limit')) : 100 };
      return sendJson(response, 200, projectionQuery.query('project-wbs', query));
    }
    if (request.method === 'GET' && url.pathname === '/api/projections/refresh') {
      const projectionId = url.searchParams.get('projection_id');
      const query = { projeto: url.searchParams.get('projeto') || null, status: url.searchParams.get('status') || null, date: url.searchParams.get('date') || undefined, limit: url.searchParams.get('limit') ? Number(url.searchParams.get('limit')) : 100 };
      return sendJson(response, 200, projectionQuery.refresh(projectionId, query));
    }
    if (request.method === 'POST' && url.pathname === '/api/apontamentos') {
      const input = await readJson(request);
      return sendJson(response, 201, { item: apontamentos.create(input) });
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/register-apontamento') {
      const result = registerApontamento.execute(await readJson(request));
      return sendJson(response, result.status === 'COMMITTED' ? 201 : 200, result);
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/update-apontamento') {
      const result = updateApontamento.execute(await readJson(request));
      return sendJson(response, result.status === 'COMMITTED' ? 200 : 200, result);
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/inactivate-apontamento') {
      const result = inactivateApontamento.execute(await readJson(request));
      return sendJson(response, 200, result);
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/convert-apontamento') {
      const result = convertApontamento.execute(await readJson(request));
      return sendJson(response, 200, result);
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/register-task/dry-run') {
      return sendJson(response, 200, registerTaskDryRun.preview(await readJson(request)));
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/register-task') {
      const result = registerTask.execute(await readJson(request));
      return sendJson(response, result.status === 'COMMITTED' ? 201 : 200, result);
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/update-task/dry-run') {
      return sendJson(response, 200, updateTaskDryRun.preview(await readJson(request)));
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/update-task') {
      const result = updateTask.execute(await readJson(request));
      return sendJson(response, 200, result);
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/change-task-status/dry-run') {
      return sendJson(response, 200, changeTaskStatusDryRun.preview(await readJson(request)));
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/change-task-status') {
      const result = changeTaskStatus.execute(await readJson(request));
      return sendJson(response, 200, result);
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/register-time-block/dry-run') {
      return sendJson(response, 200, registerTimeBlockDryRun.preview(await readJson(request)));
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/register-time-block') {
      const result = registerTimeBlock.execute(await readJson(request));
      return sendJson(response, result.status === 'COMMITTED' ? 201 : 200, result);
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/pause-time-block/dry-run') {
      return sendJson(response, 200, pauseTimeBlockDryRun.preview(await readJson(request)));
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/pause-time-block') {
      const result = pauseTimeBlock.execute(await readJson(request));
      return sendJson(response, 200, result);
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/resume-time-block/dry-run') {
      return sendJson(response, 200, resumeTimeBlockDryRun.preview(await readJson(request)));
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/resume-time-block') {
      const result = resumeTimeBlock.execute(await readJson(request));
      return sendJson(response, result.status === 'COMMITTED' ? 201 : 200, result);
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/close-time-block/dry-run') {
      return sendJson(response, 200, closeTimeBlockDryRun.preview(await readJson(request)));
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/close-time-block') {
      const result = closeTimeBlock.execute(await readJson(request));
      return sendJson(response, 200, result);
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/suspend-time-block/dry-run') {
      return sendJson(response, 200, suspendTimeBlockDryRun.preview(await readJson(request)));
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/suspend-time-block') {
      const result = suspendTimeBlock.execute(await readJson(request));
      return sendJson(response, 200, result);
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/save-session/dry-run') {
      return sendJson(response, 200, saveSessionDryRun.preview(await readJson(request)));
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/save-session') {
      const result = saveSession.execute(await readJson(request));
      return sendJson(response, 200, result);
    }
    if (request.method === 'POST' && url.pathname === '/api/writers/reconcile-session/dry-run') {
      return sendJson(response, 200, reconcileSessionDryRun.preview(await readJson(request)));
    }
    if (request.method === 'POST' && url.pathname === '/api/executors/retomar-task/dry-run') {
      return sendJson(response, 200, retomarTaskDryRun.preview(await readJson(request)));
    }
    if (request.method === 'POST' && url.pathname === '/api/executors/retomar-task') {
      const result = retomarTask.execute(await readJson(request));
      return sendJson(response, result.status === 'COMMITTED' ? 201 : 200, result);
    }
    if (request.method === 'POST' && url.pathname === '/api/executors/resume-salvage') {
      return sendJson(response, 200, resumeSalvage.resolve(await readJson(request)));
    }
    if (request.method === 'POST' && url.pathname === '/api/command-dispatch') {
      return sendJson(response, 200, commandGateway.dispatch(await readJson(request)));
    }
    if (request.method === 'GET' && url.pathname === '/api/command-catalog/diagnostics') {
      return sendJson(response, 200, commandGateway.diagnose());
    }
    return sendJson(response, 404, { error: 'NOT_FOUND' });
  } catch (error) {
    const clientErrors = ['OPERATION_PREVIOUSLY_FAILED', 'APONTAMENTO_NOT_FOUND', 'TASK_NOT_FOUND', 'TASK_PROJECT_MISMATCH', 'TASK_ID_ALREADY_EXISTS', 'TIME_BLOCK_ID_ALREADY_EXISTS', 'TIME_BLOCK_NOT_FOUND', 'TIME_BLOCK_NOT_ACTIVE', 'TIME_BLOCK_NOT_PAUSED', 'TIME_BLOCK_END_REQUIRED', 'TIME_BLOCK_DURATION_UNRESOLVED', 'TASK_ACTIVE_BLOCK_REQUIRED', 'TASK_STATUS_UNCHANGED', 'TASK_STATUS_TRANSITION_INVALID', 'NOTE_ALREADY_CONVERTED', 'NOTE_NOT_CONVERTIBLE', 'SESSION_NOT_FOUND', 'TASK_NOT_ELIGIBLE', 'ACTIVE_BLOCK_EXISTS', 'SALVAGE_REQUIRED', 'SESSION_TASK_DIVERGENCE', 'WRITE_MODE_REQUIRED'];
    const status = error.message === 'INVALID_JSON' || error.message.endsWith('_REQUIRED') || error.message.endsWith('_INVALID') || clientErrors.includes(error.message) ? 400 : 500;
    return sendJson(response, status, { error: error.message });
  }
}

async function main() {
  await store.open();
  apontamentos = new ApontamentoRepository(store);
  const tasks = new TaskRepository(store);
  projectionQuery = new ProjectionQueryService(store);
  projectQuery = new ProjectQueryService(store);
  projectStatusQuery = new ProjectStatusQueryService(store);
  governanceQuery = new GovernanceQueryService(store);
  registerApontamento = new RegisterApontamentoWriter({ store, repository: apontamentos });
  updateApontamento = new UpdateApontamentoWriter({ store, repository: apontamentos });
  inactivateApontamento = new InactivateApontamentoWriter({ store, repository: apontamentos });
  convertApontamento = new ConvertApontamentoWriter({ store, apontamentos, tasks });
  registerTaskDryRun = new RegisterTaskDryRun({ tasks });
  registerTask = new RegisterTaskWriter({ store, repository: tasks });
  updateTaskDryRun = new UpdateTaskDryRun({ tasks });
  updateTask = new UpdateTaskWriter({ store, repository: tasks });
  changeTaskStatusDryRun = new ChangeTaskStatusDryRun({ tasks, blocks: new (require('../objects/time-block/time-block-repository').TimeBlockRepository)(store) });
  changeTaskStatus = new ChangeTaskStatusWriter({ store, repository: tasks, blocks: new (require('../objects/time-block/time-block-repository').TimeBlockRepository)(store) });
  registerTimeBlockDryRun = new RegisterTimeBlockDryRun({ blocks: new (require('../objects/time-block/time-block-repository').TimeBlockRepository)(store), tasks });
  const timeBlocks = new (require('../objects/time-block/time-block-repository').TimeBlockRepository)(store);
  registerTimeBlock = new RegisterTimeBlockWriter({ store, repository: timeBlocks, tasks });
  pauseTimeBlockDryRun = new PauseTimeBlockDryRun({ blocks: timeBlocks });
  pauseTimeBlock = new PauseTimeBlockWriter({ store, repository: timeBlocks });
  resumeTimeBlockDryRun = new ResumeTimeBlockDryRun({ blocks: timeBlocks, tasks });
  resumeTimeBlock = new ResumeTimeBlockWriter({ store, repository: timeBlocks, tasks });
  closeTimeBlockDryRun = new CloseTimeBlockDryRun({ blocks: timeBlocks });
  closeTimeBlock = new CloseTimeBlockWriter({ store, repository: timeBlocks });
  suspendTimeBlockDryRun = new SuspendTimeBlockDryRun({ blocks: timeBlocks });
  suspendTimeBlock = new SuspendTimeBlockWriter({ store, repository: timeBlocks });
  saveSessionDryRun = new SaveSessionDryRun({ sessions: new (require('../objects/session/session-repository').SessionRepository)(store), tasks });
  saveSession = new SaveSessionWriter({ store, repository: new (require('../objects/session/session-repository').SessionRepository)(store), tasks });
  reconcileSessionDryRun = new ReconcileSessionDryRun({ sessions: new (require('../objects/session/session-repository').SessionRepository)(store), tasks, blocks: timeBlocks });
  const sessions = new (require('../objects/session/session-repository').SessionRepository)(store);
  retomarTaskDryRun = new RetomarTaskDryRun({ sessions, blocks: timeBlocks, tasks });
  retomarTask = new RetomarTaskWriter({ store, sessions, blocks: timeBlocks, tasks });
  resumeSalvage = new ResumeSalvageExecutor({ sessions, blocks: timeBlocks, tasks });
  commandGateway = new CommandGateway({ executors: { 'resume-salvage': resumeSalvage }, catalog: new CommandCatalogAdapter() });
  const server = http.createServer((request, response) => { handler(request, response); });
  server.listen(port, '127.0.0.1', () => {
    console.log(`ASA Core Slim listening on http://127.0.0.1:${port}`);
  });
  const shutdown = () => { server.close(() => { store.close(); process.exit(0); }); };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => { console.error(error); process.exit(1); });
