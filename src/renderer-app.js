const pet = document.querySelector('#pet');
const bubble = document.querySelector('#bubble');
const moodMeter = document.querySelector('#moodMeter');
const energyMeter = document.querySelector('#energyMeter');
const stats = document.querySelector('.stats');
const focusStatus = document.querySelector('#focusStatus');
const assistantPanel = document.querySelector('#assistantPanel');
const assistantTitle = document.querySelector('#assistantTitle');
const assistantClose = document.querySelector('#assistantClose');
const assistantPages = [...document.querySelectorAll('.assistant-page')];
const hubTabs = [...document.querySelectorAll('.hub-tab')];
const hubSections = [...document.querySelectorAll('.hub-section')];
const memoSection = document.querySelector('.memo-section');
const todosSection = document.querySelector('.todos-section');
const journeySection = document.querySelector('.journey-section');
const settingsSection = document.querySelector('.settings-section');
const assistantForm = document.querySelector('#assistantForm');
const assistantInput = document.querySelector('#assistantInput');
const assistantSubmit = document.querySelector('#assistantSubmit');
const assistantStop = document.querySelector('#assistantStop');
const assistantLog = document.querySelector('#assistantLog');
const assistantModeButtons = [...document.querySelectorAll('[data-assistant-mode]')];
const codexControls = document.querySelector('#codexControls');
const codexContext = document.querySelector('#codexContext');
const codexActivity = document.querySelector('#codexActivity');
const codexNewSession = document.querySelector('#codexNewSession');
const memoTextarea = document.querySelector('#memoTextarea');
const memoStatus = document.querySelector('#memoStatus');
const memoSave = document.querySelector('#memoSave');
const memoReload = document.querySelector('#memoReload');
const todoForm = document.querySelector('#todoForm');
const todoInput = document.querySelector('#todoInput');
const todoList = document.querySelector('#todoList');
const reminderList = document.querySelector('#reminderList');
const companionTitle = document.querySelector('#companionTitle');
const companionLevel = document.querySelector('#companionLevel');
const companionXp = document.querySelector('#companionXp');
const companionProgress = document.querySelector('#companionProgress');
const journeyFocus = document.querySelector('#journeyFocus');
const journeyTodos = document.querySelector('#journeyTodos');
const journeyCodex = document.querySelector('#journeyCodex');
const journeyDays = document.querySelector('#journeyDays');
const journeyLog = document.querySelector('#journeyLog');
const settingsForm = document.querySelector('#settingsForm');
const settingsAssistantMode = document.querySelector('#settingsAssistantMode');
const settingsBaseUrl = document.querySelector('#settingsBaseUrl');
const settingsModel = document.querySelector('#settingsModel');
const settingsApiKey = document.querySelector('#settingsApiKey');
const settingsClearApiKey = document.querySelector('#settingsClearApiKey');
const settingsLocation = document.querySelector('#settingsLocation');
const settingsSystemPrompt = document.querySelector('#settingsSystemPrompt');
const settingsCodexDirectory = document.querySelector('#settingsCodexDirectory');
const settingsCodexBrowse = document.querySelector('#settingsCodexBrowse');
const settingsCodexSandbox = document.querySelector('#settingsCodexSandbox');
const settingsClipboardCapture = document.querySelector('#settingsClipboardCapture');
const settingsKeyState = document.querySelector('#settingsKeyState');
const settingsStatus = document.querySelector('#settingsStatus');

const messages = {
  idle: ['Right click me!', 'Drag me around.', 'Tiny mode.'],
  feed: ['Snack secured.', 'Crunch crunch.', 'Mood restored.'],
  nap: ['Tiny nap time.', 'Zzz...', 'Wake me later.'],
  play: ['Spin mode!', 'Again!', 'That was fun.'],
  pet: ['Pat accepted.', 'Hey friend.', 'More pats?'],
  walk: ['Tiny steps.', 'Moving.', 'Scoot.'],
  skin: ['New look.', 'Skin changed.', 'Fresh fit.'],
  focus: ['Focus started.', 'Work time.', 'I am with you.'],
  break: ['Break time.', 'Stretch a bit.', 'Rest your eyes.'],
  reminder: ['Reminder.', 'Time check.', 'Heads up.'],
  codex: ['Working on it.', 'Reading the project.', 'Tiny keyboard, big task.'],
  success: ['Task complete.', 'Nice work.', 'All done.'],
  error: ['That needs another look.', 'Something went wrong.', 'Let us check it.']
};

const SKINS = new Set(['mint', 'calico', 'night', 'cotton', 'bot']);
const PANEL_TITLES = {
  chat: 'Chat',
  hub: 'Hub'
};
const SKIN_STORAGE_KEY = 'desktop-pet-skin';
const ASSISTANT_HISTORY_KEY = 'desktop-pet-assistant-history';
const CUSTOM_REMINDERS_KEY = 'desktop-pet-custom-reminders';
const TODO_STORAGE_KEY = 'desktop-pet-todos';
const PET_STATE_KEY = 'desktop-pet-state-v1';
const PET_STATE_VERSION = 1;
const REMINDER_CHECK_MS = 1000;
const FOCUS_TICK_MS = 1000;
const STAT_DECAY_MS = 5 * 60 * 1000;
const MAX_ACTIVITY_LOG = 40;
const MAX_RELATIVE_REMINDER_MS = 14 * 24 * 60 * 60 * 1000;
const DAILY_REMINDERS = [
  { id: 'morning', time: '10:30', text: '早上好。' },
  { id: 'lunch', time: '12:30', text: '该吃午饭了。' },
  { id: 'fruit', time: '14:45', text: '该吃水果了。' },
  { id: 'water', time: '16:30', text: '该喝水了。' },
  { id: 'offwork', time: '18:30', text: '该下班了。' }
];

const state = {
  mood: 72,
  energy: 86,
  mode: 'idle',
  activity: 'idle',
  transientMode: null,
  messageTimer: null,
  modeTimer: null,
  firedReminderKeys: new Set(),
  focusTimer: null,
  focusKind: null,
  focusRemaining: 0,
  focusPaused: false,
  focusEndAt: 0,
  focusTotalSeconds: 0,
  assistantOpen: false,
  assistantBusy: false,
  assistantMode: 'deepseek',
  assistantHistory: [],
  codexConfig: {
    workingDirectory: '',
    sandbox: 'read-only',
    hasSession: false
  },
  activeCodexRunId: null,
  activeCodexMessage: null,
  dragPointerId: null,
  dragStartX: 0,
  dragStartY: 0,
  dragLastX: 0,
  dragLastY: 0,
  dragMoved: false,
  suppressNextClick: false,
  activePage: 'chat',
  activeHubSection: 'memo',
  memoLoaded: false,
  settingsLoaded: false,
  customReminders: [],
  todos: [],
  growth: {
    xp: 0,
    focusMinutes: 0,
    focusSessions: 0,
    todosCompleted: 0,
    codexTasks: 0,
    daysTogether: 0,
    streak: 0,
    lastVisitDay: '',
    today: { day: '', focusMinutes: 0, todosCompleted: 0, codexTasks: 0 }
  },
  activityLog: [],
  lastDecayAt: Date.now()
};

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function pick(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function loadJsonStorage(key, fallback) {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) || '');
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function saveJsonStorage(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

function loadObjectStorage(key, fallback) {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) || '');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function createId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function setMeters() {
  moodMeter.style.width = `${state.mood}%`;
  energyMeter.style.width = `${state.energy}%`;
}

function getLevelDetails(xp = state.growth.xp) {
  let level = 1;
  let floor = 0;
  let ceiling = 40;

  while (xp >= ceiling) {
    level += 1;
    floor = ceiling;
    ceiling += 40 + (level - 1) * 20;
  }

  return { level, floor, ceiling };
}

function getCompanionTitle(level) {
  if (level >= 8) return 'Project Partner';
  if (level >= 5) return 'Focus Keeper';
  if (level >= 3) return 'Work Buddy';
  return 'Desk Buddy';
}

