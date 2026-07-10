const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { app, BrowserWindow, Menu, clipboard, dialog, ipcMain, screen } = require('electron');
const { buildCodexArgs, describeCodexItem, getCodexItemText, isMissingCodexSessionError } = require('./codex-runtime');

let petWindow;
let currentSkin = 'mint';
let focusState = 'idle';
let clipboardCaptureEnabled = false;
let clipboardTimer = null;
let lastClipboardText = '';
let activeCodexRun = null;

const WINDOW_SIZE = 156;
const ASSISTANT_SIZE = { width: 560, height: 520 };
const PET_SIZE = 96;
const CLOSED_PET_ANCHOR = { x: Math.floor(WINDOW_SIZE / 2), y: 90 };
const EXPANDED_PET_ANCHOR = {
  x: ASSISTANT_SIZE.width - 16 - Math.floor(PET_SIZE / 2),
  y: ASSISTANT_SIZE.height - 16 - Math.floor(PET_SIZE / 2)
};
const STEP = 18;
const LOG_DIR = path.join(__dirname, '..', 'logs');
const LOG_FILE = path.join(LOG_DIR, 'app.log');
const MEMO_DIR = path.join(__dirname, '..', 'notes');
const MEMO_FILE = path.join(MEMO_DIR, 'clipboard-memo.txt');
const SETTINGS_FILE = path.join(__dirname, '..', 'settings.json');
const LOCAL_SETTINGS_FILE = path.join(__dirname, '..', 'settings.local.json');
const DEFAULT_CHAT_BASE_URL = 'https://api.openai.com/v1';
const DEFAULT_CHAT_MODEL = 'gpt-4.1-mini';
const DEFAULT_ASSISTANT_MODE = 'deepseek';
const DEFAULT_CODEX_SANDBOX = 'read-only';
const DEFAULT_CODEX_WORKING_DIRECTORY = path.join(__dirname, '..');
const DEFAULT_LOCATION = 'Shanghai';
const CHAT_TIMEOUT_MS = 30 * 1000;
const CHAT_HISTORY_LIMIT = 16;
const CODEX_TIMEOUT_MS = 10 * 60 * 1000;
const CODEX_STDERR_LIMIT = 4000;
const TOOL_TIMEOUT_MS = 12 * 1000;
const ASSISTANT_MODES = new Set(['deepseek', 'codex']);
const CODEX_SANDBOXES = new Set(['read-only', 'workspace-write']);
const gotSingleInstanceLock = app.requestSingleInstanceLock();
const SKINS = [
  ['mint', 'Mint'],
  ['calico', 'Calico'],
  ['night', 'Night'],
  ['cotton', 'Cotton'],
  ['bot', 'Bot']
];
const FOCUS_ITEMS = [
  ['focus:start:25', 'Start 25 min'],
  ['focus:start:50', 'Start 50 min'],
  ['focus:break:5', 'Take 5 min break'],
  ['focus:pause', 'Pause / Resume'],
  ['focus:reset', 'Reset']
];

function log(message) {
  const line = `[${new Date().toISOString()}] ${message}\n`;
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    fs.appendFileSync(LOG_FILE, line, 'utf8');
  } catch {
    // Logging should never stop the pet from launching.
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getCurrentDisplayBounds() {
  if (!petWindow) {
    return screen.getPrimaryDisplay().workArea;
  }
  const bounds = petWindow.getBounds();
  const center = {
    x: bounds.x + Math.floor(bounds.width / 2),
    y: bounds.y + Math.floor(bounds.height / 2)
  };
  return screen.getDisplayNearestPoint(center).workArea;
}

function movePetBy(dx, dy) {
  if (!petWindow) return;

  const bounds = petWindow.getBounds();
  const area = getCurrentDisplayBounds();
  const x = clamp(bounds.x + dx, area.x, area.x + area.width - bounds.width);
  const y = clamp(bounds.y + dy, area.y, area.y + area.height - bounds.height);

  petWindow.setBounds({ x, y, width: bounds.width, height: bounds.height });
}

function appendMemo(text, source = 'clipboard') {
  const cleanText = String(text || '').trim();
  if (!cleanText) return false;

  const stamp = new Date().toLocaleString('zh-CN', { hour12: false });
  const entry = `\n[${stamp}] ${source}\n${cleanText}\n`;

  try {
    fs.mkdirSync(MEMO_DIR, { recursive: true });
    fs.appendFileSync(MEMO_FILE, entry, 'utf8');
    log(`memo appended from ${source}`);
    return true;
  } catch (error) {
    log(`memo append failed: ${error.message}`);
    return false;
  }
}

function readMemo() {
  try {
    fs.mkdirSync(MEMO_DIR, { recursive: true });
    if (!fs.existsSync(MEMO_FILE)) {
      fs.writeFileSync(MEMO_FILE, '', 'utf8');
    }

    return { ok: true, text: fs.readFileSync(MEMO_FILE, 'utf8'), path: MEMO_FILE };
  } catch (error) {
    log(`memo read failed: ${error.message}`);
    return { ok: false, error: error.message, text: '', path: MEMO_FILE };
  }
}

function writeMemo(text) {
  try {
    fs.mkdirSync(MEMO_DIR, { recursive: true });
    fs.writeFileSync(MEMO_FILE, String(text || ''), 'utf8');
    log('memo saved from app page');
    return { ok: true, path: MEMO_FILE };
  } catch (error) {
    log(`memo save failed: ${error.message}`);
    return { ok: false, error: error.message, path: MEMO_FILE };
  }
}

function readJsonFile(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return {};
  }
}

