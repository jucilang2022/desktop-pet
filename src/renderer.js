const pet = document.querySelector('#pet');
const bubble = document.querySelector('#bubble');
const moodMeter = document.querySelector('#moodMeter');
const energyMeter = document.querySelector('#energyMeter');
const stats = document.querySelector('.stats');
const focusStatus = document.querySelector('#focusStatus');
const assistantPanel = document.querySelector('#assistantPanel');
const assistantClose = document.querySelector('#assistantClose');
const assistantForm = document.querySelector('#assistantForm');
const assistantInput = document.querySelector('#assistantInput');
const assistantSubmit = document.querySelector('#assistantSubmit');
const assistantLog = document.querySelector('#assistantLog');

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
  reminder: ['Reminder.', 'Time check.', 'Heads up.']
};

const SKINS = new Set(['mint', 'calico', 'night', 'cotton', 'bot']);
const SKIN_STORAGE_KEY = 'desktop-pet-skin';
const REMINDERS_STORAGE_KEY = 'desktop-pet-reminders-enabled';
const ASSISTANT_HISTORY_KEY = 'desktop-pet-assistant-history';
const REMINDER_CHECK_MS = 20 * 1000;
const FOCUS_TICK_MS = 1000;
const DAILY_REMINDERS = [
  { id: 'morning', time: '10:30', text: '\u65e9\u4e0a\u597d\u3002' },
  { id: 'lunch', time: '12:30', text: '\u8be5\u5403\u5348\u996d\u4e86\u3002' },
  { id: 'fruit', time: '14:45', text: '\u8be5\u5403\u6c34\u679c\u4e86\u3002' },
  { id: 'water', time: '16:30', text: '\u8be5\u559d\u6c34\u4e86\u3002' },
  { id: 'offwork', time: '18:30', text: '\u8be5\u4e0b\u73ed\u4e86\u3002' }
];

const state = {
  mood: 72,
  energy: 86,
  mode: 'idle',
  messageTimer: null,
  modeTimer: null,
  remindersEnabled: true,
  firedReminderKeys: new Set(),
  focusTimer: null,
  focusKind: null,
  focusRemaining: 0,
  focusPaused: false,
  assistantOpen: false,
  assistantBusy: false,
  assistantHistory: []
};

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function pick(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function setMeters() {
  moodMeter.style.width = `${state.mood}%`;
  energyMeter.style.width = `${state.energy}%`;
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

function setMode(mode, duration = 1400) {
  window.clearTimeout(state.modeTimer);
  pet.classList.remove('is-happy', 'is-playing', 'is-walking', 'is-sleeping');
  state.mode = mode;

  const className = {
    happy: 'is-happy',
    play: 'is-playing',
    walk: 'is-walking',
    sleep: 'is-sleeping'
  }[mode];

  if (className) {
    pet.classList.add(className);
  }

  if (duration > 0 && mode !== 'sleep') {
    state.modeTimer = window.setTimeout(() => setMode('idle', 0), duration);
  }
}

function adjustStats({ mood = 0, energy = 0 }) {
  state.mood = clamp(state.mood + mood);
  state.energy = clamp(state.energy + energy);
  setMeters();
}

function setSkin(skin) {
  const nextSkin = SKINS.has(skin) ? skin : 'mint';
  document.body.dataset.skin = nextSkin;
  window.localStorage.setItem(SKIN_STORAGE_KEY, nextSkin);
  window.petApi?.setSkin(nextSkin);
}

function setRemindersEnabled(enabled) {
  state.remindersEnabled = Boolean(enabled);
  window.localStorage.setItem(REMINDERS_STORAGE_KEY, state.remindersEnabled ? '1' : '0');
  window.petApi?.setRemindersEnabled(state.remindersEnabled);
  say('reminder', state.remindersEnabled ? '\u63d0\u9192\u5df2\u5f00\u542f\u3002' : '\u63d0\u9192\u5df2\u5173\u95ed\u3002');
}

function saveAssistantHistory() {
  const recentHistory = state.assistantHistory.slice(-24);
  state.assistantHistory = recentHistory;
  window.localStorage.setItem(ASSISTANT_HISTORY_KEY, JSON.stringify(recentHistory));
}

function renderAssistantMessage(message) {
  const item = document.createElement('article');
  item.className = `assistant-message is-${message.role}`;
  item.textContent = message.text;
  assistantLog.appendChild(item);
  assistantLog.scrollTop = assistantLog.scrollHeight;
}

function addAssistantMessage(role, text) {
  const message = { role, text, ts: Date.now() };
  state.assistantHistory.push(message);
  renderAssistantMessage(message);
  saveAssistantHistory();
  return message;
}

function removeAssistantMessage(message) {
  const index = state.assistantHistory.indexOf(message);
  if (index >= 0) {
    state.assistantHistory.splice(index, 1);
    saveAssistantHistory();
  }

  const lastItem = assistantLog.lastElementChild;
  if (lastItem?.textContent === message.text) {
    lastItem.remove();
    return;
  }

  assistantLog.replaceChildren();
  state.assistantHistory.forEach(renderAssistantMessage);
}

function loadAssistantHistory() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(ASSISTANT_HISTORY_KEY) || '[]');
    state.assistantHistory = Array.isArray(parsed) ? parsed.slice(-24) : [];
  } catch {
    state.assistantHistory = [];
  }

  state.assistantHistory.forEach((message) => {
    if (
      message.role === 'assistant' &&
      (message.text?.startsWith('I can help with focus') ||
        message.text?.startsWith('Hi. I can chat') ||
        message.text?.startsWith('Local assistant mode is on'))
    ) {
      message.localOnly = true;
    }
  });
  saveAssistantHistory();

  assistantLog.replaceChildren();
  if (state.assistantHistory.length === 0) {
    const welcomeMessage = addAssistantMessage('assistant', 'Hi. I can chat, help with focus and reminders, and save quick notes with "note: ...".');
    welcomeMessage.localOnly = true;
    saveAssistantHistory();
    return;
  }

  state.assistantHistory.forEach(renderAssistantMessage);
}

