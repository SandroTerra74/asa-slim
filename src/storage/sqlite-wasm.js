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
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        projeto TEXT NOT NULL,
        titulo TEXT NOT NULL,
        detalhes TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'ABERTA',
        criado_em TEXT NOT NULL
      )
    `);
    this.persist();
    return this;
  }

  persist() {
    if (!this.db) throw new Error('STORE_NOT_OPEN');
    fs.writeFileSync(this.filePath, Buffer.from(this.db.export()));
  }

  createApontamento({ projeto, titulo, detalhes = '' }) {
    if (!projeto || !titulo) throw new Error('PROJECT_AND_TITLE_REQUIRED');
    const criadoEm = new Date().toISOString();
    const statement = this.db.prepare(
      'INSERT INTO apontamentos (projeto, titulo, detalhes, criado_em) VALUES (?, ?, ?, ?)'
    );
    statement.run([projeto, titulo, detalhes, criadoEm]);
    statement.free();
    const result = this.db.exec('SELECT last_insert_rowid() AS id');
    this.persist();
    return this.getApontamento(result[0].values[0][0]);
  }

  listApontamentos() {
    const result = this.db.exec(
      'SELECT id, projeto, titulo, detalhes, status, criado_em FROM apontamentos ORDER BY id DESC'
    );
    if (!result.length) return [];
    return result[0].values.map((row) => this.rowToObject(result[0].columns, row));
  }

  getApontamento(id) {
    const statement = this.db.prepare(
      'SELECT id, projeto, titulo, detalhes, status, criado_em FROM apontamentos WHERE id = ?'
    );
    statement.bind([id]);
    const value = statement.step() ? this.rowToObject(statement.getColumnNames(), statement.get()) : null;
    statement.free();
    return value;
  }

  rowToObject(columns, row) {
    return Object.fromEntries(columns.map((column, index) => [column, row[index]]));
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