function readSettings() {
  return readJsonFile(SETTINGS_FILE);
}

function readLocalSettings() {
  return readJsonFile(LOCAL_SETTINGS_FILE);
}

function ensureLocalSettingsFile() {
  if (fs.existsSync(LOCAL_SETTINGS_FILE)) return;

  const template = {
    assistantMode: DEFAULT_ASSISTANT_MODE,
    chat: {
      apiKey: '',
      model: DEFAULT_CHAT_MODEL,
      baseUrl: DEFAULT_CHAT_BASE_URL
    },
    codex: {
      workingDirectory: DEFAULT_CODEX_WORKING_DIRECTORY,
      sandbox: DEFAULT_CODEX_SANDBOX,
      sessionId: ''
    },
    location: DEFAULT_LOCATION
  };

  fs.writeFileSync(LOCAL_SETTINGS_FILE, JSON.stringify(template, null, 2), 'utf8');
}

function writeSettings(nextSettings) {
  try {
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(nextSettings, null, 2), 'utf8');
  } catch (error) {
    log(`settings write failed: ${error.message}`);
  }
}

function updateSetting(key, value) {
  const settings = readSettings();
  settings[key] = value;
  writeSettings(settings);
}

function getChatConfig() {
  const settings = readSettings();
  const localSettings = readLocalSettings();
  const chatSettings = settings.chat && typeof settings.chat === 'object' ? settings.chat : {};
  const localChatSettings = localSettings.chat && typeof localSettings.chat === 'object' ? localSettings.chat : {};
  const baseUrl = String(process.env.OPENAI_BASE_URL || localChatSettings.baseUrl || chatSettings.baseUrl || DEFAULT_CHAT_BASE_URL).replace(
    /\/+$/,
    ''
  );
  const model = String(process.env.OPENAI_MODEL || localChatSettings.model || chatSettings.model || DEFAULT_CHAT_MODEL);
  const apiKey = String(process.env.OPENAI_API_KEY || localChatSettings.apiKey || '');
  const systemPrompt = String(
    localChatSettings.systemPrompt ||
      chatSettings.systemPrompt ||
      'You are the chat assistant inside a small desktop pet app. Reply in the user language. Be helpful, concise, and natural. Keep answers short unless the user asks for detail.'
  );

  return { apiKey, baseUrl, model, systemPrompt };
}

function normalizeAssistantMode(value) {
  return ASSISTANT_MODES.has(value) ? value : DEFAULT_ASSISTANT_MODE;
}

function normalizeCodexSandbox(value) {
  return CODEX_SANDBOXES.has(value) ? value : DEFAULT_CODEX_SANDBOX;
}

function getCodexConfig() {
  const localSettings = readLocalSettings();
  const codexSettings = localSettings.codex && typeof localSettings.codex === 'object' ? localSettings.codex : {};

  return {
    workingDirectory: path.resolve(String(codexSettings.workingDirectory || DEFAULT_CODEX_WORKING_DIRECTORY)),
    sandbox: normalizeCodexSandbox(codexSettings.sandbox),
    sessionId: String(codexSettings.sessionId || '').trim()
  };
}

function getAppConfig() {
  ensureLocalSettingsFile();
  const settings = readSettings();
  const localSettings = readLocalSettings();
  const localChatSettings = localSettings.chat && typeof localSettings.chat === 'object' ? localSettings.chat : {};
  const codexConfig = getCodexConfig();

  return {
    ok: true,
    assistantMode: normalizeAssistantMode(localSettings.assistantMode),
    chat: {
      baseUrl: String(localChatSettings.baseUrl || DEFAULT_CHAT_BASE_URL),
      model: String(localChatSettings.model || DEFAULT_CHAT_MODEL),
      systemPrompt: String(
        localChatSettings.systemPrompt ||
          'You are the chat assistant inside a small desktop pet app. Reply in the user language. Be helpful, concise, and natural. Keep answers short unless the user asks for detail.'
      ),
      apiKeyConfigured: Boolean(localChatSettings.apiKey)
    },
    codex: {
      workingDirectory: codexConfig.workingDirectory,
      sandbox: codexConfig.sandbox,
      hasSession: Boolean(codexConfig.sessionId),
      running: Boolean(activeCodexRun)
    },
    location: String(localSettings.location || DEFAULT_LOCATION),
    clipboardCaptureEnabled: settings.clipboardCaptureEnabled === true
  };
}