function getFocusSummary() {
  if (!state.focusKind) return 'No focus timer is running.';
  const label = state.focusKind === 'focus' ? 'Focus' : 'Break';
  const prefix = state.focusPaused ? 'Paused' : label;
  return `${prefix} ${formatDuration(state.focusRemaining)}.`;
}

function getReminderSummary() {
  const status = state.remindersEnabled ? 'on' : 'off';
  return `Reminders are ${status}: 10:30 morning, 12:30 lunch, 14:45 fruit, 16:30 water, 18:30 off work, and hourly movement from 10:00 to 20:00.`;
}

async function saveAssistantNote(rawText) {
  const text = rawText.replace(/^(note:|note：|记一下[:：]?|备忘[:：]?)/i, '').trim();
  if (!text) return 'What should I save? Try "note: call back after lunch".';

  const saved = await window.petApi?.appendMemo({ text, source: 'assistant note' });
  return saved ? 'Saved to the memo file.' : 'I could not save that note.';
}

function getRemoteChatMessages() {
  return state.assistantHistory
    .filter((message) => ['user', 'assistant'].includes(message.role))
    .filter((message) => !message.localOnly)
    .map((message) => ({ role: message.role, content: message.text }));
}

function setAssistantBusy(busy) {
  state.assistantBusy = Boolean(busy);
  assistantInput.disabled = state.assistantBusy;
  if (assistantSubmit) {
    assistantSubmit.disabled = state.assistantBusy;
  }
}

function getLocalAssistantIntent(text) {
  const normalized = text.trim().toLowerCase();

  if (/^(note:|note：|记一下|备忘)/i.test(text)) return 'note';
  if (normalized.includes('weather') || text.includes('天气') || text.includes('气温') || text.includes('下雨')) return 'weather';
  if (
    normalized.includes('time') ||
    normalized.includes('date') ||
    text.includes('几点') ||
    text.includes('时间') ||
    text.includes('日期') ||
    text.includes('今天几号')
  ) {
    return 'time';
  }
  if (normalized.includes('focus') || text.includes('番茄') || text.includes('专注')) return 'focus';
  if (normalized.includes('remind') || text.includes('提醒')) return 'reminder';
  if (normalized.includes('memo') || normalized.includes('clipboard') || text.includes('备忘') || text.includes('剪贴板')) return 'memo';
  if (normalized.includes('help') || text.includes('帮助')) return 'help';

  return null;
}