function renderJourney() {
  if (!journeySection) return;
  const { level, floor, ceiling } = getLevelDetails();
  const progress = ((state.growth.xp - floor) / Math.max(1, ceiling - floor)) * 100;
  companionTitle.textContent = getCompanionTitle(level);
  companionLevel.textContent = `Level ${level}`;
  companionXp.textContent = `${state.growth.xp - floor} / ${ceiling - floor} XP`;
  companionProgress.style.width = `${clamp(progress)}%`;
  journeyFocus.textContent = `${state.growth.today.focusMinutes} min`;
  journeyTodos.textContent = String(state.growth.today.todosCompleted);
  journeyCodex.textContent = String(state.growth.today.codexTasks);
  journeyDays.textContent = String(Math.max(1, state.growth.daysTogether));

  journeyLog.replaceChildren();
  const recent = state.activityLog.slice(-8).reverse();
  if (recent.length === 0) {
    renderEmptyList(journeyLog, 'Your shared moments will appear here.');
    return;
  }

  recent.forEach((entry) => {
    const row = document.createElement('div');
    row.className = 'journey-entry';
    const text = document.createElement('span');
    text.textContent = entry.text;
    const time = document.createElement('time');
    time.dateTime = new Date(entry.at).toISOString();
    time.textContent = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit' }).format(new Date(entry.at));
    row.append(text, time);
    journeyLog.appendChild(row);
  });
}

function persistPetState() {
  const snapshot = {
    version: PET_STATE_VERSION,
    mood: state.mood,
    energy: state.energy,
    focus: {
      kind: state.focusKind,
      remaining: state.focusRemaining,
      paused: state.focusPaused,
      endAt: state.focusEndAt,
      totalSeconds: state.focusTotalSeconds
    },
    growth: state.growth,
    activityLog: state.activityLog.slice(-MAX_ACTIVITY_LOG),
    lastDecayAt: state.lastDecayAt
  };
  window.localStorage.setItem(PET_STATE_KEY, JSON.stringify(snapshot));
}

function normalizeToday(value) {
  const day = getDayKey(new Date());
  if (!value || value.day !== day) {
    return { day, focusMinutes: 0, todosCompleted: 0, codexTasks: 0 };
  }
  return {
    day,
    focusMinutes: Math.max(0, Number(value.focusMinutes) || 0),
    todosCompleted: Math.max(0, Number(value.todosCompleted) || 0),
    codexTasks: Math.max(0, Number(value.codexTasks) || 0)
  };
}

function loadPetState() {
  const snapshot = loadObjectStorage(PET_STATE_KEY, {});
  const savedMood = Number(snapshot.mood);
  const savedEnergy = Number(snapshot.energy);
  state.mood = clamp(Number.isFinite(savedMood) ? savedMood : state.mood);
  state.energy = clamp(Number.isFinite(savedEnergy) ? savedEnergy : state.energy);
  state.lastDecayAt = Number(snapshot.lastDecayAt) || Date.now();

  const growth = snapshot.growth && typeof snapshot.growth === 'object' ? snapshot.growth : {};
  state.growth = {
    xp: Math.max(0, Number(growth.xp) || 0),
    focusMinutes: Math.max(0, Number(growth.focusMinutes) || 0),
    focusSessions: Math.max(0, Number(growth.focusSessions) || 0),
    todosCompleted: Math.max(0, Number(growth.todosCompleted) || 0),
    codexTasks: Math.max(0, Number(growth.codexTasks) || 0),
    daysTogether: Math.max(0, Number(growth.daysTogether) || 0),
    streak: Math.max(0, Number(growth.streak) || 0),
    lastVisitDay: String(growth.lastVisitDay || ''),
    today: normalizeToday(growth.today)
  };
  state.activityLog = Array.isArray(snapshot.activityLog)
    ? snapshot.activityLog
        .filter((entry) => entry && typeof entry.text === 'string' && Number.isFinite(Number(entry.at)))
        .map((entry) => ({ text: entry.text, at: Number(entry.at) }))
        .slice(-MAX_ACTIVITY_LOG)
    : [];

  const focus = snapshot.focus && typeof snapshot.focus === 'object' ? snapshot.focus : {};
  if (['focus', 'break'].includes(focus.kind)) {
    state.focusKind = focus.kind;
    state.focusPaused = focus.paused === true;
    state.focusRemaining = Math.max(0, Number(focus.remaining) || 0);
    state.focusEndAt = state.focusPaused ? 0 : Math.max(0, Number(focus.endAt) || 0);
    state.focusTotalSeconds = Math.max(state.focusRemaining, Number(focus.totalSeconds) || 0);
  }
}

function recordMoment(text) {
  state.activityLog.push({ text: String(text), at: Date.now() });
  state.activityLog = state.activityLog.slice(-MAX_ACTIVITY_LOG);
  renderJourney();
}

function awardProgress({ xp = 0, focusMinutes = 0, todo = 0, codex = 0, moment = '' }) {
  state.growth.xp += Math.max(0, Math.round(xp));
  state.growth.focusMinutes += focusMinutes;
  state.growth.todosCompleted += todo;
  state.growth.codexTasks += codex;
  state.growth.today.focusMinutes += focusMinutes;
  state.growth.today.todosCompleted += todo;
  state.growth.today.codexTasks += codex;
  if (focusMinutes > 0) state.growth.focusSessions += 1;
  if (moment) recordMoment(moment);
  persistPetState();
  renderJourney();
}

function registerDailyVisit() {
  const today = getDayKey(new Date());
  if (state.growth.lastVisitDay === today) return;

  const previous = state.growth.lastVisitDay ? new Date(`${state.growth.lastVisitDay}T00:00:00`) : null;
  const current = new Date(`${today}T00:00:00`);
  const gap = previous ? Math.round((current - previous) / (24 * 60 * 60 * 1000)) : 0;
  state.growth.streak = gap === 1 ? state.growth.streak + 1 : 1;
  state.growth.daysTogether += 1;
  state.growth.lastVisitDay = today;
  state.growth.today = normalizeToday(null);
  state.growth.xp += 2;
  recordMoment(`Day ${state.growth.daysTogether} together`);
  persistPetState();
}

function say(kind, explicitText) {
  const text = explicitText || pick(messages[kind] || messages.idle);
  window.clearTimeout(state.messageTimer);
  bubble.textContent = text;
  bubble.classList.add('is-visible');
  stats.classList.add('is-visible');

  state.messageTimer = window.setTimeout(() => {
    bubble.classList.remove('is-visible');
    stats.classList.remove('is-visible');
  }, explicitText && explicitText.length > 14 ? 4200 : 2400);
}

const BEHAVIOR_CLASSES = [
  'is-happy',
  'is-playing',
  'is-walking',
  'is-sleeping',
  'is-focusing',
  'is-resting',
  'is-codex-thinking',
  'is-codex-working',
  'is-codex-success',
  'is-codex-error'
];

function applyBehavior() {
  pet.classList.remove(...BEHAVIOR_CLASSES);
  const effectiveMode = state.transientMode || state.activity;
  state.mode = effectiveMode;
  const className = {
    happy: 'is-happy',
    play: 'is-playing',
    walk: 'is-walking',
    sleep: 'is-sleeping',
    focus: 'is-focusing',
    break: 'is-resting',
    'codex-thinking': 'is-codex-thinking',
    'codex-command': 'is-codex-working',
    'codex-editing': 'is-codex-working',
    'codex-tool': 'is-codex-working',
    'codex-success': 'is-codex-success',
    'codex-error': 'is-codex-error'
  }[effectiveMode];
  if (className) pet.classList.add(className);
}

function setActivity(activity = 'idle') {
  state.activity = activity;
  applyBehavior();
}

function setMode(mode, duration = 1400) {
  window.clearTimeout(state.modeTimer);
  state.transientMode = mode === 'idle' ? null : mode;
  applyBehavior();

  if (duration > 0 && mode !== 'sleep') {
    state.modeTimer = window.setTimeout(() => {
      state.transientMode = null;
      applyBehavior();
    }, duration);
  }
}

function adjustStats({ mood = 0, energy = 0 }) {
  state.mood = clamp(state.mood + mood);
  state.energy = clamp(state.energy + energy);
  setMeters();
  if (!state.activeCodexRunId && !state.focusKind && ['idle', 'sleep'].includes(state.activity)) {
    restoreWorkActivity();
  }
  persistPetState();
}

function setSkin(skin) {
  const nextSkin = SKINS.has(skin) ? skin : 'mint';
  document.body.dataset.skin = nextSkin;
  window.localStorage.setItem(SKIN_STORAGE_KEY, nextSkin);
  window.petApi?.setSkin(nextSkin);
}

function formatDuration(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function formatDateTime(timestamp) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(timestamp));
}

function saveAssistantHistory() {
  const recentHistory = state.assistantHistory.slice(-24);
  state.assistantHistory = recentHistory;
  window.localStorage.setItem(ASSISTANT_HISTORY_KEY, JSON.stringify(recentHistory));
}