function saveAppConfig(payload) {
  ensureLocalSettingsFile();

  try {
    const localSettings = readLocalSettings();
    const currentChat = localSettings.chat && typeof localSettings.chat === 'object' ? localSettings.chat : {};
    const currentCodex = localSettings.codex && typeof localSettings.codex === 'object' ? localSettings.codex : {};
    const chatPayload = payload?.chat && typeof payload.chat === 'object' ? payload.chat : {};
    const codexPayload = payload?.codex && typeof payload.codex === 'object' ? payload.codex : {};
    const nextChat = { ...currentChat };
    const baseUrl = String(chatPayload.baseUrl || '').trim();
    const model = String(chatPayload.model || '').trim();
    const systemPrompt = String(chatPayload.systemPrompt || '').trim();
    const apiKey = String(chatPayload.apiKey || '').trim();

    nextChat.baseUrl = baseUrl || DEFAULT_CHAT_BASE_URL;
    nextChat.model = model || DEFAULT_CHAT_MODEL;
    nextChat.systemPrompt =
      systemPrompt ||
      'You are the chat assistant inside a small desktop pet app. Reply in the user language. Be helpful, concise, and natural. Keep answers short unless the user asks for detail.';

    if (chatPayload.clearApiKey === true) {
      nextChat.apiKey = '';
    } else if (apiKey) {
      nextChat.apiKey = apiKey;
    }

    const previousWorkingDirectory = path.resolve(String(currentCodex.workingDirectory || DEFAULT_CODEX_WORKING_DIRECTORY));
    const previousSandbox = normalizeCodexSandbox(currentCodex.sandbox);
    const nextWorkingDirectory = path.resolve(String(codexPayload.workingDirectory || previousWorkingDirectory));
    const nextSandbox = normalizeCodexSandbox(codexPayload.sandbox || previousSandbox);
    const codexContextChanged = nextWorkingDirectory !== previousWorkingDirectory || nextSandbox !== previousSandbox;
    const directoryError = validateWorkingDirectory(nextWorkingDirectory);
    if (directoryError) {
      return { ok: false, error: directoryError };
    }
    if (activeCodexRun && codexContextChanged) {
      return { ok: false, error: 'Stop the active Codex task before changing its project or access mode.' };
    }
    const nextCodex = {
      ...currentCodex,
      workingDirectory: nextWorkingDirectory,
      sandbox: nextSandbox,
      sessionId: codexContextChanged ? '' : String(currentCodex.sessionId || '')
    };

    const nextLocalSettings = {
      ...localSettings,
      assistantMode: normalizeAssistantMode(payload?.assistantMode || localSettings.assistantMode),
      chat: nextChat,
      codex: nextCodex,
      location: String(payload?.location || '').trim() || DEFAULT_LOCATION
    };

    fs.writeFileSync(LOCAL_SETTINGS_FILE, JSON.stringify(nextLocalSettings, null, 2), 'utf8');

    if (typeof payload?.clipboardCaptureEnabled === 'boolean') {
      setClipboardCapture(payload.clipboardCaptureEnabled);
    }

    log('app config saved');
    return getAppConfig();
  } catch (error) {
    log(`app config save failed: ${error.message}`);
    return { ok: false, error: error.message };
  }
}

function isLocalChatEndpoint(baseUrl) {
  return /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:\/|$)/i.test(baseUrl);
}

function getChatEndpoint(baseUrl) {
  return `${baseUrl}/chat/completions`;
}

function getDefaultLocation() {
  const settings = readSettings();
  const localSettings = readLocalSettings();
  return String(process.env.PET_LOCATION || localSettings.location || settings.location || DEFAULT_LOCATION).trim() || DEFAULT_LOCATION;
}

function normalizeChatMessages(messages) {
  if (!Array.isArray(messages)) return [];

  return messages
    .filter((message) => ['user', 'assistant'].includes(message?.role))
    .map((message) => ({
      role: message.role,
      content: String(message.content || message.text || '').trim()
    }))
    .filter((message) => message.content)
    .slice(-CHAT_HISTORY_LIMIT);
}

function getErrorDetail(payload) {
  if (!payload || typeof payload !== 'object') return '';
  if (typeof payload.error === 'string') return payload.error;
  if (typeof payload.error?.message === 'string') return payload.error.message;
  if (typeof payload.message === 'string') return payload.message;
  return '';
}

