class WbsProjection {
  constructor(store) { this.store = store; }

  query(input = {}) {
    const projectId = input.project_id || input.projeto;
    if (!projectId) throw new Error('PROJECT_ID_REQUIRED');
    const includeUnclassified = input.include_unclassified !== false;
    const view = input.view || 'wbs';
    const limit = Math.max(1, Number(input.limit || 100));
    const project = this.store.getProject(projectId);
    const base = {
      projection_id: 'project-wbs', project_id: projectId, generated_at: new Date().toISOString(),
      mode: 'READ_ONLY_PROJECTION', persisted: false,
      source_refs: ['projects', 'tasks', 'time_blocks', 'task_reconciliation_states'],
      summary: { total_tasks: 0, classified_tasks: 0, unclassified_tasks: 0, root_nodes: 0, active_task_id: null, active_block_id: null },
      nodes: [], unclassified_tasks: [], subject_groups: [], diagnostics: []
    };
    if (!project) return { ...base, status: 'PROJECT_NOT_FOUND', source_refs: ['projects'] };
    const tasks = this.store.listTasks().filter((task) => task.projeto === projectId || task.project_id === projectId).slice(0, limit);
    const blocks = this.store.listTimeBlocks();
    const session = typeof this.store.getSession === 'function' ? this.store.getSession('SESSION-CURRENT') : null;
    const activeTaskId = session?.task_ativa ? String(session.task_ativa) : null;
    const activeBlock = blocks.find((block) => block.status === 'EM_ANDAMENTO' && String(block.task_id) === activeTaskId && (block.projeto === projectId || !block.projeto));
    const reconciliation = typeof this.store.listTaskReconciliationStates === 'function' ? this.store.listTaskReconciliationStates() : [];
    const reconciliationByTask = new Map(reconciliation.map((item) => [String(item.task_id), item]));
    const taskIds = new Set(tasks.map((task) => String(task.id)));
    const nodes = []; const unclassified = []; const diagnostics = [];
    const classified = tasks.filter((task) => task.wbs_id);
    const wbsGroups = new Map();
    for (const task of classified) {
      const key = String(task.wbs_id);
      if (!wbsGroups.has(key)) wbsGroups.set(key, []);
      wbsGroups.get(key).push(task);
    }
    const duplicateWbs = new Set([...wbsGroups.entries()].filter(([, group]) => group.length > 1).map(([wbsId]) => wbsId));
    for (const wbsId of duplicateWbs) diagnostics.push({ code: 'WBS_ID_DUPLICATED', wbs_id: wbsId, task_ids: wbsGroups.get(wbsId).map((task) => String(task.id)) });
    const pending = project.reconciliacao_status === 'QUARENTENA' || tasks.some((task) => task.reconciliacao_status === 'QUARENTENA') || tasks.some((task) => reconciliationByTask.get(String(task.id))?.review_required);
    for (const task of tasks) {
      const reason = !task.wbs_id ? 'WBS_ID_MISSING' : (duplicateWbs.has(String(task.wbs_id)) ? 'STRUCTURAL_CONFLICT' : (task.parent_task_id && !taskIds.has(String(task.parent_task_id)) ? 'PARENT_TASK_NOT_FOUND' : null));
      if (reason) {
        unclassified.push(this.unclassified(task, reason));
        if (reason === 'PARENT_TASK_NOT_FOUND') diagnostics.push({ code: reason, task_id: task.id, parent_task_id: task.parent_task_id });
      } else nodes.push(this.node(task, activeTaskId, activeBlock));
    }
    const byId = new Map(nodes.map((node) => [node.task_id, node])); const roots = [];
    for (const node of nodes) {
      if (node.parent_task_id && byId.has(String(node.parent_task_id))) byId.get(String(node.parent_task_id)).children.push(node);
      else roots.push(node);
    }
    const sortNodes = (items) => items.sort((a, b) => String(a.wbs_id).localeCompare(String(b.wbs_id)) || String(a.task_id).localeCompare(String(b.task_id)));
    const sortTree = (items) => { sortNodes(items); items.forEach((item) => sortTree(item.children)); return items; };
    sortTree(roots); sortNodes(unclassified);
    const status = duplicateWbs.size || diagnostics.some((item) => item.code === 'PARENT_TASK_NOT_FOUND') ? 'WBS_INVALID' : pending ? 'WBS_PENDING_RECONCILIATION' : classified.length ? 'WBS_AVAILABLE' : 'WBS_NOT_DEFINED';
    const subjectGroups = new Map();
    for (const task of tasks) {
      const subject = task.assunto || task.tema || task.subject || null;
      const key = subject || 'Sem assunto classificado';
      if (!subjectGroups.has(key)) subjectGroups.set(key, []);
      subjectGroups.get(key).push({ task_id: String(task.id), description: task.descricao, status: task.status, wbs_id: task.wbs_id || null, source: subject ? 'EXPLICIT_METADATA' : 'UNCLASSIFIED' });
    }
    const subject_groups = [...subjectGroups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([subject, items]) => ({ subject, classified: subject !== 'Sem assunto classificado', items: items.sort((a, b) => a.task_id.localeCompare(b.task_id)) }));
    return { ...base, status, view, summary: { total_tasks: tasks.length, classified_tasks: nodes.length, unclassified_tasks: unclassified.length, root_nodes: roots.length, subject_groups: subject_groups.length, active_task_id: activeTaskId, active_block_id: activeBlock?.id || null }, nodes: view === 'subject' ? [] : roots, unclassified_tasks: includeUnclassified ? unclassified : [], subject_groups, diagnostics };
  }

  node(task, activeTaskId, activeBlock) {
    return { task_id: String(task.id), project_id: task.project_id || task.projeto, wbs_id: task.wbs_id, parent_task_id: task.parent_task_id || null, description: task.descricao, status: task.status, fase: task.fase || null, gate: task.gate || null, ticket_ref: task.ticket_ref || null, is_active_task: String(task.id) === activeTaskId, active_block_id: String(task.id) === activeTaskId ? (activeBlock?.id || null) : null, children: [] };
  }

  unclassified(task, reason) {
    return { task_id: String(task.id), description: task.descricao, status: task.status, wbs_id: task.wbs_id || null, parent_task_id: task.parent_task_id || null, reconciliacao_status: task.reconciliacao_status || null, origem: task.origem || null, reason };
  }
}

module.exports = { WbsProjection };
