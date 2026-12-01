const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');
const { ApontamentoRepository } = require('../src/objects/apontamento/apontamento-repository');
const { TaskRepository } = require('../src/objects/task/task-repository');
const { TimeBlockRepository } = require('../src/objects/time-block/time-block-repository');
const { SessionRepository } = require('../src/objects/session/session-repository');
const { ProjectionQueryService } = require('../src/projections/projection-query-service');
const { RegisterApontamentoWriter } = require('../src/writers/register-apontamento-writer');
const { UpdateApontamentoWriter } = require('../src/writers/update-apontamento-writer');
const { InactivateApontamentoWriter } = require('../src/writers/inactivate-apontamento-writer');
const { ConvertApontamentoWriter } = require('../src/writers/convert-apontamento-writer');
const { RegisterTaskDryRun } = require('../src/writers/register-task-dry-run');
const { RegisterTaskWriter } = require('../src/writers/register-task-writer');
const { UpdateTaskDryRun } = require('../src/writers/update-task-dry-run');
const { UpdateTaskWriter } = require('../src/writers/update-task-writer');
const { ChangeTaskStatusDryRun } = require('../src/writers/change-task-status-dry-run');
const { ChangeTaskStatusWriter } = require('../src/writers/change-task-status-writer');
const { RegisterTimeBlockDryRun } = require('../src/writers/register-time-block-dry-run');
const { RegisterTimeBlockWriter } = require('../src/writers/register-time-block-writer');
const { PauseTimeBlockDryRun } = require('../src/writers/pause-time-block-dry-run');
const { PauseTimeBlockWriter } = require('../src/writers/pause-time-block-writer');
const { ResumeTimeBlockDryRun } = require('../src/writers/resume-time-block-dry-run');