function getWeatherDescription(code) {
  const descriptions = {
    0: 'Clear',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    56: 'Light freezing drizzle',
    57: 'Dense freezing drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    66: 'Light freezing rain',
    67: 'Heavy freezing rain',
    71: 'Slight snow',
    73: 'Moderate snow',
    75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Slight rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers',
    85: 'Slight snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with slight hail',
    99: 'Thunderstorm with heavy hail'
  };

  return descriptions[code] || 'Unknown';
}

async function fetchJson(url, timeoutMs = TOOL_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, { signal: controller.signal });
    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }

    if (!response.ok) {
      const detail = getErrorDetail(data) || text.slice(0, 180) || response.statusText;
      throw new Error(`HTTP ${response.status}: ${detail}`);
    }

    return data;
  } finally {
    clearTimeout(timeout);
  }
}

function formatLocalTime() {
  const now = new Date();
  return new Intl.DateTimeFormat('zh-CN', {
    dateStyle: 'full',
    timeStyle: 'medium'
  }).format(now);
}

async function requestWeather(location) {
  const query = String(location || getDefaultLocation()).trim() || DEFAULT_LOCATION;
  const searchUrl = new URL('https://geocoding-api.open-meteo.com/v1/search');
  searchUrl.searchParams.set('name', query);
  searchUrl.searchParams.set('count', '1');
  searchUrl.searchParams.set('language', 'zh');
  searchUrl.searchParams.set('format', 'json');

  const geoData = await fetchJson(searchUrl.toString());
  const place = geoData?.results?.[0];
  if (!place) {
    return { ok: false, error: `I could not find weather location: ${query}.` };
  }

  const weatherUrl = new URL('https://api.open-meteo.com/v1/forecast');
  weatherUrl.searchParams.set('latitude', String(place.latitude));
  weatherUrl.searchParams.set('longitude', String(place.longitude));
  weatherUrl.searchParams.set('current', 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m');
  weatherUrl.searchParams.set('timezone', 'auto');

  const weatherData = await fetchJson(weatherUrl.toString());
  const current = weatherData?.current;
  const units = weatherData?.current_units || {};
  if (!current) {
    return { ok: false, error: `Weather data is unavailable for ${query}.` };
  }

  const nameParts = [place.name, place.admin1, place.country].filter(Boolean);
  return {
    ok: true,
    location: nameParts.join(', '),
    time: current.time,
    temperature: `${current.temperature_2m}${units.temperature_2m || '°C'}`,
    apparentTemperature: `${current.apparent_temperature}${units.apparent_temperature || '°C'}`,
    humidity: `${current.relative_humidity_2m}${units.relative_humidity_2m || '%'}`,
    windSpeed: `${current.wind_speed_10m}${units.wind_speed_10m || 'km/h'}`,
    description: getWeatherDescription(current.weather_code)
  };
}

async function requestAssistantChat(payload) {
  const config = getChatConfig();
  const messages = normalizeChatMessages(payload?.messages);

  if (messages.length === 0) {
    return { ok: false, error: 'Please type a message first.' };
  }

  if (!config.apiKey && !isLocalChatEndpoint(config.baseUrl)) {
    return {
      ok: false,
      code: 'missing_api_key',
      error: 'Chat is not configured yet. Set OPENAI_API_KEY, then restart the desktop pet.'
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS);

  try {
    const headers = { 'Content-Type': 'application/json' };
    if (config.apiKey) {
      headers.Authorization = `Bearer ${config.apiKey}`;
    }

    const response = await fetch(getChatEndpoint(config.baseUrl), {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model: config.model,
        messages: [{ role: 'system', content: config.systemPrompt }, ...messages],
        temperature: 0.7
      })
    });

    const rawText = await response.text();
    let data = null;
    try {
      data = rawText ? JSON.parse(rawText) : null;
    } catch {
      data = null;
    }

    if (!response.ok) {
      const detail = getErrorDetail(data) || rawText.slice(0, 240) || response.statusText;
      log(`assistant chat failed: HTTP ${response.status} ${detail}`);
      return {
        ok: false,
        error: `Chat request failed (${response.status}). ${detail}`
      };
    }

    const reply = data?.choices?.[0]?.message?.content;
    if (!reply || typeof reply !== 'string') {
      log('assistant chat failed: empty model response');
      return { ok: false, error: 'The chat service returned an empty response.' };
    }

    return { ok: true, text: reply.trim(), model: config.model };
  } catch (error) {
    const message = error?.name === 'AbortError' ? 'Chat request timed out.' : `Chat request failed. ${error.message}`;
    log(`assistant chat error: ${message}`);
    return { ok: false, error: message };
  } finally {
    clearTimeout(timeout);
  }
}