function extractWeatherLocation(text) {
  const trimmed = text.trim();
  const englishMatch = trimmed.match(/\b(?:weather|temperature)\s+(?:in|at|for)\s+([a-zA-Z\s.-]{2,40})/i);
  if (englishMatch) return englishMatch[1].replace(/[?.!,，。！？]+$/g, '').trim();

  const chineseBeforeWeather = trimmed.match(/([\u4e00-\u9fa5A-Za-z\s.-]{2,30})(?:的)?(?:天气|气温)/);
  if (chineseBeforeWeather) {
    return chineseBeforeWeather[1].replace(/^(今天|现在|当前|请问|帮我查一下|查一下)/, '').trim();
  }

  const chineseAfterWeather = trimmed.match(/(?:天气|气温).*?(?:在|查|看)\s*([\u4e00-\u9fa5A-Za-z\s.-]{2,30})/);
  if (chineseAfterWeather) return chineseAfterWeather[1].replace(/[?.!,，。！？]+$/g, '').trim();

  return '';
}

function formatWeatherReply(result) {
  if (!result?.ok) {
    return result?.error || 'Weather is unavailable right now.';
  }

  return `${result.location} 当前天气：${result.description}，气温 ${result.temperature}，体感 ${result.apparentTemperature}，湿度 ${result.humidity}，风速 ${result.windSpeed}。`;
}

async function generateAssistantReply(input) {
  const text = input.trim();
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
    return { text: result?.text || 'Time is unavailable right now.', localOnly: true };
  }

  if (intent === 'focus') {
    return { text: `${getFocusSummary()} Use the Focus menu to start 25 min, 50 min, or a 5 min break.`, localOnly: true };
  }

  if (intent === 'reminder') {
    return { text: getReminderSummary(), localOnly: true };
  }

  if (intent === 'memo') {
    const memoPath = await window.petApi?.getMemoPath();
    return {
      text: `Memo file: ${memoPath}. Use Assistant > Save current clipboard, or turn on Auto-save clipboard.`,
      localOnly: true
    };
  }

  if (intent === 'help') {
    return {
      text: 'You can chat normally. Local tools also work: time, weather, focus status, reminders, memo path, or "note: your text".',
      localOnly: true
    };
  }

  const result = await window.petApi?.chat({ messages: getRemoteChatMessages() });
  if (result?.ok) {
    return { text: result.text, localOnly: false };
  }

  return {
    text: result?.error || 'Chat is unavailable. Check OPENAI_API_KEY and network access, then restart the app.',
    localOnly: true
  };
}

async function submitAssistantMessage(event) {
  event.preventDefault();
  if (state.assistantBusy) return;

  const text = assistantInput.value.trim();
  if (!text) return;

  assistantInput.value = '';
  const localIntent = getLocalAssistantIntent(text);
  const userMessage = addAssistantMessage('user', text);
  if (localIntent) {
    userMessage.localOnly = true;
    saveAssistantHistory();
  }

  setAssistantBusy(true);
  const pendingMessage = addAssistantMessage('assistant', 'Thinking...');
  pendingMessage.localOnly = true;
  saveAssistantHistory();

  try {
    const reply = await generateAssistantReply(text);
    removeAssistantMessage(pendingMessage);
    const assistantMessage = addAssistantMessage('assistant', reply.text);
    if (reply.localOnly) {
      assistantMessage.localOnly = true;
      saveAssistantHistory();
    }
  } catch (error) {
    removeAssistantMessage(pendingMessage);
    const errorMessage = addAssistantMessage('assistant', `Chat failed. ${error.message}`);
    errorMessage.localOnly = true;
    saveAssistantHistory();
  } finally {
    setAssistantBusy(false);
    assistantInput.focus();
  }
}

function openAssistant() {
  if (state.assistantOpen) {
    assistantInput.focus();
    return;
  }

  state.assistantOpen = true;
  document.body.classList.add('assistant-open');
  assistantPanel.setAttribute('aria-hidden', 'false');
  window.petApi?.setAssistantExpanded(true);
  window.setTimeout(() => assistantInput.focus(), 120);
}

function closeAssistant() {
  state.assistantOpen = false;
  document.body.classList.remove('assistant-open');
  assistantPanel.setAttribute('aria-hidden', 'true');
  window.petApi?.setAssistantExpanded(false);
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
    text: '\u8be5\u6d3b\u52a8\u4e0b\u8eab\u4f53\u4e86\u3002'
  };
}

function showReminder(text) {
  adjustStats({ mood: 4, energy: 2 });
  setMode('happy', 900);
  say('reminder', text);
}