function clearAssistantHistory(provider) {
  state.assistantHistory = state.assistantHistory.filter((message) => (message.provider || 'deepseek') !== provider);
  saveAssistantHistory();
  renderAssistantHistory();
}

function renderAssistantMessage(message) {
  const provider = message.provider || 'deepseek';
  if (provider !== state.assistantMode) return;

  message.id ||= createId('message');
  const item = document.createElement('article');
  item.className = `assistant-message is-${message.role}`;
  item.classList.toggle('is-error', message.isError === true);
  item.dataset.messageId = message.id;
  item.textContent = message.text;
  assistantLog.appendChild(item);
  assistantLog.scrollTop = assistantLog.scrollHeight;
}

function renderAssistantHistory() {
  assistantLog.replaceChildren();
  state.assistantHistory.forEach(renderAssistantMessage);
}

function addAssistantMessage(role, text, options = {}) {
  const message = {
    id: createId('message'),
    role,
    text,
    ts: Date.now(),
    provider: options.provider || state.assistantMode
  };
  state.assistantHistory.push(message);
  renderAssistantMessage(message);
  saveAssistantHistory();
  return message;
}

function updateAssistantMessage(message, text, isError = false) {
  if (!message) return;
  message.text = String(text || '');
  message.isError = Boolean(isError);
  const item = assistantLog.querySelector(`[data-message-id="${message.id}"]`);
  if (item) {
    item.textContent = message.text;
    item.classList.toggle('is-error', message.isError);
    assistantLog.scrollTop = assistantLog.scrollHeight;
  }
  saveAssistantHistory();
}

function removeAssistantMessage(message) {
  const index = state.assistantHistory.indexOf(message);
  if (index >= 0) {
    state.assistantHistory.splice(index, 1);
    saveAssistantHistory();
  }

  renderAssistantHistory();
}

function loadAssistantHistory() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(ASSISTANT_HISTORY_KEY) || '[]');
    state.assistantHistory = Array.isArray(parsed)
      ? parsed.slice(-24).map((message) => ({ ...message, id: message.id || createId('message'), provider: message.provider || 'deepseek' }))
      : [];
  } catch {
    state.assistantHistory = [];
  }

  state.assistantHistory.forEach((message) => {
    if (
      message.role === 'assistant' &&
      (message.text?.startsWith('I can help with focus') ||
        message.text?.startsWith('Hi. I can chat') ||
        message.text?.startsWith('Local assistant mode is on') ||
        message.text?.startsWith('你好，我可以'))
    ) {
      message.localOnly = true;
    }
  });
  saveAssistantHistory();

  if (state.assistantHistory.length === 0) {
    const welcomeMessage = addAssistantMessage(
      'assistant',
      '你好，我可以聊天，也能直接帮你创建提醒、待办和备忘。比如：30分钟后提醒我喝水。'
    );
    welcomeMessage.localOnly = true;
    saveAssistantHistory();
    return;
  }

  renderAssistantHistory();
}

function saveCustomReminders() {
  state.customReminders = state.customReminders
    .filter((reminder) => !reminder.fired || Date.now() - reminder.dueAt < 24 * 60 * 60 * 1000)
    .slice(-80);
  saveJsonStorage(CUSTOM_REMINDERS_KEY, state.customReminders);
  renderReminders();
}

function saveTodos() {
  state.todos = state.todos.slice(-120);
  saveJsonStorage(TODO_STORAGE_KEY, state.todos);
  renderTodos();
}

function loadTodos() {
  return loadJsonStorage(TODO_STORAGE_KEY, [])
    .filter((todo) => todo && typeof todo.text === 'string' && todo.text.trim())
    .map((todo) => {
      const done = todo.done === true;
      const completedAt = Number(todo.completedAt) || null;
      return {
        ...todo,
        id: String(todo.id || createId('todo')),
        text: todo.text.trim(),
        done,
        completedAt: done ? completedAt : null,
        rewardedAt: Number(todo.rewardedAt) || (done ? completedAt || 1 : null)
      };
    })
    .slice(-120);
}

function renderEmptyList(target, text) {
  target.replaceChildren();
  const item = document.createElement('p');
  item.className = 'empty-state';
  item.textContent = text;
  target.appendChild(item);
}

function renderReminders() {
  if (!reminderList) return;

  const pending = state.customReminders
    .filter((reminder) => !reminder.fired)
    .sort((a, b) => a.dueAt - b.dueAt);

  if (pending.length === 0) {
    renderEmptyList(reminderList, 'No pending reminders.');
    return;
  }

  reminderList.replaceChildren();
  pending.forEach((reminder) => {
    const item = document.createElement('article');
    item.className = 'task-row reminder-row';

    const body = document.createElement('span');
    body.className = 'task-body';
    body.textContent = reminder.text;

    const meta = document.createElement('span');
    meta.className = 'task-meta';
    meta.textContent = formatDateTime(reminder.dueAt);

    const remove = document.createElement('button');
    remove.className = 'icon-button';
    remove.type = 'button';
    remove.dataset.action = 'delete-reminder';
    remove.dataset.id = reminder.id;
    remove.setAttribute('aria-label', 'Delete reminder');
    remove.textContent = 'x';

    item.append(body, meta, remove);
    reminderList.appendChild(item);
  });
}

function renderTodos() {
  if (!todoList) return;

  if (state.todos.length === 0) {
    renderEmptyList(todoList, 'No todos yet.');
    return;
  }

  todoList.replaceChildren();
  state.todos.forEach((todo) => {
    const item = document.createElement('article');
    item.className = `task-row${todo.done ? ' is-done' : ''}`;

    const toggle = document.createElement('button');
    toggle.className = 'todo-toggle';
    toggle.type = 'button';
    toggle.dataset.action = 'toggle-todo';
    toggle.dataset.id = todo.id;
    toggle.setAttribute('aria-label', todo.done ? 'Mark todo as open' : 'Mark todo as done');
    toggle.textContent = todo.done ? '✓' : '';

    const body = document.createElement('span');
    body.className = 'task-body';
    body.textContent = todo.text;

    const remove = document.createElement('button');
    remove.className = 'icon-button';
    remove.type = 'button';
    remove.dataset.action = 'delete-todo';
    remove.dataset.id = todo.id;
    remove.setAttribute('aria-label', 'Delete todo');
    remove.textContent = 'x';

    item.append(toggle, body, remove);
    todoList.appendChild(item);
  });
}

function addTodo(text) {
  const cleanText = String(text || '').trim();
  if (!cleanText) return null;

  const todo = {
    id: createId('todo'),
    text: cleanText,
    done: false,
    rewardedAt: null,
    createdAt: Date.now()
  };
  state.todos.unshift(todo);
  saveTodos();
  setMode('happy', 650);
  say('reminder', 'Todo added.');
  return todo;
}

function addCustomReminder(text, dueAt) {
  const cleanText = String(text || '').trim() || '该做的事';
  const reminder = {
    id: createId('reminder'),
    text: cleanText,
    dueAt,
    createdAt: Date.now(),
    fired: false
  };

  state.customReminders.push(reminder);
  saveCustomReminders();
  setMode('happy', 650);
  say('reminder', 'Reminder set.');
  return reminder;
}

function setStatus(element, text, isError = false) {
  if (!element) return;
  element.textContent = text;
  element.classList.toggle('is-error', isError);
}

async function loadMemoPage(force = false) {
  if (!force && state.memoLoaded) return;

  setStatus(memoStatus, 'Loading...');
  const result = await window.petApi?.readMemo();
  if (result?.ok) {
    memoTextarea.value = result.text || '';
    state.memoLoaded = true;
    setStatus(memoStatus, result.path ? `Saved at ${result.path}` : 'Memo loaded.');
    return;
  }

  setStatus(memoStatus, result?.error || 'Could not load memo.', true);
}

async function saveMemoPage() {
  setStatus(memoStatus, 'Saving...');
  const result = await window.petApi?.saveMemo(memoTextarea.value);
  if (result?.ok) {
    state.memoLoaded = true;
    setStatus(memoStatus, result.path ? `Saved at ${result.path}` : 'Saved.');
    say('reminder', 'Memo saved.');
    return;
  }

  setStatus(memoStatus, result?.error || 'Could not save memo.', true);
}

function setCodexActivity(text = '', isError = false) {
  codexActivity.textContent = text;
  codexActivity.hidden = !text;
  codexActivity.classList.toggle('is-error', Boolean(isError));
}

