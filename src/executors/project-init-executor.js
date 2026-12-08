const { buildExecutorContext, executeComposite } = require('../execution/executor-kernel');
const { validateProjectInitCommand } = require('../contracts/executors/project-init');

class ProjectInitExecutor {
  constructor({ store, projects, tasks }) { this.store = store; this.projects = projects; this.tasks = tasks; }

  execute(command) {
    const normalized = validateProjectInitCommand(command);
    const context = buildExecutorContext({ ...normalized, command: 'project:init' });
    const preflight = () => {
      if (this.projects.get(normalized.project.id)) return { ok: false, error: 'PROJECT_ID_ALREADY_EXISTS' };
      if (this.tasks.get(normalized.task.id)) return { ok: false, error: 'TASK_ID_ALREADY_EXISTS' };
      return { ok: true, project_id: normalized.project.id, initial_task_id: normalized.task.id };
    };
    return executeComposite({
      store: this.store, context, preflight,
      execute: (check) => {
        const project = this.projects.create(normalized.project);
        const initialTask = this.tasks.create(normalized.task);
        return { project, initial_task: initialTask, source_refs: ['projects', 'tasks', 'operation_journal'], preflight: check };
      }
    });
  }
}

module.exports = { ProjectInitExecutor };
