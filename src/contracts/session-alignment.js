function validateSessionAlignment({ session, task, activeBlocks = [] }) {
  const issues = [];
  const observations = [];
  const checks = [];

  if (!session) {
    issues.push('SESSION_NOT_FOUND');
    return { issues, observations, checks };
  }

  checks.push({ code: 'ACTIVE_TASK_EXISTS', pass: Boolean(task), task_id: session.task_ativa });
  if (!task) issues.push('ACTIVE_TASK_NOT_FOUND');

  checks.push({ code: 'AT_MOST_ONE_ACTIVE_BLOCK', pass: activeBlocks.length <= 1, count: activeBlocks.length });
  if (activeBlocks.length > 1) issues.push('MULTIPLE_ACTIVE_BLOCKS');

  const mismatches = activeBlocks
    .filter((block) => block.task_id !== session.task_ativa)
    .map((block) => ({ block_id: block.id, task_id: block.task_id }));
  checks.push({ code: 'ACTIVE_BLOCKS_ALIGNED', pass: mismatches.length === 0, mismatches });
  if (mismatches.length) issues.push('ACTIVE_BLOCK_TASK_MISMATCH');

  const hasActiveBlock = activeBlocks.length > 0;
  if (session.estado === 'ATIVO' && !hasActiveBlock) observations.push('SESSION_ACTIVE_WITHOUT_ACTIVE_BLOCK');

  const taskMustBeExecuting = session.estado === 'ATIVO' && hasActiveBlock;
  checks.push({
    code: 'SESSION_TASK_EXECUTION_STATUS',
    pass: !taskMustBeExecuting || (task && task.status === 'EM_ANDAMENTO'),
    expected: taskMustBeExecuting ? 'EM_ANDAMENTO' : 'NO_ACTIVE_BLOCK_REQUIRED',
    actual: task ? task.status : null
  });
  if (taskMustBeExecuting && task && task.status !== 'EM_ANDAMENTO') issues.push('SESSION_TASK_STATUS_MISMATCH');

  return { issues, observations, checks };
}

module.exports = { validateSessionAlignment };