function getCodexExecutableCandidates() {
  const candidates = [];
  if (process.env.CODEX_PATH) {
    candidates.push(process.env.CODEX_PATH);
  }

  if (process.platform !== 'win32') {
    candidates.push('codex');
    return candidates;
  }

  const platformPackage = process.arch === 'arm64' ? 'codex-win32-arm64' : 'codex-win32-x64';
  const target = process.arch === 'arm64' ? 'aarch64-pc-windows-msvc' : 'x86_64-pc-windows-msvc';
  const pathDirectories = String(process.env.PATH || '')
    .split(path.delimiter)
    .map((directory) => directory.trim().replace(/^"|"$/g, ''))
    .filter(Boolean);

  pathDirectories.forEach((directory) => {
    candidates.push(path.join(directory, 'codex.exe'));
    candidates.push(
      path.join(
        directory,
        'node_modules',
        '@openai',
        'codex',
        'node_modules',
        '@openai',
        platformPackage,
        'vendor',
        target,
        'bin',
        'codex.exe'
      )
    );
  });
  candidates.push('codex.exe');
  return candidates;
}

function resolveCodexExecutable() {
  const candidates = getCodexExecutableCandidates();
  return candidates.find((candidate) => candidate === 'codex' || candidate === 'codex.exe' || fs.existsSync(candidate));
}

function validateWorkingDirectory(workingDirectory) {
  try {
    if (!fs.statSync(workingDirectory).isDirectory()) {
      return 'The Codex working directory is not a folder.';
    }
    return '';
  } catch {
    return 'The Codex working directory does not exist.';
  }
}

function persistCodexSession(sessionId) {
  const localSettings = readLocalSettings();
  const currentCodex = localSettings.codex && typeof localSettings.codex === 'object' ? localSettings.codex : {};
  const nextLocalSettings = {
    ...localSettings,
    codex: {
      ...currentCodex,
      sessionId: String(sessionId || '')
    }
  };
  fs.writeFileSync(LOCAL_SETTINGS_FILE, JSON.stringify(nextLocalSettings, null, 2), 'utf8');
}

function sendCodexEvent(sender, payload) {
  if (!sender || sender.isDestroyed()) return;
  sender.send('assistant-codex-event', payload);
}

function handleCodexJsonEvent(run, event) {
  if (!event || typeof event !== 'object') return;

  if (event.type === 'thread.started' && event.thread_id) {
    run.sessionId = String(event.thread_id);
    persistCodexSession(run.sessionId);
    sendCodexEvent(run.sender, { runId: run.id, type: 'session', sessionId: run.sessionId });
    return;
  }

  const item = event.item;
  const itemText = getCodexItemText(item);
  if ((event.type === 'item.updated' || event.type === 'item.completed') && item?.type === 'agent_message' && itemText) {
    run.finalText = itemText;
    sendCodexEvent(run.sender, { runId: run.id, type: 'message', text: itemText });
    return;
  }

  if (event.type === 'item.updated' && item?.type === 'agent_message' && typeof event.delta === 'string') {
    run.finalText += event.delta;
    sendCodexEvent(run.sender, { runId: run.id, type: 'message', text: run.finalText });
    return;
  }

  if (event.type === 'item.started' || event.type === 'item.completed') {
    const activity = describeCodexItem(item, event.type === 'item.completed');
    if (activity) {
      sendCodexEvent(run.sender, { runId: run.id, type: 'activity', ...activity });
    }
    return;
  }

  if (event.type === 'turn.started') {
    sendCodexEvent(run.sender, { runId: run.id, type: 'activity', phase: 'thinking', text: 'Codex is working...' });
    return;
  }

  if (event.type === 'turn.completed') {
    sendCodexEvent(run.sender, { runId: run.id, type: 'activity', phase: 'finishing', text: 'Finishing response...' });
    return;
  }

  if (event.type === 'error') {
    const message = String(event.message || event.error?.message || 'Codex reported an error.');
    run.eventError = message;
    sendCodexEvent(run.sender, { runId: run.id, type: 'error', text: message });
  }
}