function updateCodexContext() {
  const workingDirectory = state.codexConfig.workingDirectory || 'No project folder';
  const parts = workingDirectory.split(/[\\/]/).filter(Boolean);
  const folderName = parts.at(-1) || workingDirectory;
  const access = state.codexConfig.sandbox === 'workspace-write' ? 'Can edit' : 'Read only';
  const session = state.codexConfig.hasSession ? 'Session active' : 'New session';
  codexContext.textContent = `${folderName} | ${access} | ${session}`;
  codexContext.title = workingDirectory;
}

function applyAppConfig(config) {
  state.codexConfig = {
    workingDirectory: config.codex?.workingDirectory || '',
    sandbox: config.codex?.sandbox || 'read-only',
    hasSession: config.codex?.hasSession === true
  };
  updateCodexContext();
}

async function setAssistantMode(mode, persist = true) {
  if (state.assistantBusy) return;
  const nextMode = mode === 'codex' ? 'codex' : 'deepseek';
  state.assistantMode = nextMode;
  assistantModeButtons.forEach((button) => {
    const active = button.dataset.assistantMode === nextMode;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  codexControls.hidden = nextMode !== 'codex';
  assistantInput.placeholder = nextMode === 'codex' ? 'Ask Codex about this project...' : 'Ask anything...';
  setCodexActivity();
  renderAssistantHistory();
  updateCodexContext();

  if (persist) {
    const result = await window.petApi?.setAssistantMode(nextMode);
    if (!result?.ok) {
      setCodexActivity(result?.error || 'Could not save assistant mode.', true);
    }
  }
}

async function initializeAssistantConfig() {
  const config = await window.petApi?.getConfig();
  if (!config?.ok) return;
  applyAppConfig(config);
  await setAssistantMode(config.assistantMode, false);
}

async function loadSettingsPage(force = false) {
  if (!force && state.settingsLoaded) return;

  setStatus(settingsStatus, 'Loading...');
  const config = await window.petApi?.getConfig();
  if (!config?.ok) {
    setStatus(settingsStatus, config?.error || 'Could not load settings.', true);
    return;
  }

  settingsAssistantMode.value = config.assistantMode || 'deepseek';
  settingsBaseUrl.value = config.chat?.baseUrl || '';
  settingsModel.value = config.chat?.model || '';
  settingsApiKey.value = '';
  settingsApiKey.placeholder = config.chat?.apiKeyConfigured ? 'API key is saved. Leave blank to keep it.' : 'Paste API key';
  settingsClearApiKey.checked = false;
  settingsLocation.value = config.location || '';
  settingsSystemPrompt.value = config.chat?.systemPrompt || '';
  settingsCodexDirectory.value = config.codex?.workingDirectory || '';
  settingsCodexSandbox.value = config.codex?.sandbox || 'read-only';
  settingsClipboardCapture.checked = config.clipboardCaptureEnabled === true;
  settingsKeyState.textContent = config.chat?.apiKeyConfigured ? 'API key configured' : 'No API key saved';
  applyAppConfig(config);
  state.settingsLoaded = true;
  setStatus(settingsStatus, 'Settings loaded.');
}

async function saveSettingsPage(event) {
  event.preventDefault();
  setStatus(settingsStatus, 'Saving...');
  const result = await window.petApi?.saveConfig({
    assistantMode: settingsAssistantMode.value,
    chat: {
      baseUrl: settingsBaseUrl.value,
      model: settingsModel.value,
      apiKey: settingsApiKey.value,
      clearApiKey: settingsClearApiKey.checked,
      systemPrompt: settingsSystemPrompt.value
    },
    codex: {
      workingDirectory: settingsCodexDirectory.value,
      sandbox: settingsCodexSandbox.value
    },
    location: settingsLocation.value,
    clipboardCaptureEnabled: settingsClipboardCapture.checked
  });

  if (!result?.ok) {
    setStatus(settingsStatus, result?.error || 'Could not save settings.', true);
    return;
  }

  state.settingsLoaded = false;
  await loadSettingsPage(true);
  await setAssistantMode(result.assistantMode, false);
  say('reminder', 'Settings saved.');
}

async function browseCodexDirectory() {
  const result = await window.petApi?.selectCodexDirectory();
  if (result?.ok && result.path) {
    settingsCodexDirectory.value = result.path;
  }
}

function focusAssistantPage() {
  if (state.activePage === 'chat') {
    assistantInput.focus();
  } else if (state.activeHubSection === 'memo') {
    memoTextarea.focus();
  } else if (state.activeHubSection === 'todos') {
    todoInput.focus();
  } else if (state.activeHubSection === 'settings') {
    settingsBaseUrl.focus();
  }
}

function setHubSection(section = 'memo') {
  const nextSection = ['memo', 'todos', 'journey', 'settings'].includes(section) ? section : 'memo';
  state.activeHubSection = nextSection;

  hubTabs.forEach((tab) => {
    const active = tab.dataset.hubSection === nextSection;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  hubSections.forEach((hubSection) => {
    const active = hubSection.dataset.hubSection === nextSection;
    hubSection.classList.toggle('is-active', active);
    hubSection.setAttribute('aria-hidden', active ? 'false' : 'true');
  });

  if (nextSection === 'memo') {
    loadMemoPage();
  } else if (nextSection === 'todos') {
    renderTodos();
    renderReminders();
  } else if (nextSection === 'journey') {
    renderJourney();
  } else if (nextSection === 'settings') {
    loadSettingsPage();
  }
}

function setAssistantPanel(panel, section = 'memo') {
  const nextPanel = PANEL_TITLES[panel] ? panel : 'chat';
  state.activePage = nextPanel;
  assistantTitle.textContent = PANEL_TITLES[nextPanel];
  assistantPanel.dataset.panel = nextPanel;

  assistantPages.forEach((page) => {
    const active = page.dataset.page === nextPanel;
    page.classList.toggle('is-active', active);
    page.setAttribute('aria-hidden', active ? 'false' : 'true');
  });

  if (nextPanel === 'hub') {
    setHubSection(section);
  }

  window.setTimeout(focusAssistantPage, 80);
}

function openAssistant(page = 'chat', section = 'memo') {
  if (!state.assistantOpen) {
    state.assistantOpen = true;
    document.body.classList.add('no-motion');
    document.body.classList.remove('assistant-closing');
    document.body.classList.add('assistant-open');
    assistantPanel.setAttribute('aria-hidden', 'false');
    window.petApi?.setAssistantExpanded(true);
    window.setTimeout(() => document.body.classList.remove('no-motion'), 220);
  }

  setAssistantPanel(page, section);
}

function closeAssistant() {
  state.assistantOpen = false;
  document.body.classList.add('no-motion');
  document.body.classList.add('assistant-closing');
  assistantPanel.setAttribute('aria-hidden', 'true');
  window.requestAnimationFrame(() => {
    document.body.classList.remove('assistant-open');
    window.petApi?.setAssistantExpanded(false);
  });
  window.setTimeout(() => {
    document.body.classList.remove('assistant-closing');
    document.body.classList.remove('no-motion');
  }, 220);
}

function beginPetDrag(event) {
  if (event.button !== 0) return;

  event.preventDefault();
  state.dragPointerId = event.pointerId;
  state.dragStartX = event.screenX;
  state.dragStartY = event.screenY;
  state.dragLastX = event.screenX;
  state.dragLastY = event.screenY;
  state.dragMoved = false;
  pet.setPointerCapture(event.pointerId);
}

function movePetDrag(event) {
  if (state.dragPointerId !== event.pointerId) return;

  event.preventDefault();
  const totalDx = event.screenX - state.dragStartX;
  const totalDy = event.screenY - state.dragStartY;
  const dx = event.screenX - state.dragLastX;
  const dy = event.screenY - state.dragLastY;

  if (!state.dragMoved && Math.hypot(totalDx, totalDy) < 4) return;

  state.dragMoved = true;
  state.suppressNextClick = true;
  state.dragLastX = event.screenX;
  state.dragLastY = event.screenY;
  setMode('walk', 250);
  window.petApi?.nudge(dx, dy);
}

function endPetDrag(event) {
  if (state.dragPointerId !== event.pointerId) return;

  event.preventDefault();
  try {
    pet.releasePointerCapture(event.pointerId);
  } catch {
    // Pointer capture may already be released if the window changed focus.
  }

  state.dragPointerId = null;
  if (state.dragMoved) {
    state.suppressNextClick = true;
    window.setTimeout(() => {
      state.suppressNextClick = false;
    }, 0);
  }
}

function cancelPetDrag(event) {
  if (state.dragPointerId !== event.pointerId) return;
  state.dragPointerId = null;
  state.dragMoved = false;
}

function handlePetClick(event) {
  if (state.suppressNextClick) {
    event.preventDefault();
    event.stopPropagation();
    state.suppressNextClick = false;
    return;
  }

  petPat();
}

function getFocusSummary() {
  if (!state.focusKind) return '当前没有运行中的专注计时。';
  const label = state.focusKind === 'focus' ? '专注' : '休息';
  const prefix = state.focusPaused ? '已暂停' : label;
  return `${prefix} ${formatDuration(state.focusRemaining)}。`;
}

function getReminderSummary() {
  const pending = state.customReminders.filter((reminder) => !reminder.fired).length;
  return `每日提醒会一直开启。当前还有 ${pending} 个自定义提醒。你可以说“30分钟后提醒我喝水”。`;
}

async function saveAssistantNote(rawText) {
  const text = rawText.replace(/^(note:|note：|记一下[:：]?|备忘[:：]?)/i, '').trim();
  if (!text) return '要保存什么内容？比如：note: 午饭后回电话。';

  const saved = await window.petApi?.appendMemo({ text, source: 'assistant note' });
  state.memoLoaded = false;
  return saved ? '已保存到备忘录。' : '保存失败，请稍后再试。';
}

function getRemoteChatMessages() {
  return state.assistantHistory
    .filter((message) => ['user', 'assistant'].includes(message.role))
    .filter((message) => (message.provider || 'deepseek') === 'deepseek')
    .filter((message) => !message.localOnly)
    .map((message) => ({ role: message.role, content: message.text }));
}

function setAssistantBusy(busy) {
  state.assistantBusy = Boolean(busy);
  assistantInput.disabled = state.assistantBusy;
  assistantModeButtons.forEach((button) => {
    button.disabled = state.assistantBusy;
  });
  codexNewSession.disabled = state.assistantBusy;
  if (assistantSubmit) {
    assistantSubmit.disabled = state.assistantBusy;
    assistantSubmit.hidden = state.assistantBusy && state.assistantMode === 'codex';
  }
  assistantStop.hidden = !(state.assistantBusy && state.assistantMode === 'codex');
}

function parseNumberToken(token) {
  const cleanToken = String(token || '').trim();
  if (/^\d+$/.test(cleanToken)) return Number(cleanToken);

  const digits = {
    零: 0,
    一: 1,
    二: 2,
    两: 2,
    三: 3,
    四: 4,
    五: 5,
    六: 6,
    七: 7,
    八: 8,
    九: 9
  };

  if (cleanToken === '十') return 10;
  const tenIndex = cleanToken.indexOf('十');
  if (tenIndex >= 0) {
    const tens = tenIndex === 0 ? 1 : digits[cleanToken[tenIndex - 1]] || 0;
    const ones = tenIndex === cleanToken.length - 1 ? 0 : digits[cleanToken[tenIndex + 1]] || 0;
    return tens * 10 + ones;
  }

  return digits[cleanToken] ?? Number.NaN;
}

function hasReminderVerb(text) {
  return /提醒|叫我|通知|记得|remind|timer|alarm/i.test(text);
}

function cleanTaskText(text) {
  return String(text || '')
    .replace(/^(请|帮我|麻烦你|麻烦|please)\s*/i, '')
    .replace(/^(添加|新增|创建|加一个|记一个)?\s*(待办|任务|todo)[:：]?\s*/i, '')
    .replace(/^(todo|task)[:：]?\s*/i, '')
    .trim();
}

function parseTodoRequest(text) {
  const trimmed = text.trim();

  if (/^(todo|task)[:：]/i.test(trimmed) || /^(添加|新增|创建|加一个|记一个)?\s*(待办|任务)[:：]?\s*/.test(trimmed)) {
    return cleanTaskText(trimmed);
  }

  const chineseObjectMatch = trimmed.match(/把(.{1,80})(加入|添加到|放进)(待办|任务)/);
  if (chineseObjectMatch) return chineseObjectMatch[1].trim();

  const englishMatch = trimmed.match(/add\s+(.{1,80})\s+to\s+(?:my\s+)?(?:todo|task)s?/i);
  if (englishMatch) return englishMatch[1].trim();

  return '';
}

function cleanReminderText(text, timePhrase) {
  const escapedPhrase = timePhrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text
    .replace(new RegExp(escapedPhrase, 'i'), ' ')
    .replace(/提醒一下我|提醒我|提醒一下|提醒|叫我|通知我|通知|记得|remind me to|remind me|remind|timer|alarm/gi, ' ')
    .replace(/^(请|帮我|麻烦你|麻烦|please)\s*/i, '')
    .replace(/^(在|于|到|after|in)\s*/i, '')
    .replace(/[，。！？,.!?]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRelativeReminder(text) {
  const relativeMatch = text.match(
    /([0-9一二两三四五六七八九十]{1,8})\s*(秒|分钟|分|小时|天|seconds?|secs?|minutes?|mins?|hours?|hrs?|days?)\s*(?:后|later)?/i
  );
  if (!relativeMatch) return null;
  if (!hasReminderVerb(text) && !/后|later/i.test(text)) return null;

  const amount = parseNumberToken(relativeMatch[1]);
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const unit = relativeMatch[2].toLowerCase();
  const multiplier =
    unit === '秒' || unit.startsWith('sec')
      ? 1000
      : unit === '分钟' || unit === '分' || unit.startsWith('min')
        ? 60 * 1000
        : unit === '小时' || unit.startsWith('hour') || unit.startsWith('hr')
          ? 60 * 60 * 1000
          : 24 * 60 * 60 * 1000;
  const delay = amount * multiplier;

  if (delay < 1000 || delay > MAX_RELATIVE_REMINDER_MS) return null;

  return {
    dueAt: Date.now() + delay,
    text: cleanReminderText(text, relativeMatch[0]) || '该做的事'
  };
}

function parseChineseAbsoluteReminder(text) {
  if (!hasReminderVerb(text)) return null;

  const absoluteMatch = text.match(
    /(今天|明天|后天)?\s*(早上|上午|中午|下午|晚上|今晚)?\s*([0-9一二两三四五六七八九十]{1,4})\s*(?:[点:：]\s*([0-9一二两三四五六七八九十]{0,4}))?\s*(?:分)?/
  );
  if (!absoluteMatch || (!absoluteMatch[2] && !/[点:：]/.test(absoluteMatch[0]))) return null;

  let hour = parseNumberToken(absoluteMatch[3]);
  const minute = absoluteMatch[4] ? parseNumberToken(absoluteMatch[4]) : 0;
  if (!Number.isFinite(hour) || !Number.isFinite(minute) || hour > 23 || minute > 59) return null;

  const period = absoluteMatch[2] || '';
  if ((period.includes('下午') || period.includes('晚上') || period.includes('今晚')) && hour < 12) {
    hour += 12;
  } else if (period.includes('中午') && hour < 11) {
    hour += 12;
  }

  const due = new Date();
  if (absoluteMatch[1] === '明天') {
    due.setDate(due.getDate() + 1);
  } else if (absoluteMatch[1] === '后天') {
    due.setDate(due.getDate() + 2);
  }
  due.setHours(hour, minute, 0, 0);

  if (!absoluteMatch[1] && due.getTime() <= Date.now()) {
    due.setDate(due.getDate() + 1);
  }

  return {
    dueAt: due.getTime(),
    text: cleanReminderText(text, absoluteMatch[0]) || '该做的事'
  };
}

function parseEnglishAbsoluteReminder(text) {
  if (!hasReminderVerb(text)) return null;

  const absoluteMatch = text.match(/\b(today|tomorrow)?\s*(?:at\s*)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  if (!absoluteMatch) return null;

  let hour = Number(absoluteMatch[2]);
  const minute = absoluteMatch[3] ? Number(absoluteMatch[3]) : 0;
  const meridiem = absoluteMatch[4].toLowerCase();
  if (hour > 12 || minute > 59) return null;
  if (meridiem === 'pm' && hour < 12) hour += 12;
  if (meridiem === 'am' && hour === 12) hour = 0;

  const due = new Date();
  if (absoluteMatch[1]?.toLowerCase() === 'tomorrow') {
    due.setDate(due.getDate() + 1);
  }
  due.setHours(hour, minute, 0, 0);

  if (!absoluteMatch[1] && due.getTime() <= Date.now()) {
    due.setDate(due.getDate() + 1);
  }

  return {
    dueAt: due.getTime(),
    text: cleanReminderText(text, absoluteMatch[0]) || 'the task'
  };
}

function parseReminderRequest(text) {
  return parseRelativeReminder(text) || parseChineseAbsoluteReminder(text) || parseEnglishAbsoluteReminder(text);
}

function getLocalAssistantIntent(text) {
  const normalized = text.trim().toLowerCase();

  if (parseReminderRequest(text)) return 'create-reminder';
  if (parseTodoRequest(text)) return 'create-todo';
  if (/^(note:|note：|记一下|备忘)/i.test(text)) return 'note';
  if (/设置|配置|settings?|config/i.test(text)) return 'settings';
  if (normalized.includes('weather') || /天气|气温|温度|下雨/.test(text)) return 'weather';
  if (normalized.includes('time') || normalized.includes('date') || /几点|时间|日期|今天几号/.test(text)) return 'time';
  if (normalized.includes('focus') || /番茄|专注/.test(text)) return 'focus';
  if (normalized.includes('todo') || /待办|任务/.test(text)) return 'todos';
  if (normalized.includes('memo') || normalized.includes('clipboard') || /备忘录|备忘|剪贴板/.test(text)) return 'memo';
  if (normalized.includes('companion') || normalized.includes('progress') || /陪伴|成长|等级|经验/.test(text)) return 'journey';
  if (normalized.includes('remind') || /提醒/.test(text)) return 'reminder';
  if (normalized.includes('help') || /帮助|能做什么/.test(text)) return 'help';

  return null;
}

function extractWeatherLocation(text) {
  const trimmed = text.trim();
  const englishMatch = trimmed.match(/\b(?:weather|temperature)\s+(?:in|at|for)\s+([a-zA-Z\s.-]{2,40})/i);
  if (englishMatch) return englishMatch[1].replace(/[?.!,，。！？]+$/g, '').trim();

  const chineseBeforeWeather = trimmed.match(/([\u4e00-\u9fa5A-Za-z\s.-]{2,30})(?:的)?(?:天气|气温|温度)/);
  if (chineseBeforeWeather) {
    return chineseBeforeWeather[1].replace(/^(今天|现在|当前|请问|帮我查一下|查一下)/, '').trim();
  }

  const chineseAfterWeather = trimmed.match(/(?:天气|气温|温度).*?(?:在|查|看|查询)\s*([\u4e00-\u9fa5A-Za-z\s.-]{2,30})/);
  if (chineseAfterWeather) return chineseAfterWeather[1].replace(/[?.!,，。！？]+$/g, '').trim();

  return '';
}

function formatWeatherReply(result) {
  if (!result?.ok) {
    return result?.error || '现在查不到天气。';
  }

  return `${result.location} 当前天气：${result.description}，气温 ${result.temperature}，体感 ${result.apparentTemperature}，湿度 ${result.humidity}，风速 ${result.windSpeed}。`;
}

function restoreWorkActivity() {
  if (state.focusKind) {
    setActivity(state.focusKind);
  } else {
    setActivity(state.energy < 18 ? 'sleep' : 'idle');
  }
}

function setCodexPhase(phase = 'thinking') {
  const activity = {
    thinking: 'codex-thinking',
    command: 'codex-command',
    editing: 'codex-editing',
    tool: 'codex-tool',
    searching: 'codex-thinking',
    finishing: 'codex-thinking'
  }[phase] || 'codex-thinking';
  setActivity(activity);
}

function handleCodexEvent(event) {
  if (!event || event.runId !== state.activeCodexRunId) return;

  if (event.type === 'started') {
    setCodexActivity(event.resumed ? 'Continuing Codex session...' : 'Starting Codex session...');
    setCodexPhase('thinking');
    say('codex');
    return;
  }
  if (event.type === 'session') {
    state.codexConfig.hasSession = true;
    updateCodexContext();
    return;
  }
  if (event.type === 'session-reset') {
    state.codexConfig.hasSession = false;
    updateCodexContext();
    setCodexActivity(event.text || 'Starting a new Codex session...');
    setCodexPhase('thinking');
    return;
  }
  if (event.type === 'message') {
    updateAssistantMessage(state.activeCodexMessage, event.text);
    return;
  }
  if (event.type === 'activity') {
    setCodexActivity(event.text);
    setCodexPhase(event.phase);
    return;
  }
  if (event.type === 'error') {
    setCodexActivity(event.text, true);
    setActivity('codex-error');
    say('error', 'Codex needs attention.');
    return;
  }
  if (event.type === 'stopped') {
    setCodexActivity(event.text || 'Codex stopped.', true);
    restoreWorkActivity();
  }
}

async function runCodexAssistant(prompt) {
  const runId = createId('codex-run');
  state.activeCodexRunId = runId;
  const result = await window.petApi?.codex({ prompt, runId });

  if (result?.ok) {
    state.codexConfig.hasSession = Boolean(result.sessionId || state.codexConfig.hasSession);
    updateCodexContext();
    setCodexActivity();
    setActivity('codex-success');
    adjustStats({ mood: 5, energy: -1 });
    awardProgress({ xp: 10, codex: 1, moment: 'Finished a Codex task together' });
    say('success', 'Codex task complete.');
    window.setTimeout(restoreWorkActivity, 1800);
    return { text: result.text, localOnly: false, reusePending: true };
  }

  const error = result?.stopped ? 'Codex stopped.' : result?.error || 'Codex is unavailable.';
  setCodexActivity(error, true);
  if (!result?.stopped) {
    setActivity('codex-error');
    say('error', 'Codex needs attention.');
    window.setTimeout(restoreWorkActivity, 2200);
  } else {
    restoreWorkActivity();
  }
  return { text: error, localOnly: true, reusePending: true, isError: true };
}

async function stopActiveCodex() {
  if (!state.activeCodexRunId) return;
  setCodexActivity('Stopping Codex...');
  const result = await window.petApi?.stopCodex();
  if (!result?.ok) {
    setCodexActivity(result?.error || 'Could not stop Codex.', true);
  }
}

async function startNewCodexSession() {
  if (state.assistantBusy) return;
  const result = await window.petApi?.resetCodexSession();
  if (!result?.ok) {
    setCodexActivity(result?.error || 'Could not start a new session.', true);
    return;
  }
  state.codexConfig.hasSession = false;
  clearAssistantHistory('codex');
  updateCodexContext();
  setCodexActivity('New Codex session ready.');
  window.setTimeout(() => {
    if (!state.assistantBusy) setCodexActivity();
  }, 1600);
}

async function generateAssistantReply(input) {
  const text = input.trim();
  const reminderRequest = parseReminderRequest(text);
  if (reminderRequest) {
    const reminder = addCustomReminder(reminderRequest.text, reminderRequest.dueAt);
    return { text: `已设置提醒：${reminder.text}，时间 ${formatDateTime(reminder.dueAt)}。`, localOnly: true };
  }

  const todoText = parseTodoRequest(text);
  if (todoText) {
    const todo = addTodo(todoText);
    return { text: todo ? `已添加待办：${todo.text}。` : '要添加什么待办？', localOnly: true };
  }

  const intent = getLocalAssistantIntent(text);

  if (intent === 'note') {
    return { text: await saveAssistantNote(text), localOnly: true };
  }

  if (intent === 'weather') {
    const result = await window.petApi?.getWeather(extractWeatherLocation(text));
    return { text: formatWeatherReply(result), localOnly: true };
  }

  if (intent === 'time') {
    const result = await window.petApi?.getTime();
    return { text: result?.text || '现在查不到时间。', localOnly: true };
  }

  if (intent === 'focus') {
    return { text: `${getFocusSummary()}可以从右键 Focus 菜单开始 25 分钟、50 分钟或 5 分钟休息。`, localOnly: true };
  }

  if (intent === 'reminder') {
    return { text: getReminderSummary(), localOnly: true };
  }

  if (intent === 'memo') {
    openAssistant('hub', 'memo');
    return { text: '已打开 Hub 里的备忘录。', localOnly: true };
  }

  if (intent === 'todos') {
    openAssistant('hub', 'todos');
    return { text: `已打开 Hub 里的待办。当前有 ${state.todos.filter((todo) => !todo.done).length} 个未完成待办。`, localOnly: true };
  }

  if (intent === 'journey') {
    const { level } = getLevelDetails();
    openAssistant('hub', 'journey');
    return {
      text: `已打开陪伴记录。现在是 ${getCompanionTitle(level)}，Level ${level}，我们已经一起度过 ${Math.max(1, state.growth.daysTogether)} 天。`,
      localOnly: true
    };
  }

  if (intent === 'settings') {
    openAssistant('hub', 'settings');
    return { text: '已打开 Hub 里的设置。', localOnly: true };
  }

  if (intent === 'help') {
    return {
      text: '你可以正常聊天，也可以直接说：30分钟后提醒我喝水、添加待办 买牛奶、note: 会议纪要、打开陪伴记录、打开设置。',
      localOnly: true
    };
  }

  if (state.assistantMode === 'codex') {
    return runCodexAssistant(text);
  }

  const result = await window.petApi?.chat({ messages: getRemoteChatMessages() });
  if (result?.ok) {
    return { text: result.text, localOnly: false };
  }

  return {
    text: result?.error || '聊天服务暂时不可用。请在设置里检查 API Key、Base URL 和网络。',
    localOnly: true
  };
}

async function submitAssistantMessage(event) {
  event.preventDefault();
  if (state.assistantBusy) return;

  const text = assistantInput.value.trim();
  if (!text) return;

  assistantInput.value = '';
  resizeAssistantInput();
  const localIntent = getLocalAssistantIntent(text);
  const userMessage = addAssistantMessage('user', text);
  if (localIntent) {
    userMessage.localOnly = true;
    saveAssistantHistory();
  }

  setAssistantBusy(true);
  const pendingMessage = addAssistantMessage('assistant', 'Thinking...');
  pendingMessage.localOnly = true;
  if (state.assistantMode === 'codex' && !localIntent) {
    state.activeCodexMessage = pendingMessage;
  }
  saveAssistantHistory();

  try {
    const reply = await generateAssistantReply(text);
    if (reply.reusePending) {
      updateAssistantMessage(pendingMessage, reply.text, reply.isError);
      pendingMessage.localOnly = Boolean(reply.localOnly);
      saveAssistantHistory();
    } else {
      removeAssistantMessage(pendingMessage);
      const assistantMessage = addAssistantMessage('assistant', reply.text);
      if (reply.localOnly) {
        assistantMessage.localOnly = true;
        saveAssistantHistory();
      }
    }
  } catch (error) {
    if (state.activeCodexMessage === pendingMessage) {
      updateAssistantMessage(pendingMessage, `Codex failed. ${error.message}`, true);
      pendingMessage.localOnly = true;
      setActivity('codex-error');
      say('error', 'Codex needs attention.');
      window.setTimeout(restoreWorkActivity, 2200);
    } else {
      removeAssistantMessage(pendingMessage);
      const errorMessage = addAssistantMessage('assistant', `Chat failed. ${error.message}`);
      errorMessage.localOnly = true;
      saveAssistantHistory();
    }
  } finally {
    state.activeCodexRunId = null;
    state.activeCodexMessage = null;
    setAssistantBusy(false);
    if (state.activePage === 'chat') {
      assistantInput.focus();
    }
  }
}

function resizeAssistantInput() {
  assistantInput.style.height = '32px';
  assistantInput.style.height = `${Math.min(96, Math.max(32, assistantInput.scrollHeight))}px`;
}

function handleAssistantInputKeydown(event) {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
  event.preventDefault();
  assistantForm.requestSubmit();
}

function getDayKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getTimeKey(date) {
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${hour}:${minute}`;
}

function shouldFireReminder(reminder, now) {
  const key = `${getDayKey(now)}:${reminder.id}`;
  if (state.firedReminderKeys.has(key)) return false;
  if (getTimeKey(now) !== reminder.time) return false;
  state.firedReminderKeys.add(key);
  return true;
}

function getHourlyMoveReminder(now) {
  if (now.getMinutes() !== 0) return null;

  const hour = now.getHours();
  if (hour < 10 || hour > 20) return null;

  return {
    id: `move-${hour}`,
    time: getTimeKey(now),
    text: '该活动下身体了。'
  };
}

function showReminder(text) {
  adjustStats({ mood: 4, energy: 2 });
  setMode('happy', 900);
  say('reminder', text);

  if (state.assistantOpen) {
    const reminderMessage = addAssistantMessage('assistant', `提醒：${text}`);
    reminderMessage.localOnly = true;
    saveAssistantHistory();
  }
}

function checkCustomReminders(now) {
  let changed = false;
  state.customReminders.forEach((reminder) => {
    if (reminder.fired || reminder.dueAt > now.getTime()) return;
    reminder.fired = true;
    changed = true;
    showReminder(reminder.text);
  });

  if (changed) {
    saveCustomReminders();
  }
}

function checkDailyReminders(now) {
  const hourlyReminder = getHourlyMoveReminder(now);
  const reminders = hourlyReminder ? [...DAILY_REMINDERS, hourlyReminder] : DAILY_REMINDERS;

  reminders.forEach((reminder) => {
    if (shouldFireReminder(reminder, now)) {
      showReminder(reminder.text);
    }
  });
}

function checkReminders() {
  const now = new Date();
  checkDailyReminders(now);
  checkCustomReminders(now);
}

function updateFocusStatus() {
  if (!state.focusKind) {
    focusStatus.textContent = '';
    focusStatus.classList.remove('is-visible', 'is-paused');
    return;
  }

  const label = state.focusKind === 'focus' ? 'Focus' : 'Break';
  const prefix = state.focusPaused ? 'Paused' : label;
  focusStatus.textContent = `${prefix} ${formatDuration(state.focusRemaining)}`;
  focusStatus.classList.toggle('is-paused', state.focusPaused);
  focusStatus.classList.add('is-visible');
}

function syncFocusState() {
  let nextState = 'idle';
  if (state.focusKind && state.focusPaused) {
    nextState = 'paused';
  } else if (state.focusKind === 'focus') {
    nextState = 'focus';
  } else if (state.focusKind === 'break') {
    nextState = 'break';
  }
  window.petApi?.setFocusState(nextState);
  if (!state.activeCodexRunId) {
    if (state.focusKind) {
      setActivity(state.focusKind);
    } else {
      restoreWorkActivity();
    }
  }
  updateFocusStatus();
  persistPetState();
}

function clearFocusTimer() {
  window.clearInterval(state.focusTimer);
  state.focusTimer = null;
}

function finishFocusTimer() {
  const finishedKind = state.focusKind;
  const completedMinutes = Math.max(1, Math.round(state.focusTotalSeconds / 60));
  clearFocusTimer();
  state.focusKind = null;
  state.focusRemaining = 0;
  state.focusPaused = false;
  state.focusEndAt = 0;
  state.focusTotalSeconds = 0;
  syncFocusState();

  if (finishedKind === 'focus') {
    adjustStats({ mood: 10, energy: -4 });
    awardProgress({
      xp: Math.max(8, Math.round(completedMinutes / 2)),
      focusMinutes: completedMinutes,
      moment: `Completed ${completedMinutes} minutes of focus`
    });
    setMode('happy', 1100);
    say('break', '专注结束，该休息了。');
  } else {
    adjustStats({ mood: 6, energy: 8 });
    setMode('happy', 900);
    say('focus', '休息结束，继续加油。');
  }
}

function showFocusStatus() {
  if (!state.focusKind) return;
  const label = state.focusKind === 'focus' ? 'Focus' : 'Break';
  const prefix = state.focusPaused ? 'Paused' : label;
  say(state.focusKind, `${prefix} ${formatDuration(state.focusRemaining)}`);
}

function tickFocusTimer() {
  if (!state.focusKind || state.focusPaused) return;

  state.focusRemaining = Math.max(0, Math.ceil((state.focusEndAt - Date.now()) / 1000));
  if (state.focusRemaining <= 0) {
    finishFocusTimer();
    return;
  }

  updateFocusStatus();
  persistPetState();
}

function startFocusTimer(kind, minutes) {
  clearFocusTimer();
  state.focusKind = kind;
  state.focusRemaining = minutes * 60;
  state.focusTotalSeconds = state.focusRemaining;
  state.focusPaused = false;
  state.focusEndAt = Date.now() + state.focusRemaining * 1000;
  syncFocusState();
  setMode(kind === 'focus' ? 'idle' : 'happy', 900);
  showFocusStatus();
  state.focusTimer = window.setInterval(tickFocusTimer, FOCUS_TICK_MS);
}

function toggleFocusPause() {
  if (!state.focusKind) {
    say('focus', 'No timer.');
    return;
  }

  if (state.focusPaused) {
    state.focusPaused = false;
    state.focusEndAt = Date.now() + state.focusRemaining * 1000;
  } else {
    state.focusRemaining = Math.max(0, Math.ceil((state.focusEndAt - Date.now()) / 1000));
    state.focusPaused = true;
    state.focusEndAt = 0;
  }
  syncFocusState();
  say('focus', state.focusPaused ? `Paused ${formatDuration(state.focusRemaining)}` : `Resume ${formatDuration(state.focusRemaining)}`);
}

function resetFocusTimer() {
  clearFocusTimer();
  state.focusKind = null;
  state.focusRemaining = 0;
  state.focusPaused = false;
  state.focusEndAt = 0;
  state.focusTotalSeconds = 0;
  syncFocusState();
  say('focus', 'Focus reset.');
}

function restoreFocusTimer() {
  if (!state.focusKind) {
    syncFocusState();
    return 'idle';
  }

  if (!state.focusPaused) {
    state.focusRemaining = Math.max(0, Math.ceil((state.focusEndAt - Date.now()) / 1000));
  }
  if (state.focusRemaining <= 0) {
    finishFocusTimer();
    return 'finished';
  }

  syncFocusState();
  state.focusTimer = window.setInterval(tickFocusTimer, FOCUS_TICK_MS);
  return 'active';
}

function handleFocusAction(action) {
  if (action === 'focus:start:25') {
    startFocusTimer('focus', 25);
  } else if (action === 'focus:start:50') {
    startFocusTimer('focus', 50);
  } else if (action === 'focus:break:5') {
    startFocusTimer('break', 5);
  } else if (action === 'focus:pause') {
    toggleFocusPause();
  } else if (action === 'focus:reset') {
    resetFocusTimer();
  }
}

function feed() {
  adjustStats({ mood: 12, energy: 4 });
  setMode('happy', 900);
  say('feed');
}

function nap() {
  adjustStats({ mood: 2, energy: 10 });
  setMode('sleep', 0);
  say('nap');

  window.clearTimeout(state.modeTimer);
  state.modeTimer = window.setTimeout(() => {
    setMode('idle', 0);
    say('idle', 'Awake.');
  }, 5500);
}

function play() {
  adjustStats({ mood: 8, energy: -10 });
  setMode('play', 900);
  say('play');
}

function petPat() {
  if (state.mode === 'sleep') {
    adjustStats({ mood: -2, energy: -2 });
    say('nap', 'Mmm... sleeping.');
    return;
  }

  adjustStats({ mood: 5, energy: -1 });
  setMode('happy', 650);
  say('pet');
}

function handleKeyboard(event) {
  const target = event.target;
  if (target?.closest?.('input, textarea, button, [contenteditable="true"]')) {
    return;
  }

  const moves = {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowUp: 'up',
    ArrowDown: 'down'
  };

  if (!moves[event.key]) return;
  event.preventDefault();
  setMode('walk', 500);
  window.petApi?.move(moves[event.key]);
}

function applyElapsedStatDecay() {
  const now = Date.now();
  const elapsedSteps = Math.min(6, Math.floor((now - state.lastDecayAt) / STAT_DECAY_MS));
  state.lastDecayAt = now;
  if (elapsedSteps <= 0) {
    persistPetState();
    return;
  }

  state.mood = clamp(state.mood - Math.ceil(elapsedSteps / 2));
  state.energy = clamp(state.energy - elapsedSteps);
  setMeters();
  restoreWorkActivity();
  persistPetState();
}

pet.addEventListener('pointerdown', beginPetDrag);
pet.addEventListener('pointermove', movePetDrag);
pet.addEventListener('pointerup', endPetDrag);
pet.addEventListener('pointercancel', cancelPetDrag);
pet.addEventListener('click', handlePetClick);
window.addEventListener('keydown', handleKeyboard);

hubTabs.forEach((tab) => {
  tab.addEventListener('click', () => setHubSection(tab.dataset.hubSection));
});
assistantModeButtons.forEach((button) => {
  button.addEventListener('click', () => setAssistantMode(button.dataset.assistantMode));
});
assistantForm.addEventListener('submit', submitAssistantMessage);
assistantInput.addEventListener('input', resizeAssistantInput);
assistantInput.addEventListener('keydown', handleAssistantInputKeydown);
assistantStop.addEventListener('click', stopActiveCodex);
codexNewSession.addEventListener('click', startNewCodexSession);
assistantClose.addEventListener('click', closeAssistant);
memoSave.addEventListener('click', saveMemoPage);
memoReload.addEventListener('click', () => loadMemoPage(true));
settingsForm.addEventListener('submit', saveSettingsPage);
settingsCodexBrowse.addEventListener('click', browseCodexDirectory);

todoForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const todo = addTodo(todoInput.value);
  if (todo) {
    todoInput.value = '';
  }
});

todoList.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const todo = state.todos.find((item) => item.id === button.dataset.id);
  if (!todo) return;

  if (button.dataset.action === 'toggle-todo') {
    const markingDone = !todo.done;
    todo.done = markingDone;
    todo.completedAt = markingDone ? Date.now() : null;
    if (markingDone && !todo.rewardedAt) {
      todo.rewardedAt = todo.completedAt;
      adjustStats({ mood: 6, energy: 1 });
      awardProgress({ xp: 5, todo: 1, moment: `Completed todo: ${todo.text}` });
    }
    if (markingDone) {
      setMode('happy', 650);
      say('reminder', 'Done.');
    }
  } else if (button.dataset.action === 'delete-todo') {
    state.todos = state.todos.filter((item) => item.id !== button.dataset.id);
  }

  saveTodos();
});

reminderList.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action="delete-reminder"]');
  if (!button) return;

  state.customReminders = state.customReminders.filter((reminder) => reminder.id !== button.dataset.id);
  saveCustomReminders();
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.assistantOpen) {
    closeAssistant();
  }
});

window.petApi?.onAction((action) => {
  if (action?.startsWith('skin:')) {
    setSkin(action.slice(5));
    setMode('happy', 650);
    say('skin');
    return;
  }

  if (action?.startsWith('focus:')) {
    handleFocusAction(action);
    return;
  }

  if (action === 'assistant:open') {
    openAssistant('chat');
    return;
  }

  if (action === 'assistant:memo') {
    openAssistant('hub', 'memo');
    return;
  }

  if (action === 'assistant:todos') {
    openAssistant('hub', 'todos');
    return;
  }

  if (action === 'assistant:journey') {
    openAssistant('hub', 'journey');
    return;
  }

  if (action === 'assistant:settings') {
    openAssistant('hub', 'settings');
    return;
  }

  if (action === 'clipboard:on') {
    say('reminder', 'Clipboard memo on.');
    state.settingsLoaded = false;
    return;
  }

  if (action === 'clipboard:off') {
    say('reminder', 'Clipboard memo off.');
    state.settingsLoaded = false;
    return;
  }

  if (action === 'clipboard:saved') {
    state.memoLoaded = false;
    say('reminder', 'Clipboard saved.');
    return;
  }

  if (action === 'clipboard:empty') {
    say('reminder', 'Clipboard is empty.');
    return;
  }

  if (action === 'clipboard:captured') {
    state.memoLoaded = false;
    say('reminder', 'Copied to memo.');
    return;
  }

  const handlers = { feed, nap, play };
  handlers[action]?.();
});

window.petApi?.onCodexEvent(handleCodexEvent);

loadAssistantHistory();
initializeAssistantConfig();
state.customReminders = loadJsonStorage(CUSTOM_REMINDERS_KEY, []);
state.todos = loadTodos();
loadPetState();
registerDailyVisit();
applyElapsedStatDecay();
setSkin(window.localStorage.getItem(SKIN_STORAGE_KEY));
setMeters();
renderTodos();
renderReminders();
renderJourney();
const restoredFocus = restoreFocusTimer();
window.petApi?.ready();
if (restoredFocus === 'active') {
  say('focus', `Welcome back. ${formatDuration(state.focusRemaining)} left.`);
} else if (restoredFocus !== 'finished') {
  say('idle', `Day ${Math.max(1, state.growth.daysTogether)} together.`);
}
checkReminders();
window.setInterval(checkReminders, REMINDER_CHECK_MS);

window.setInterval(() => {
  state.lastDecayAt = Date.now();
  if (state.mode !== 'sleep') {
    adjustStats({ mood: -1, energy: -1 });
  } else {
    adjustStats({ mood: 0, energy: 1 });
  }

  if (state.energy < 18 && !state.focusKind && !state.activeCodexRunId) {
    restoreWorkActivity();
  } else if (state.mood < 30 && Math.random() > 0.65) {
    say('idle', 'Snack?');
  }
}, STAT_DECAY_MS);
