const test = require('node:test');
const assert = require('node:assert/strict');
const {
  buildCodexArgs,
  describeCodexItem,
  getCodexItemText,
  isMissingCodexSessionError
} = require('../src/codex-runtime');

test('builds a sandboxed new-session command', () => {
  const args = buildCodexArgs({
    sessionId: '',
    sandbox: 'workspace-write',
    workingDirectory: 'C:\\work\\project'
  });

  assert.deepEqual(args, [
    'exec',
    '--json',
    '--color',
    'never',
    '--sandbox',
    'workspace-write',
    '--cd',
    'C:\\work\\project',
    '--skip-git-repo-check',
    '-'
  ]);
  assert.equal(args.includes('--dangerously-bypass-approvals-and-sandbox'), false);
});

test('builds a resume command with the saved session', () => {
  assert.deepEqual(
    buildCodexArgs({ sessionId: 'session-123', sandbox: 'read-only', workingDirectory: 'C:\\work' }),
    ['exec', 'resume', '--json', '--skip-git-repo-check', 'session-123', '-']
  );
});

test('recognizes missing sessions without treating network failures as stale sessions', () => {
  assert.equal(isMissingCodexSessionError('Session 123 not found'), true);
  assert.equal(isMissingCodexSessionError('failed to load thread: thread does not exist'), true);
  assert.equal(isMissingCodexSessionError('thread/resume failed: no rollout found for thread id 123'), true);
  assert.equal(isMissingCodexSessionError('request failed: connection timed out'), false);
  assert.equal(isMissingCodexSessionError('authentication failed'), false);
});

test('normalizes Codex agent messages and activity items', () => {
  assert.equal(getCodexItemText({ type: 'agent_message', text: 'Done' }), 'Done');
  assert.deepEqual(describeCodexItem({ type: 'file_change' }), {
    phase: 'editing',
    text: 'Updating project files...'
  });
  assert.deepEqual(describeCodexItem({ type: 'command_execution', command: ['npm', 'test'] }, true), {
    phase: 'command',
    text: 'Finished: npm test'
  });
});