function requestCodexChat(event, payload) {
  const prompt = String(payload?.prompt || '').trim();
  if (!prompt) {
    return Promise.resolve({ ok: false, error: 'Please type a message first.' });
  }
  if (activeCodexRun) {
    return Promise.resolve({ ok: false, error: 'Codex is already running.' });
  }

  const config = getCodexConfig();
  const directoryError = validateWorkingDirectory(config.workingDirectory);
  if (directoryError) {
    return Promise.resolve({ ok: false, error: directoryError });
  }

  const executable = resolveCodexExecutable();
  if (!executable) {
    return Promise.resolve({ ok: false, error: 'Codex CLI was not found. Install Codex or set CODEX_PATH, then restart the pet.' });
  }

  const runId = String(payload?.runId || `codex-${Date.now()}`);
  const args = buildCodexArgs(config);

  return new Promise((resolve) => {
    let settled = false;
    let stdoutBuffer = '';
    const child = spawn(executable, args, {
      cwd: config.workingDirectory,
      env: process.env,
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe']
    });
    const run = {
      id: runId,
      child,
      sender: event.sender,
      senderId: event.sender.id,
      finalText: '',
      eventError: '',
      stderr: '',
      stopped: false,
      sessionId: config.sessionId
    };
    activeCodexRun = run;

    const releaseRun = () => {
      clearTimeout(run.timeout);
      clearTimeout(run.forceKillTimer);
      event.sender.removeListener('destroyed', run.handleSenderDestroyed);
      if (activeCodexRun === run) activeCodexRun = null;
    };

    const finish = (result) => {
      if (settled) return;
      settled = true;
      releaseRun();
      resolve(result);
    };

    const stopRun = (message) => {
      if (run.child.exitCode !== null) return;
      run.stopped = true;
      if (message) run.eventError = message;
      run.child.kill();
      run.forceKillTimer = setTimeout(() => {
        if (run.child.exitCode === null) run.child.kill('SIGKILL');
      }, 1500);
    };

    run.handleSenderDestroyed = () => stopRun('Codex stopped because the chat window closed.');
    event.sender.once('destroyed', run.handleSenderDestroyed);

    run.timeout = setTimeout(() => {
      stopRun('Codex timed out after 10 minutes.');
    }, CODEX_TIMEOUT_MS);

    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdoutBuffer += chunk;
      const lines = stdoutBuffer.split(/\r?\n/);
      stdoutBuffer = lines.pop() || '';
      lines.forEach((line) => {
        if (!line.trim()) return;
        try {
          handleCodexJsonEvent(run, JSON.parse(line));
        } catch {
          log(`codex emitted invalid JSON: ${line.slice(0, 240)}`);
        }
      });
    });

    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk) => {
      run.stderr = `${run.stderr}${chunk}`.slice(-CODEX_STDERR_LIMIT);
    });

    child.on('error', (error) => {
      log(`codex process error: ${error.message}`);
      finish({ ok: false, error: `Could not start Codex. ${error.message}` });
    });

    child.on('close', (code) => {
      if (stdoutBuffer.trim()) {
        try {
          handleCodexJsonEvent(run, JSON.parse(stdoutBuffer));
        } catch {
          log(`codex emitted invalid trailing JSON: ${stdoutBuffer.slice(0, 240)}`);
        }
      }

      if (run.stopped) {
        const error = run.eventError || 'Codex was stopped.';
        sendCodexEvent(run.sender, { runId: run.id, type: 'stopped', text: error });
        finish({ ok: false, stopped: true, error });
        return;
      }

      if (code !== 0) {
        const detail = run.eventError || run.stderr.trim() || `Codex exited with code ${code}.`;
        if (
          config.sessionId &&
          payload?.sessionRecoveryAttempted !== true &&
          !event.sender.isDestroyed() &&
          isMissingCodexSessionError(detail)
        ) {
          settled = true;
          releaseRun();
          persistCodexSession('');
          sendCodexEvent(run.sender, {
            runId: run.id,
            type: 'session-reset',
            text: 'The saved Codex session expired. Starting a new session...'
          });
          requestCodexChat(event, { ...payload, sessionRecoveryAttempted: true }).then(resolve);
          return;
        }
        log(`codex failed: ${detail.slice(0, 500)}`);
        finish({ ok: false, error: detail.slice(0, 1200) });
        return;
      }

      if (!run.finalText.trim()) {
        finish({ ok: false, error: run.eventError || 'Codex completed without a final response.' });
        return;
      }

      finish({ ok: true, text: run.finalText.trim(), sessionId: run.sessionId });
    });

    sendCodexEvent(run.sender, {
      runId: run.id,
      type: 'started',
      resumed: Boolean(config.sessionId),
      workingDirectory: config.workingDirectory,
      sandbox: config.sandbox
    });
    child.stdin.end(prompt, 'utf8');
  });
}

function stopCodexRun(senderId) {
  if (!activeCodexRun || activeCodexRun.senderId !== senderId) {
    return { ok: false, error: 'There is no active Codex task.' };
  }

  activeCodexRun.stopped = true;
  const stopped = activeCodexRun.child.kill();
  if (!stopped && activeCodexRun.child.exitCode === null) {
    return { ok: false, error: 'Could not stop the active Codex task.' };
  }
  activeCodexRun.forceKillTimer = setTimeout(() => {
    if (activeCodexRun?.senderId === senderId && activeCodexRun.child.exitCode === null) {
      activeCodexRun.child.kill('SIGKILL');
    }
  }, 1500);
  return { ok: true };
}

