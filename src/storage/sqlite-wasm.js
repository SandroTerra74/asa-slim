const fs = require('node:fs');
const path = require('node:path');
const initSqlJs = require('sql.js');

class SqliteWasmStore {
  constructor({ dataDir, fileName = 'asa-slim.sqlite' } = {}) {
    this.dataDir = dataDir || path.resolve(__dirname, '../../data');
    this.filePath = path.join(this.dataDir, fileName);
    this.db = null;
  }

  async open() {
    fs.mkdirSync(this.dataDir, { recursive: true });
    const SQL = await initSqlJs({
      locateFile: (file) => require.resolve(`sql.js/dist/${file}`)
    });
    const bytes = fs.existsSync(this.filePath) ? fs.readFileSync(this.filePath) : undefined;
    this.db = bytes ? new SQL.Database(bytes) : new SQL.Database();
    this.db.run(`
      CREATE TABLE IF NOT EXISTS apontamentos (
        id TEXT PRIMARY KEY,
        id_origem TEXT,
        reconciliacao_status TEXT NOT NULL DEFAULT 'NORMALIZADA',
        projeto TEXT NOT NULL,
        task_id TEXT,
        task_ids TEXT NOT NULL DEFAULT '[]',
        titulo TEXT NOT NULL,
        conteudo TEXT NOT NULL,
        prioridade TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'ABERTA',
        data_fim TEXT,
        criado_em TEXT NOT NULL,
        atualizado_em TEXT,
        convertida_em TEXT,
        origem TEXT NOT NULL,
        observacao TEXT,
        inativado_em TEXT
      )
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        id_origem TEXT,
        projeto TEXT NOT NULL,
        descricao TEXT NOT NULL,
        status TEXT NOT NULL,
        tipo TEXT,
        tipo_fluxo TEXT,
        continuidade TEXT,
        fase TEXT,
        gate TEXT,
        wbs_id TEXT,
        parent_task_id TEXT,
        ticket_ref TEXT,
        data_inclusao TEXT,
        inicio TEXT,
        fim TEXT,
        origem TEXT NOT NULL,
        observacao TEXT
      )
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS time_blocks (
        id TEXT PRIMARY KEY,
        id_origem TEXT,
        task_id TEXT NOT NULL,
        projeto TEXT NOT NULL,
        tarefa TEXT,
        data TEXT,
        inicio TEXT NOT NULL,
        fim TEXT,
        status TEXT NOT NULL,
        duracao_horas REAL,
        observacao TEXT,
        origem TEXT NOT NULL
      )
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        id_origem TEXT,
        schema_version TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        estado TEXT NOT NULL,
        resumo TEXT NOT NULL,
        pendencias TEXT NOT NULL DEFAULT '[]',
        task_ativa TEXT NOT NULL,
        snapshot TEXT NOT NULL,
        encoding TEXT,
        origem TEXT NOT NULL
      )
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY, id_origem TEXT, reconciliacao_status TEXT NOT NULL DEFAULT 'NORMALIZADA', name TEXT NOT NULL, type TEXT NOT NULL,
        status TEXT NOT NULL, priority TEXT, flow_type TEXT, manifest_path TEXT NOT NULL,
        tasklist_path TEXT NOT NULL, scope_path TEXT, observations TEXT NOT NULL DEFAULT '[]', origem TEXT NOT NULL
      )
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS governance_dependencies (
        id TEXT PRIMARY KEY, id_origem TEXT NOT NULL, origem TEXT NOT NULL, snapshot_ref TEXT NOT NULL,
        source_ref TEXT, target_ref TEXT, dependency_type TEXT, status TEXT, scope TEXT,
        wave_context_source TEXT, wave_context_target TEXT, valid_from TEXT, valid_to TEXT,
        transition_reason TEXT, idempotency_key TEXT, source_event_id TEXT, created_at TEXT,
        updated_at TEXT, evidence_paths TEXT NOT NULL DEFAULT '[]', source_payload TEXT NOT NULL
      )
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS governance_traceability_items (
        id TEXT PRIMARY KEY, id_origem TEXT NOT NULL, origem TEXT NOT NULL, snapshot_ref TEXT NOT NULL,
        ticket_id TEXT, summary TEXT, wbs_id TEXT, blocking INTEGER, status TEXT,
        analysis_status TEXT, analysis_note TEXT, last_reviewed_at TEXT,
        task_ids TEXT NOT NULL DEFAULT '[]', evidence_paths TEXT NOT NULL DEFAULT '[]', source_payload TEXT NOT NULL
      )
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS governance_traceability_actions (
        id TEXT PRIMARY KEY, id_origem TEXT NOT NULL, origem TEXT NOT NULL, snapshot_ref TEXT NOT NULL,
        action_id TEXT, title TEXT, parent_wbs_id TEXT, status TEXT, objective TEXT,
        task_ids TEXT NOT NULL DEFAULT '[]', ticket_ids TEXT NOT NULL DEFAULT '[]',
        deliverables TEXT NOT NULL DEFAULT '[]', acceptance_criteria TEXT NOT NULL DEFAULT '[]', source_payload TEXT NOT NULL
      )
    `);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS governance_wave_bindings (
        id TEXT PRIMARY KEY, id_origem TEXT NOT NULL, origem TEXT NOT NULL, snapshot_ref TEXT NOT NULL,
        binding_id TEXT, task_id TEXT, wave_id TEXT, status TEXT, relation_type TEXT, scope TEXT,
        valid_from TEXT, valid_to TEXT, transition_reason TEXT, idempotency_key TEXT,
        source_event_id TEXT, created_at TEXT, updated_at TEXT, evidence_paths TEXT NOT NULL DEFAULT '[]', source_payload TEXT NOT NULL
      )
    `);
    const projectColumns = this.db.exec('PRAGMA table_info(projects)')[0]?.values || [];
    if (!projectColumns.some((row) => row[1] === 'reconciliacao_status')) this.db.run("ALTER TABLE projects ADD COLUMN reconciliacao_status TEXT NOT NULL DEFAULT 'NORMALIZADA'");
    this.db.run(`
      CREATE TABLE IF NOT EXISTS operation_journal (
        operation_id TEXT PRIMARY KEY,
        writer TEXT NOT NULL,
        status TEXT NOT NULL,
        requested_by TEXT NOT NULL,
        request_json TEXT NOT NULL,
        response_json TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    `);
    const columns = this.db.exec('PRAGMA table_info(apontamentos)')[0]?.values || [];
    if (!columns.some((row) => row[1] === 'id_origem')) this.db.run('ALTER TABLE apontamentos ADD COLUMN id_origem TEXT');
    const taskColumns = this.db.exec('PRAGMA table_info(tasks)')[0]?.values || [];
    if (!taskColumns.some((row) => row[1] === 'reconciliacao_status')) this.db.run("ALTER TABLE tasks ADD COLUMN reconciliacao_status TEXT NOT NULL DEFAULT 'NORMALIZADA'");
    this.db.run('CREATE UNIQUE INDEX IF NOT EXISTS idx_apontamentos_origem_id ON apontamentos (origem, id_origem) WHERE id_origem IS NOT NULL');
    this.persist();
    return this;
  }

  insertTimeBlock(block) {
    const statement = this.db.prepare(
      `INSERT INTO time_blocks
       (id, id_origem, task_id, projeto, tarefa, data, inicio, fim, status, duracao_horas, observacao, origem)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    statement.run([block.id, block.id_origem, block.task_id, block.projeto, block.tarefa, block.data, block.inicio, block.fim, block.status, block.duracao_horas, block.observacao, block.origem]);
    statement.free();
    this.persist();
    return this.getTimeBlock(block.id);
  }

  listTimeBlocks() {
    const result = this.db.exec('SELECT id, id_origem, task_id, projeto, tarefa, data, inicio, fim, status, duracao_horas, observacao, origem FROM time_blocks ORDER BY inicio DESC, id DESC');
    if (!result.length) return [];
    return result[0].values.map((row) => this.rowToObject(result[0].columns, row));
  }

  getTimeBlock(id) {
    const statement = this.db.prepare('SELECT id, id_origem, task_id, projeto, tarefa, data, inicio, fim, status, duracao_horas, observacao, origem FROM time_blocks WHERE id = ?');
    statement.bind([id]);
    const value = statement.step() ? this.rowToObject(statement.getColumnNames(), statement.get()) : null;
    statement.free();
    return value;
  }

  updateTimeBlock(block) {
    const statement = this.db.prepare(
      `UPDATE time_blocks SET id_origem = ?, task_id = ?, projeto = ?, tarefa = ?, data = ?, inicio = ?, fim = ?, status = ?, duracao_horas = ?, observacao = ?, origem = ? WHERE id = ?`
    );
    statement.run([block.id_origem, block.task_id, block.projeto, block.tarefa, block.data, block.inicio, block.fim, block.status, block.duracao_horas, block.observacao, block.origem, block.id]);
    statement.free();
    this.persist();
    return this.getTimeBlock(block.id);
  }

  pauseTimeBlock(block) {
    const statement = this.db.prepare(
      `UPDATE time_blocks SET fim = ?, status = ?, duracao_horas = ?, observacao = ? WHERE id = ?`
    );
    statement.run([block.fim, block.status, block.duracao_horas, block.observacao, block.id]);
    statement.free();
    this.persist();
    return this.getTimeBlock(block.id);
  }

  closeTimeBlock(block) {
    const statement = this.db.prepare(
      `UPDATE time_blocks SET fim = ?, status = ?, duracao_horas = ?, observacao = ? WHERE id = ?`
    );
    statement.run([block.fim, block.status, block.duracao_horas, block.observacao, block.id]);
    statement.free();
    this.persist();
    return this.getTimeBlock(block.id);
  }

  suspendTimeBlock(block) {
    const statement = this.db.prepare(
      `UPDATE time_blocks SET fim = ?, status = ?, duracao_horas = ?, observacao = ? WHERE id = ?`
    );
    statement.run([block.fim, block.status, block.duracao_horas, block.observacao, block.id]);
    statement.free();
    this.persist();
    return this.getTimeBlock(block.id);
  }

  saveSession(session) {
    const statement = this.db.prepare(
      `INSERT OR REPLACE INTO sessions
       (id, id_origem, schema_version, timestamp, estado, resumo, pendencias, task_ativa, snapshot, encoding, origem)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    statement.run([session.id, session.id_origem, session.schema_version, session.timestamp, session.estado, session.resumo, JSON.stringify(session.pendencias || []), session.task_ativa, session.snapshot, session.encoding, session.origem]);
    statement.free();
    this.persist();
    return this.getSession(session.id);
  }

  insertProject(project) {
    const statement = this.db.prepare(`INSERT INTO projects (id, id_origem, reconciliacao_status, name, type, status, priority, flow_type, manifest_path, tasklist_path, scope_path, observations, origem) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    statement.run([project.id, project.id_origem, project.reconciliacao_status || 'NORMALIZADA', project.name, project.type, project.status, project.priority, project.flow_type, project.manifest_path, project.tasklist_path, project.scope_path, JSON.stringify(project.observations || []), project.origem]);
    statement.free(); this.persist(); return this.getProject(project.id);
  }

  getProject(id) {
    const statement = this.db.prepare('SELECT id, id_origem, reconciliacao_status, name, type, status, priority, flow_type, manifest_path, tasklist_path, scope_path, observations, origem FROM projects WHERE id = ?');
    statement.bind([id]); const value = statement.step() ? this.rowToObject(statement.getColumnNames(), statement.get()) : null; statement.free(); return value;
  }

  listProjects() {
    const result = this.db.exec('SELECT id, id_origem, reconciliacao_status, name, type, status, priority, flow_type, manifest_path, tasklist_path, scope_path, observations, origem FROM projects ORDER BY id');
    if (!result.length) return []; return result[0].values.map((row) => this.rowToObject(result[0].columns, row));
  }

  getSession(id) {
    const statement = this.db.prepare('SELECT id, id_origem, schema_version, timestamp, estado, resumo, pendencias, task_ativa, snapshot, encoding, origem FROM sessions WHERE id = ?');
    statement.bind([id]);
    const value = statement.step() ? this.rowToObject(statement.getColumnNames(), statement.get()) : null;
    statement.free();
    return value;
  }

  saveJournal(entry) {
    const statement = this.db.prepare(
      `INSERT OR REPLACE INTO operation_journal
       (operation_id, writer, status, requested_by, request_json, response_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    statement.run([entry.operation_id, entry.writer, entry.status, entry.requested_by, entry.request_json, entry.response_json, entry.created_at, entry.updated_at]);
    statement.free();
    this.persist();
    return this.getJournal(entry.operation_id);
  }

  getJournal(operationId) {
    const statement = this.db.prepare('SELECT operation_id, writer, status, requested_by, request_json, response_json, created_at, updated_at FROM operation_journal WHERE operation_id = ?');
    statement.bind([operationId]);
    const value = statement.step() ? this.rowToObject(statement.getColumnNames(), statement.get()) : null;
    statement.free();
    return value;
  }

  insertTask(task) {
    const statement = this.db.prepare(
      `INSERT INTO tasks
       (id, id_origem, reconciliacao_status, projeto, descricao, status, tipo, tipo_fluxo, continuidade,
        fase, gate, wbs_id, parent_task_id, ticket_ref, data_inclusao, inicio, fim, origem, observacao)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    statement.run([
      task.id, task.id_origem, task.reconciliacao_status, task.projeto, task.descricao, task.status, task.tipo,
      task.tipo_fluxo, task.continuidade, task.fase, task.gate, task.wbs_id,
      task.parent_task_id, task.ticket_ref, task.data_inclusao, task.inicio,
      task.fim, task.origem, task.observacao
    ]);
    statement.free();
    this.persist();
    return this.getTask(task.id);
  }

  listTasks() {
    const result = this.db.exec('SELECT id, id_origem, reconciliacao_status, projeto, descricao, status, tipo, tipo_fluxo, continuidade, fase, gate, wbs_id, parent_task_id, ticket_ref, data_inclusao, inicio, fim, origem, observacao FROM tasks ORDER BY data_inclusao DESC, id DESC');
    if (!result.length) return [];
    return result[0].values.map((row) => this.rowToObject(result[0].columns, row));
  }

  getTask(id) {
    const statement = this.db.prepare('SELECT id, id_origem, reconciliacao_status, projeto, descricao, status, tipo, tipo_fluxo, continuidade, fase, gate, wbs_id, parent_task_id, ticket_ref, data_inclusao, inicio, fim, origem, observacao FROM tasks WHERE id = ?');
    statement.bind([id]);
    const value = statement.step() ? this.rowToObject(statement.getColumnNames(), statement.get()) : null;
    statement.free();
    return value;
  }

  updateTask(task) {
    const statement = this.db.prepare(
      `UPDATE tasks SET reconciliacao_status = ?, descricao = ?, status = ?, tipo = ?, tipo_fluxo = ?, continuidade = ?, fase = ?, gate = ?, wbs_id = ?, parent_task_id = ?, ticket_ref = ?, data_inclusao = ?, inicio = ?, fim = ?, observacao = ? WHERE id = ?`
    );
    statement.run([task.reconciliacao_status, task.descricao, task.status, task.tipo, task.tipo_fluxo, task.continuidade, task.fase, task.gate, task.wbs_id, task.parent_task_id, task.ticket_ref, task.data_inclusao, task.inicio, task.fim, task.observacao, task.id]);
    statement.free();
    this.persist();
    return this.getTask(task.id);
  }

  persist() {
    if (!this.db) throw new Error('STORE_NOT_OPEN');
    fs.writeFileSync(this.filePath, Buffer.from(this.db.export()));
  }

  insertApontamento(note) {
    const statement = this.db.prepare(
      `INSERT INTO apontamentos
       (id, id_origem, projeto, task_id, task_ids, titulo, conteudo, prioridade, status, data_fim,
        criado_em, atualizado_em, convertida_em, origem, observacao, inativado_em)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    statement.run([
      note.id, note.id_origem, note.projeto, note.task_id, JSON.stringify(note.task_ids || []), note.titulo,
      note.conteudo, note.prioridade, note.status, note.data_fim, note.criado_em,
      note.atualizado_em, note.convertida_em, note.origem, note.observacao, note.inativado_em
    ]);
    statement.free();
    this.persist();
    return this.getApontamento(note.id);
  }

  listApontamentos() {
    const result = this.db.exec(`
      SELECT id, id_origem, projeto, task_id, task_ids, titulo, conteudo, prioridade, status, data_fim,
             criado_em, atualizado_em, convertida_em, origem, observacao, inativado_em
      FROM apontamentos ORDER BY criado_em DESC, id DESC
    `);
    if (!result.length) return [];
    return result[0].values.map((row) => this.rowToObject(result[0].columns, row));
  }

  getApontamento(id) {
    const statement = this.db.prepare(
      `SELECT id, id_origem, projeto, task_id, task_ids, titulo, conteudo, prioridade, status, data_fim,
              criado_em, atualizado_em, convertida_em, origem, observacao, inativado_em
       FROM apontamentos WHERE id = ?`
    );
    statement.bind([id]);
    const value = statement.step() ? this.rowToObject(statement.getColumnNames(), statement.get()) : null;
    statement.free();
    return value;
  }

  updateApontamento(note) {
    const statement = this.db.prepare(
      `UPDATE apontamentos SET task_id = ?, task_ids = ?, titulo = ?, conteudo = ?, prioridade = ?, data_fim = ?, atualizado_em = ?, observacao = ? WHERE id = ?`
    );
    statement.run([note.task_id, JSON.stringify(note.task_ids || []), note.titulo, note.conteudo, note.prioridade, note.data_fim, note.atualizado_em, note.observacao, note.id]);
    statement.free();
    this.persist();
    return this.getApontamento(note.id);
  }

  inactivateApontamento(note) {
    const statement = this.db.prepare(
      `UPDATE apontamentos SET status = ?, atualizado_em = ?, observacao = ?, inativado_em = ? WHERE id = ?`
    );
    statement.run([note.status, note.atualizado_em, note.observacao, note.inativado_em, note.id]);
    statement.free();
    this.persist();
    return this.getApontamento(note.id);
  }

  convertApontamento(note) {
    const statement = this.db.prepare(
      `UPDATE apontamentos SET task_id = ?, task_ids = ?, status = ?, atualizado_em = ?, convertida_em = ? WHERE id = ?`
    );
    statement.run([note.task_id, JSON.stringify(note.task_ids || []), note.status, note.atualizado_em, note.convertida_em, note.id]);
    statement.free();
    this.persist();
    return this.getApontamento(note.id);
  }

  rowToObject(columns, row) {
    const result = Object.fromEntries(columns.map((column, index) => [column, row[index]]));
    if (result.task_ids) result.task_ids = JSON.parse(result.task_ids);
    if (result.pendencias) result.pendencias = JSON.parse(result.pendencias);
    return result;
  }

  close() {
    if (this.db) {
      this.persist();
      this.db.close();
      this.db = null;
    }
  }
}

module.exports = { SqliteWasmStore };