function checkReminders() {
  if (!state.remindersEnabled) return;

  const now = new Date();
  const hourlyReminder = getHourlyMoveReminder(now);
  const reminders = hourlyReminder ? [...DAILY_REMINDERS, hourlyReminder] : DAILY_REMINDERS;

  reminders.forEach((reminder) => {
    if (shouldFireReminder(reminder, now)) {
      showReminder(reminder.text);
    }
  });
}

function formatDuration(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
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
  updateFocusStatus();
}

function clearFocusTimer() {
  window.clearInterval(state.focusTimer);
  state.focusTimer = null;
}

function finishFocusTimer() {
  const finishedKind = state.focusKind;
  clearFocusTimer();
  state.focusKind = null;
  state.focusRemaining = 0;
  state.focusPaused = false;
  syncFocusState();

  if (finishedKind === 'focus') {
    adjustStats({ mood: 10, energy: -4 });
    setMode('happy', 1100);
    say('break', '\u4e13\u6ce8\u7ed3\u675f\uff0c\u8be5\u4f11\u606f\u4e86\u3002');
  } else {
    adjustStats({ mood: 6, energy: 8 });
    setMode('happy', 900);
    say('focus', '\u4f11\u606f\u7ed3\u675f\uff0c\u7ee7\u7eed\u52a0\u6cb9\u3002');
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

  state.focusRemaining -= 1;
  if (state.focusRemaining <= 0) {
    finishFocusTimer();
    return;
  }

  updateFocusStatus();
}

function startFocusTimer(kind, minutes) {
  clearFocusTimer();
  state.focusKind = kind;
  state.focusRemaining = minutes * 60;
  state.focusPaused = false;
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

  state.focusPaused = !state.focusPaused;
  syncFocusState();
  say('focus', state.focusPaused ? `Paused ${formatDuration(state.focusRemaining)}` : `Resume ${formatDuration(state.focusRemaining)}`);
}

function resetFocusTimer() {
  clearFocusTimer();
  state.focusKind = null;
  state.focusRemaining = 0;
  state.focusPaused = false;
  syncFocusState();
  say('focus', 'Focus reset.');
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
  if (target?.closest?.('input, textarea, [contenteditable="true"]')) {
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

pet.addEventListener('click', petPat);
window.addEventListener('keydown', handleKeyboard);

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

  if (action === 'reminders:on') {
    setRemindersEnabled(true);
    return;
  }

  if (action === 'reminders:off') {
    setRemindersEnabled(false);
    return;
  }

  if (action === 'reminder:test') {
    showReminder('\u8fd9\u662f\u4e00\u6761\u6d4b\u8bd5\u63d0\u9192\u3002');
    return;
  }

  if (action === 'assistant:open') {
    openAssistant();
    return;
  }

  if (action === 'clipboard:on') {
    say('reminder', 'Clipboard memo on.');
    return;
  }

  if (action === 'clipboard:off') {
    say('reminder', 'Clipboard memo off.');
    return;
  }

  if (action === 'clipboard:saved') {
    say('reminder', 'Clipboard saved.');
    return;
  }

  if (action === 'clipboard:empty') {
    say('reminder', 'Clipboard is empty.');
    return;
  }

  if (action === 'clipboard:captured') {
    say('reminder', 'Copied to memo.');
    return;
  }

  const handlers = { feed, nap, play };
  handlers[action]?.();
});

assistantForm.addEventListener('submit', submitAssistantMessage);
assistantClose.addEventListener('click', closeAssistant);
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.assistantOpen) {
    closeAssistant();
  }
});

loadAssistantHistory();
setSkin(window.localStorage.getItem(SKIN_STORAGE_KEY));
state.remindersEnabled = window.localStorage.getItem(REMINDERS_STORAGE_KEY) !== '0';
window.petApi?.setRemindersEnabled(state.remindersEnabled);
setMeters();
window.petApi?.ready();
say('idle', 'Hello.');
checkReminders();
window.setInterval(checkReminders, REMINDER_CHECK_MS);

window.setInterval(() => {
  if (state.mode === 'sleep') return;
  adjustStats({ mood: -1, energy: -1 });

  if (state.energy < 24 && Math.random() > 0.55) {
    nap();
  } else if (state.mood < 30 && Math.random() > 0.65) {
    say('idle', 'Snack?');
  }
}, 9000);