function resetCodexSession() {
  if (activeCodexRun) {
    return { ok: false, error: 'Stop the active Codex task before starting a new session.' };
  }
  persistCodexSession('');
  return { ok: true };
}

function setAssistantModeSetting(mode) {
  const assistantMode = normalizeAssistantMode(mode);
  const localSettings = readLocalSettings();
  fs.writeFileSync(LOCAL_SETTINGS_FILE, JSON.stringify({ ...localSettings, assistantMode }, null, 2), 'utf8');
  return { ok: true, assistantMode };
}

async function selectCodexDirectory() {
  const config = getCodexConfig();
  const result = await dialog.showOpenDialog(petWindow || undefined, {
    title: 'Select Codex project folder',
    defaultPath: config.workingDirectory,
    properties: ['openDirectory']
  });

  if (result.canceled || result.filePaths.length === 0) {
    return { ok: false, canceled: true };
  }
  return { ok: true, path: result.filePaths[0] };
}

function getPetAnchorForBounds(bounds) {
  if (bounds.width > WINDOW_SIZE || bounds.height > WINDOW_SIZE) {
    return EXPANDED_PET_ANCHOR;
  }

  return CLOSED_PET_ANCHOR;
}

function setAssistantExpanded(expanded) {
  if (!petWindow) return;

  const bounds = petWindow.getBounds();
  const width = expanded ? ASSISTANT_SIZE.width : WINDOW_SIZE;
  const height = expanded ? ASSISTANT_SIZE.height : WINDOW_SIZE;
  const currentAnchor = getPetAnchorForBounds(bounds);
  const nextAnchor = expanded ? EXPANDED_PET_ANCHOR : CLOSED_PET_ANCHOR;
  const petScreenPoint = {
    x: bounds.x + currentAnchor.x,
    y: bounds.y + currentAnchor.y
  };
  const x = Math.round(petScreenPoint.x - nextAnchor.x);
  const y = Math.round(petScreenPoint.y - nextAnchor.y);

  petWindow.setBounds({ x, y, width, height });
}

function pollClipboard() {
  const text = clipboard.readText().trim();
  if (!text || text === lastClipboardText) return;
  lastClipboardText = text;
  appendMemo(text);
}

function setClipboardCapture(enabled) {
  clipboardCaptureEnabled = Boolean(enabled);
  updateSetting('clipboardCaptureEnabled', clipboardCaptureEnabled);
  if (clipboardTimer) {
    clearInterval(clipboardTimer);
    clipboardTimer = null;
  }

  if (!clipboardCaptureEnabled) return;

  lastClipboardText = clipboard.readText().trim();
  clipboardTimer = setInterval(pollClipboard, 1200);
}

function createContextMenu() {
  return Menu.buildFromTemplate([
    {
      label: 'Feed snack',
      click: () => petWindow?.webContents.send('pet-action', 'feed')
    },
    {
      label: 'Nap',
      click: () => petWindow?.webContents.send('pet-action', 'nap')
    },
    {
      label: 'Play',
      click: () => petWindow?.webContents.send('pet-action', 'play')
    },
    {
      label: 'Skin',
      submenu: SKINS.map(([id, label]) => ({
        label,
        type: 'radio',
        checked: id === currentSkin,
        click: () => petWindow?.webContents.send('pet-action', `skin:${id}`)
      }))
    },
    {
      label: 'Focus',
      submenu: FOCUS_ITEMS.map(([action, label]) => ({
        label,
        enabled: action !== 'focus:pause' || focusState !== 'idle',
        click: () => petWindow?.webContents.send('pet-action', action)
      }))
    },
    {
      label: 'Assistant',
      submenu: [
        {
          label: 'Chat',
          click: () => petWindow?.webContents.send('pet-action', 'assistant:open')
        },
        {
          label: 'Hub',
          click: () => petWindow?.webContents.send('pet-action', 'assistant:memo')
        },
        {
          label: 'Companion progress',
          click: () => petWindow?.webContents.send('pet-action', 'assistant:journey')
        },
        {
          label: 'Save current clipboard',
          click: () => {
            const saved = appendMemo(clipboard.readText(), 'manual clipboard');
            petWindow?.webContents.send('pet-action', saved ? 'clipboard:saved' : 'clipboard:empty');
          }
        },
        {
          label: 'Auto-save clipboard',
          type: 'checkbox',
          checked: clipboardCaptureEnabled,
          click: (item) => {
            setClipboardCapture(item.checked);
            petWindow?.webContents.send('pet-action', item.checked ? 'clipboard:on' : 'clipboard:off');
          }
        }
      ]
    },
    { type: 'separator' },
    {
      label: 'Always on top',
      type: 'checkbox',
      checked: true,
      click: (item) => petWindow?.setAlwaysOnTop(item.checked, 'floating')
    },
    { type: 'separator' },
    {
      label: 'Quit',
      role: 'quit'
    }
  ]);
}

