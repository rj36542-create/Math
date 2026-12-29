// CI helper: adds or removes the WebView2 remote debugging arguments in tauri.conf.json.
// Usage: node .github/scripts/patch-tauri-config.mjs enable|disable
import fs from 'node:fs';

const file = 'src-tauri/tauri.conf.json';
const mode = process.argv[2];
const config = JSON.parse(fs.readFileSync(file, 'utf8'));
const windowConfig = config.app?.windows?.[0];
if (!windowConfig) {
  console.error('tauri.conf.json has no app.windows[0] entry');
  process.exit(1);
}
if (mode === 'enable') {
  windowConfig.additionalBrowserArgs = '--remote-debugging-port=9222 --remote-allow-origins=*';
} else if (mode === 'disable') {
  delete windowConfig.additionalBrowserArgs;
} else {
  console.error('usage: patch-tauri-config.mjs enable|disable');
  process.exit(1);
}
fs.writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`);
console.log(`tauri.conf.json: remote debugging ${mode === 'enable' ? 'enabled for smoke build' : 'removed for release build'}`);
