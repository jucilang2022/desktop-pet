# Desktop Pet

A small Electron desktop pet prototype.

## Features

- Transparent always-on-top pet window
- Drag the pet around the desktop
- Click the pet to pat it
- Right-click menu with feed, nap, play, center, and quit actions
- Small mood and energy meters
- Idle, walk, play, happy, and sleeping animations
- Arrow keys nudge the pet around the current screen
- Focus timer controls: 25 min, 50 min, 5 min break, pause/resume, reset
- Daily reminders and hourly movement prompts
- Work assistant chat panel backed by an OpenAI-compatible chat API
- Local assistant tools for current time and weather
- Chat commands for reminders, todos, memo, and settings
- In-app memo editor and settings page
- Optional clipboard-to-memo capture, saved to `notes/clipboard-memo.txt`

## Run

```powershell
npm install
npm start
```

## Chat API key

The app creates `settings.local.json` on startup. Put your API key there:

```json
{
  "chat": {
    "apiKey": "your_api_key",
    "model": "deepseek-v4-flash",
    "baseUrl": "https://api.deepseek.com"
  },
  "location": "Shanghai"
}
```

You can also right-click the pet and open `Assistant > Hub` for memo, todos, reminders, and settings.

Environment variables override the file when present:

```powershell
$env:OPENAI_API_KEY = "your_api_key"
$env:OPENAI_MODEL = "gpt-4.1-mini"
$env:OPENAI_BASE_URL = "https://api.openai.com/v1"
```

`OPENAI_BASE_URL` can point to a local OpenAI-compatible server, for example `http://127.0.0.1:11434/v1`. If you use a local endpoint, an API key is not required by the app.

## Notes

The app uses plain HTML, CSS, and JavaScript so the desktop behavior is easy to inspect. The pet shape is pure CSS; replacing it with sprite sheets later only needs changes in `src/index.html`, `src/styles.css`, and the state classes in `src/renderer-app.js`.

Clipboard auto-save is off by default. Enable it from `Assistant > Auto-save clipboard` or Hub settings only when you are comfortable saving copied text into the local memo file.

## Assistant commands

The chat panel handles common local actions before it calls the remote chat model:

- `30分钟后提醒我喝水`
- `明天下午4点提醒我开会`
- `添加待办 买牛奶`
- `note: 会议纪要`
- `打开备忘录`
- `打开设置`

The API key is read only by Electron's main process. It is not exposed to the renderer page.

Weather uses Open-Meteo without an API key. If the question does not name a city, the app uses `location` from `settings.local.json`.