function createWindow() {
  const area = screen.getPrimaryDisplay().workArea;
  log('creating window');

  petWindow = new BrowserWindow({
    width: WINDOW_SIZE,
    height: WINDOW_SIZE,
    x: area.x + area.width - WINDOW_SIZE - 40,
    y: area.y + area.height - WINDOW_SIZE - 40,
    frame: false,
    transparent: true,
    resizable: false,
    movable: true,
    show: false,
    skipTaskbar: true,
    hasShadow: false,
    alwaysOnTop: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  petWindow.setAlwaysOnTop(true, 'floating');
  petWindow.loadFile(path.join(__dirname, 'index.html'));

  petWindow.once('ready-to-show', () => {
    log('window ready-to-show');
    petWindow.show();
  });

  petWindow.on('closed', () => {
    log('window closed');
    petWindow = null;
  });

  petWindow.webContents.on('context-menu', () => {
    createContextMenu().popup({ window: petWindow });
  });
}

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!petWindow) return;

    if (petWindow.isMinimized()) {
      petWindow.restore();
    }
    petWindow.show();
    petWindow.focus();
    petWindow.webContents.send('pet-action', 'play');
  });
}

app.whenReady().then(() => {
  log('app ready');
  ensureLocalSettingsFile();
  const settings = readSettings();
  if (settings.clipboardCaptureEnabled === true) {
    setClipboardCapture(true);
  }
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  if (activeCodexRun) {
    activeCodexRun.stopped = true;
    activeCodexRun.child.kill();
  }
});

ipcMain.handle('move-pet', (_event, direction) => {
  const moves = {
    left: [-STEP, 0],
    right: [STEP, 0],
    up: [0, -STEP],
    down: [0, STEP]
  };

  const [dx, dy] = moves[direction] || [0, 0];
  movePetBy(dx, dy);
});

ipcMain.handle('nudge-pet', (_event, payload) => {
  const dx = Number(payload?.dx) || 0;
  const dy = Number(payload?.dy) || 0;
  movePetBy(dx, dy);
});

ipcMain.handle('renderer-ready', () => {
  log('renderer ready');
});

ipcMain.handle('set-skin', (_event, skin) => {
  if (SKINS.some(([id]) => id === skin)) {
    currentSkin = skin;
  }
});

ipcMain.handle('set-focus-state', (_event, state) => {
  if (['idle', 'focus', 'break', 'paused'].includes(state)) {
    focusState = state;
  }
});

ipcMain.handle('set-assistant-expanded', (_event, expanded) => {
  setAssistantExpanded(expanded);
});

ipcMain.handle('append-memo', (_event, payload) => {
  return appendMemo(payload?.text, payload?.source || 'assistant');
});

ipcMain.handle('get-memo-path', () => MEMO_FILE);

ipcMain.handle('read-memo', () => {
  return readMemo();
});

ipcMain.handle('save-memo', (_event, payload) => {
  return writeMemo(payload?.text);
});

ipcMain.handle('get-app-config', () => {
  return getAppConfig();
});

ipcMain.handle('save-app-config', (_event, payload) => {
  return saveAppConfig(payload);
});

ipcMain.handle('set-clipboard-capture', (_event, enabled) => {
  setClipboardCapture(enabled);
});

ipcMain.handle('assistant-chat', (_event, payload) => {
  return requestAssistantChat(payload);
});

ipcMain.handle('assistant-codex', (event, payload) => {
  return requestCodexChat(event, payload);
});

ipcMain.handle('assistant-codex-stop', (event) => {
  return stopCodexRun(event.sender.id);
});

ipcMain.handle('assistant-codex-reset', () => {
  return resetCodexSession();
});

ipcMain.handle('assistant-mode-set', (_event, mode) => {
  return setAssistantModeSetting(mode);
});

ipcMain.handle('select-codex-directory', () => {
  return selectCodexDirectory();
});

ipcMain.handle('assistant-time', () => {
  return { ok: true, text: `现在是 ${formatLocalTime()}。` };
});

ipcMain.handle('assistant-weather', async (_event, payload) => {
  try {
    return await requestWeather(payload?.location);
  } catch (error) {
    const message = error?.name === 'AbortError' ? 'Weather request timed out.' : `Weather request failed. ${error.message}`;
    log(`assistant weather error: ${message}`);
    return { ok: false, error: message };
  }
});