async function main() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'asa-slim-smoke-'));
  const store = await new SqliteWasmStore({ dataDir }).open();
  const repository = new ApontamentoRepository(store);
  const tasks = new TaskRepository(store);
  const blocks = new TimeBlockRepository(store);
  const sessions = new SessionRepository(store);
  const created = repository.create({
    projeto: 'core_governance',
    id_origem: 'NOTE-SMOKE-001',
    titulo: 'Smoke test do ASA Core Slim',
    conteudo: 'Registro isolado; não pertence ao asa-core.',
    prioridade: 'P1',
    origem: 'smoke-test'
  });
  const items = repository.list();
  if (items[0].id_origem !== 'NOTE-SMOKE-001') throw new Error('ID_ORIGEM_PERSISTENCE_FAILED');
  const task = tasks.create({ id: '20261201001', projeto: 'asa_core_slim', descricao: 'Smoke test de task', status: 'PLANEJADO', fase: 'F0', gate: 'demanda_classificada', origem: 'smoke-test' });
  if (tasks.get(task.id).fase !== 'F0') throw new Error('TASK_PERSISTENCE_FAILED');
  const block = blocks.create({ id: 'TT-SMOKE-001', task_id: task.id, projeto: 'asa_core_slim', inicio: '01/12/2026 12:00', status: 'PAUSADO', duracao_horas: 0.5, origem: 'smoke-test' });
  if (blocks.get(block.id).status !== 'PAUSADO') throw new Error('TIME_BLOCK_PERSISTENCE_FAILED');
  const session = sessions.save({ schema_version: '1.0.0', timestamp: '2026-12-01T16:47:01Z', estado: 'ATIVO', resumo: 'Smoke test de session', pendencias: [], task_ativa: task.id, snapshot: 'smoke-session.md', encoding: 'UTF-8-no-BOM', origem: 'smoke-test' });
  if (sessions.getCurrent().id !== 'SESSION-CURRENT' || !Array.isArray(sessions.getCurrent().pendencias) || session.task_ativa !== task.id) throw new Error('SESSION_PERSISTENCE_FAILED');
  const projectionQuery = new ProjectionQueryService(store);
  const projection = projectionQuery.query('kanban', { projeto: 'asa_core_slim', limit: 10 });
  if (projection.projection_id !== 'kanban' || projection.items.length !== 1 || projection.diagnostics.source_counts.tasks !== 1) throw new Error('KANBAN_PROJECTION_FAILED');
  const daily = projectionQuery.query('daily', { date: '2026-12-01', projeto: 'asa_core_slim', limit: 10 });
  if (daily.projection_id !== 'daily' || daily.summary.blocks !== 1 || daily.source_refs.indexOf('sessions') < 0) throw new Error('DAILY_PROJECTION_FAILED');
  const kiViewer = projectionQuery.query('ki-viewer', { projeto: 'asa_core_slim', limit: 10 });
  if (kiViewer.projection_id !== 'ki-viewer' || !kiViewer.session || kiViewer.active_blocks.length !== 0) throw new Error('KI_VIEWER_PROJECTION_FAILED');
  const reports = projectionQuery.query('reports', { projeto: 'asa_core_slim', limit: 10 });
  if (reports.projection_id !== 'reports' || reports.summary.total_blocks !== 1 || reports.items[0].projeto !== 'asa_core_slim') throw new Error('REPORTS_PROJECTION_FAILED');
  const refreshed = projectionQuery.refresh('kanban', { projeto: 'asa_core_slim', limit: 10 });
  if (refreshed.operation !== 'READ_ONLY_REFRESH' || refreshed.persisted !== false) throw new Error('PROJECTION_REFRESH_FAILED');
  const writer = new RegisterApontamentoWriter({ store, repository });
  const command = { operation_id: 'SMOKE-REGISTER-001', requested_by: 'smoke-test', payload: { projeto: 'asa_core_slim', titulo: 'Smoke register writer', conteudo: 'Registro idempotente de teste', prioridade: 'P2' } };
  const written = writer.execute(command);
  const replay = writer.execute(command);
  if (written.status !== 'COMMITTED' || replay.status !== 'REPLAY' || items.length !== 1) throw new Error('REGISTER_APONTAMENTO_WRITER_FAILED');
  const updater = new UpdateApontamentoWriter({ store, repository });
  const updateCommand = { operation_id: 'SMOKE-UPDATE-001', note_id: written.item.id, requested_by: 'smoke-test', payload: { titulo: 'Smoke register writer atualizado', conteudo: 'Detalhamento atualizado', prioridade: 'P1' } };
  const updated = updater.execute(updateCommand);
  const updateReplay = updater.execute(updateCommand);
  if (updated.status !== 'COMMITTED' || updateReplay.status !== 'REPLAY' || repository.get(written.item.id).titulo !== 'Smoke register writer atualizado') throw new Error('UPDATE_APONTAMENTO_WRITER_FAILED');
  const conversionNote = writer.execute({ operation_id: 'SMOKE-REGISTER-CONVERT-001', requested_by: 'smoke-test', payload: { projeto: 'asa_core_slim', titulo: 'Smoke conversion writer', conteudo: 'Nota destinada à conversão', prioridade: 'P2' } });
  const converter = new ConvertApontamentoWriter({ store, apontamentos: repository, tasks });
  const convertCommand = { operation_id: 'SMOKE-CONVERT-001', note_id: conversionNote.item.id, inicio: '01/12/2026 13:00', confirm: true, requested_by: 'smoke-test' };
  const converted = converter.execute(convertCommand);
  const convertReplay = converter.execute(convertCommand);
  const convertedItem = repository.get(conversionNote.item.id);
  if (converted.status !== 'COMMITTED' || convertReplay.status !== 'REPLAY' || convertedItem.status !== 'CONVERTIDA_EM_TASK' || convertedItem.task_id !== converted.task.id || converted.task.status !== 'PLANEJADO') throw new Error('CONVERT_APONTAMENTO_WRITER_FAILED');
  const taskCountBeforeDryRun = tasks.list().length;
  const taskDryRun = new RegisterTaskDryRun({ tasks });
  const taskPreview = taskDryRun.preview({ operation_id: 'SMOKE-TASK-DRY-RUN-001', mode: 'READ_ONLY_DRY_RUN', requested_by: 'smoke-test', payload: { id: '20261201999', projeto: 'asa_core_slim', descricao: 'Smoke task dry-run', status: 'PLANEJADO', origem: 'smoke-test' } });
  if (taskPreview.persisted !== false || taskPreview.would_create !== true || taskPreview.task.id !== '20261201999' || tasks.list().length !== taskCountBeforeDryRun) throw new Error('REGISTER_TASK_DRY_RUN_FAILED');
  const taskWriter = new RegisterTaskWriter({ store, repository: tasks });
  const taskCommand = { operation_id: 'SMOKE-TASK-REGISTER-001', requested_by: 'smoke-test', payload: { id: '20261201998', projeto: 'asa_core_slim', descricao: 'Smoke register task', status: 'PLANEJADO' } };
  const taskWritten = taskWriter.execute(taskCommand);
  const taskReplay = taskWriter.execute(taskCommand);
  if (taskWritten.status !== 'COMMITTED' || taskReplay.status !== 'REPLAY' || tasks.get('20261201998').descricao !== 'Smoke register task') throw new Error('REGISTER_TASK_WRITER_FAILED');
  const taskUpdateDryRun = new UpdateTaskDryRun({ tasks });
  const taskUpdatePreview = taskUpdateDryRun.preview({ operation_id: 'SMOKE-TASK-UPDATE-DRY-RUN-001', task_id: '20261201998', mode: 'READ_ONLY_DRY_RUN', requested_by: 'smoke-test', payload: { descricao: 'Smoke register task revisada', fase: 'F1' } });
  if (taskUpdatePreview.persisted !== false || taskUpdatePreview.would_update !== true || taskUpdatePreview.before.descricao !== 'Smoke register task' || taskUpdatePreview.after.descricao !== 'Smoke register task revisada' || tasks.get('20261201998').descricao !== 'Smoke register task') throw new Error('UPDATE_TASK_DRY_RUN_FAILED');
  const taskUpdater = new UpdateTaskWriter({ store, repository: tasks });
  const taskUpdateCommand = { operation_id: 'SMOKE-TASK-UPDATE-001', task_id: '20261201998', requested_by: 'smoke-test', payload: { descricao: 'Smoke register task persistida', fase: 'F1' } };
  const taskUpdated = taskUpdater.execute(taskUpdateCommand);
  const taskUpdateReplay = taskUpdater.execute(taskUpdateCommand);
  if (taskUpdated.status !== 'COMMITTED' || taskUpdateReplay.status !== 'REPLAY' || tasks.get('20261201998').descricao !== 'Smoke register task persistida' || tasks.get('20261201998').fase !== 'F1') throw new Error('UPDATE_TASK_WRITER_FAILED');
  const statusDryRun = new ChangeTaskStatusDryRun({ tasks });
  const statusPreview = statusDryRun.preview({ operation_id: 'SMOKE-TASK-STATUS-DRY-RUN-001', task_id: '20261201998', status: 'EM_ANDAMENTO', mode: 'READ_ONLY_DRY_RUN', requested_by: 'smoke-test', observacao: 'Início operacional' });
  if (statusPreview.persisted !== false || statusPreview.after.status !== 'EM_ANDAMENTO' || statusPreview.before.status !== 'PLANEJADO' || tasks.get('20261201998').status !== 'PLANEJADO') throw new Error('CHANGE_TASK_STATUS_DRY_RUN_FAILED');
  const statusWriter = new ChangeTaskStatusWriter({ store, repository: tasks });
  const statusCommand = { operation_id: 'SMOKE-TASK-STATUS-001', task_id: '20261201998', status: 'EM_ANDAMENTO', requested_by: 'smoke-test', observacao: 'Início operacional' };
  const statusChanged = statusWriter.execute(statusCommand);
  const statusReplay = statusWriter.execute(statusCommand);
  if (statusChanged.status !== 'COMMITTED' || statusReplay.status !== 'REPLAY' || tasks.get('20261201998').status !== 'EM_ANDAMENTO' || tasks.get('20261201998').observacao !== 'Início operacional') throw new Error('CHANGE_TASK_STATUS_WRITER_FAILED');
  const timeBlockCountBeforeDryRun = blocks.list().length;
  const timeBlockDryRun = new RegisterTimeBlockDryRun({ blocks, tasks });
  const timeBlockPreview = timeBlockDryRun.preview({ operation_id: 'SMOKE-TIME-BLOCK-DRY-RUN-001', mode: 'READ_ONLY_DRY_RUN', requested_by: 'smoke-test', payload: { task_id: '20261201998', projeto: 'asa_core_slim', inicio: '01/12/2026 14:00', status: 'EM_ANDAMENTO', observacao: 'Bloco candidato' } });
  if (timeBlockPreview.persisted !== false || timeBlockPreview.would_create !== true || !timeBlockPreview.block.id.startsWith('TT-') || blocks.list().length !== timeBlockCountBeforeDryRun) throw new Error('REGISTER_TIME_BLOCK_DRY_RUN_FAILED');
  const timeBlockWriter = new RegisterTimeBlockWriter({ store, repository: blocks, tasks });
  const timeBlockCommand = { operation_id: 'SMOKE-TIME-BLOCK-001', requested_by: 'smoke-test', payload: { task_id: '20261201998', projeto: 'asa_core_slim', inicio: '01/12/2026 14:00', status: 'EM_ANDAMENTO', observacao: 'Bloco persistido' } };
  const timeBlockWritten = timeBlockWriter.execute(timeBlockCommand);
  const timeBlockReplay = timeBlockWriter.execute(timeBlockCommand);
  if (timeBlockWritten.status !== 'COMMITTED' || timeBlockReplay.status !== 'REPLAY' || blocks.get(timeBlockWritten.item.id).status !== 'EM_ANDAMENTO' || tasks.get('20261201998').status !== 'EM_ANDAMENTO') throw new Error('REGISTER_TIME_BLOCK_WRITER_FAILED');
  const pauseDryRun = new PauseTimeBlockDryRun({ blocks });
  const pausePreview = pauseDryRun.preview({ operation_id: 'SMOKE-PAUSE-TIME-BLOCK-DRY-RUN-001', block_id: timeBlockWritten.item.id, evento_em: '01/12/2026 14:30', mode: 'READ_ONLY_DRY_RUN', requested_by: 'smoke-test', observacao: 'Pausa candidata' });
  if (pausePreview.persisted !== false || pausePreview.after.status !== 'PAUSADO' || pausePreview.after.duracao_horas !== 0.5 || blocks.get(timeBlockWritten.item.id).status !== 'EM_ANDAMENTO') throw new Error('PAUSE_TIME_BLOCK_DRY_RUN_FAILED');
  const pauseWriter = new PauseTimeBlockWriter({ store, repository: blocks });
  const pauseCommand = { operation_id: 'SMOKE-PAUSE-TIME-BLOCK-001', block_id: timeBlockWritten.item.id, evento_em: '01/12/2026 14:30', requested_by: 'smoke-test', observacao: 'Pausa persistida' };
  const paused = pauseWriter.execute(pauseCommand);
  const pauseReplay = pauseWriter.execute(pauseCommand);
  if (paused.status !== 'COMMITTED' || pauseReplay.status !== 'REPLAY' || blocks.get(timeBlockWritten.item.id).status !== 'PAUSADO' || blocks.get(timeBlockWritten.item.id).duracao_horas !== 0.5 || tasks.get('20261201998').status !== 'EM_ANDAMENTO') throw new Error('PAUSE_TIME_BLOCK_WRITER_FAILED');
  const resumeDryRun = new ResumeTimeBlockDryRun({ blocks, tasks });
  const resumePreview = resumeDryRun.preview({ operation_id: 'SMOKE-RESUME-TIME-BLOCK-DRY-RUN-001', block_id: timeBlockWritten.item.id, inicio: '01/12/2026 15:00', mode: 'READ_ONLY_DRY_RUN', requested_by: 'smoke-test', observacao: 'Retomada candidata' });
  if (resumePreview.persisted !== false || resumePreview.would_create !== true || resumePreview.new_block.status !== 'EM_ANDAMENTO' || resumePreview.new_block.task_id !== '20261201998' || blocks.list().length !== 2) throw new Error('RESUME_TIME_BLOCK_DRY_RUN_FAILED');
  const inactivator = new InactivateApontamentoWriter({ store, repository });
  const inactivateCommand = { operation_id: 'SMOKE-INACTIVATE-001', note_id: written.item.id, requested_by: 'smoke-test', motivo: 'Fixture concluída' };
  const inactivated = inactivator.execute(inactivateCommand);
  const inactivateReplay = inactivator.execute(inactivateCommand);
  const inactivatedItem = repository.get(written.item.id);
  if (inactivated.status !== 'COMMITTED' || inactivateReplay.status !== 'REPLAY' || inactivatedItem.status !== 'ARQUIVADA' || inactivatedItem.observacao !== 'Fixture concluída' || !inactivatedItem.inativado_em) throw new Error('INACTIVATE_APONTAMENTO_WRITER_FAILED');
  if (items.length !== 1 || items[0].id !== created.id || items[0].conteudo !== 'Registro isolado; não pertence ao asa-core.') throw new Error('SMOKE_ASSERTION_FAILED');
  try { repository.create({ projeto: 'core_governance', titulo: '', conteudo: 'invalid' }); throw new Error('INVALID_PAYLOAD_ACCEPTED'); }
  catch (error) { if (error.message !== 'TITULO_REQUIRED') throw error; }
  store.close();
  console.log(JSON.stringify({ status: 'OK', storage: 'sqlite-wasm', repository: 'apontamento', created_id: created.id }));
}

main().catch((error) => { console.error(error); process.exit(1); });
