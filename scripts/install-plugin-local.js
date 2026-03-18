#!/usr/bin/env node
/**
 * 将当前仓库作为 Cursor 插件安装到本地，用于「从 Git 克隆后」的安装测试。
 * 用法：在仓库根目录执行 node scripts/install-plugin-local.js
 * 会复制插件文件到 ~/.cursor/plugins/feishu-agent-notify 并注册到 ~/.claude/
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const PLUGIN_NAME = 'feishu-agent-notify';
const PLUGIN_ID = `${PLUGIN_NAME}@local`;

const repoRoot = path.resolve(__dirname, '..');
const targetRoot = path.join(os.homedir(), '.cursor', 'plugins', PLUGIN_NAME);
const claudePluginsDir = path.join(os.homedir(), '.claude', 'plugins');
const installedPluginsPath = path.join(claudePluginsDir, 'installed_plugins.json');
const claudeSettingsPath = path.join(os.homedir(), '.claude', 'settings.json');

const dirsToCopy = ['.cursor-plugin', 'hooks', 'scripts', 'assets'];

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const name of fs.readdirSync(src)) {
    const s = path.join(src, name);
    const d = path.join(dest, name);
    if (fs.statSync(s).isDirectory()) {
      copyDir(s, d);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

function main() {
  console.log('Installing feishu-agent-notify to local Cursor plugins...');
  console.log('Target:', targetRoot);

  if (fs.existsSync(targetRoot)) {
    fs.rmSync(targetRoot, { recursive: true });
  }
  fs.mkdirSync(targetRoot, { recursive: true });

  for (const dir of dirsToCopy) {
    const src = path.join(repoRoot, dir);
    if (fs.existsSync(src)) {
      copyDir(src, path.join(targetRoot, dir));
      console.log('  Copied', dir);
    }
  }

  let installed = {};
  if (fs.existsSync(installedPluginsPath)) {
    try {
      installed = JSON.parse(fs.readFileSync(installedPluginsPath, 'utf8'));
    } catch (_) {}
  }
  installed.plugins = installed.plugins || {};
  const entries = (installed.plugins[PLUGIN_ID] || []).filter(
    (e) => typeof e !== 'object' || e.scope !== 'user'
  );
  entries.unshift({ scope: 'user', installPath: targetRoot });
  installed.plugins[PLUGIN_ID] = entries;
  fs.mkdirSync(claudePluginsDir, { recursive: true });
  fs.writeFileSync(installedPluginsPath, JSON.stringify(installed, null, 2));
  console.log('  Registered in', installedPluginsPath);

  let settings = {};
  if (fs.existsSync(claudeSettingsPath)) {
    try {
      settings = JSON.parse(fs.readFileSync(claudeSettingsPath, 'utf8'));
    } catch (_) {}
  }
  settings.enabledPlugins = settings.enabledPlugins || {};
  settings.enabledPlugins[PLUGIN_ID] = true;
  fs.mkdirSync(path.dirname(claudeSettingsPath), { recursive: true });
  fs.writeFileSync(claudeSettingsPath, JSON.stringify(settings, null, 2));
  console.log('  Enabled in', claudeSettingsPath);

  console.log('\nDone. Restart Cursor, then set FEISHU_WEBHOOK_URL in ~/.cursor/.env or env.');
}

main();
