function buildCodexArgs(config) {
  if (config.sessionId) {
    return ['exec', 'resume', '--json', '--skip-git-repo-check', config.sessionId, '-'];
  }

  return [
    'exec',
    '--json',
    '--color',
    'never',
    '--sandbox',
    config.sandbox,
    '--cd',
    config.workingDirectory,
    '--skip-git-repo-check',
    '-'
  ];
}

function isMissingCodexSessionError(message) {
  const text = String(message || '');
  return [
    /(?:session|thread).{0,80}(?:not found|does not exist|unknown|missing)/i,
    /(?:not found|failed to (?:find|load|resume)).{0,80}(?:session|thread)/i,
    /no rollout found for thread/i,
    /no (?:saved )?(?:session|thread)/i
  ].some((pattern) => pattern.test(text));
}

function getCodexItemText(item) {
  if (!item || typeof item !== 'object') return '';
  if (typeof item.text === 'string') return item.text;
  if (typeof item.output === 'string') return item.output;
  return '';
}

function describeCodexItem(item, completed = false) {
  if (!item || typeof item !== 'object') return null;

  if (item.type === 'command_execution') {
    const command = Array.isArray(item.command) ? item.command.join(' ') : String(item.command || 'command');
    return { phase: 'command', text: `${completed ? 'Finished' : 'Running'}: ${command.slice(0, 180)}` };
  }
  if (item.type === 'file_change') {
    return { phase: 'editing', text: completed ? 'File changes completed.' : 'Updating project files...' };
  }
  if (item.type === 'mcp_tool_call') {
    return { phase: 'tool', text: completed ? 'Tool call completed.' : 'Calling a tool...' };
  }
  if (item.type === 'web_search') {
    return { phase: 'searching', text: completed ? 'Web search completed.' : 'Searching the web...' };
  }
  if (item.type === 'reasoning') return { phase: 'thinking', text: 'Thinking...' };
  return null;
}

module.exports = {
  buildCodexArgs,
  describeCodexItem,
  getCodexItemText,
  isMissingCodexSessionError
};
