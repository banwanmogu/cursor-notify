#!/usr/bin/env node
/**
 * 飞书提醒插件 - 交互式命令行配置
 * 用于设置 Webhook URL、可选密钥，以及启用/停用插件。
 *
 * 用法：
 *   node scripts/configure.js              # 交互式配置
 *   node scripts/configure.js --status     # 查看当前配置状态（不展示完整 URL）
 *   node scripts/configure.js --url=... [--secret=...] [--enable|--disable]
 *
 * 安装路径示例（应用商店安装后）：
 *   Windows: node %USERPROFILE%\.cursor\plugins\feishu-agent-notify\scripts\configure.js
 *   macOS/Linux: node ~/.cursor/plugins/feishu-agent-notify/scripts/configure.js
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const readline = require('readline');

const PLUGIN_NAME = 'feishu-agent-notify';
const cursorDir = path.join(os.homedir(), '.cursor');
const envPath = path.join(cursorDir, '.env');
const claudeSettingsPath = path.join(os.homedir(), '.claude', 'settings.json');
const installedPluginsPath = path.join(os.homedir(), '.claude', 'plugins', 'installed_plugins.json');

function ask(rl, question, defaultValue = '') {
  const suffix = defaultValue ? ` [${defaultValue}]` : '';
  return new Promise((resolve) => {
    rl.question(question + suffix + ': ', (answer) => {
      resolve(typeof answer === 'string' ? answer.trim() : '');
    });
  });
}

function maskUrl(url) {
  if (!url || url.length < 30) return url ? '***' : '';
  return url.slice(0, 35) + '...' + url.slice(-8);
}

function loadEnv() {
  const out = {};
  if (!fs.existsSync(envPath)) return out;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (key === 'FEISHU_WEBHOOK_URL' || key === 'FEISHU_SECRET') out[key] = val;
    }
  }
  return out;
}

/** 读取 .env 中除 FEISHU_* 外的其他行，用于写回时保留 */
function readEnvOtherLines() {
  if (!fs.existsSync(envPath)) return [];
  const content = fs.readFileSync(envPath, 'utf8');
  const out = [];
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      out.push(line);
      continue;
    }
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      const key = trimmed.slice(0, eq).trim();
      if (key !== 'FEISHU_WEBHOOK_URL' && key !== 'FEISHU_SECRET') out.push(line);
    } else {
      out.push(line);
    }
  }
  return out;
}

function writeEnv(vars) {
  const lines = [
    '# 飞书提醒插件 - 由 configure.js 生成/更新',
    '# FEISHU_WEBHOOK_URL 必填；FEISHU_SECRET 仅在开启签名校验时填写',
    ''
  ];
  if (vars.FEISHU_WEBHOOK_URL)
    lines.push(`FEISHU_WEBHOOK_URL=${vars.FEISHU_WEBHOOK_URL}`);
  if (vars.FEISHU_SECRET)
    lines.push(`FEISHU_SECRET=${vars.FEISHU_SECRET}`);
  lines.push('');
  const other = readEnvOtherLines();
  if (other.length) {
    lines.push('# 以下为其他配置，已保留');
    lines.push(...other);
    lines.push('');
  }
  fs.mkdirSync(cursorDir, { recursive: true });
  fs.writeFileSync(envPath, lines.join('\n'), 'utf8');
}

function getPluginIds() {
  const ids = [];
  if (!fs.existsSync(installedPluginsPath)) return ids;
  try {
    const data = JSON.parse(fs.readFileSync(installedPluginsPath, 'utf8'));
    const plugins = data.plugins || {};
    for (const id of Object.keys(plugins)) {
      if (id.includes(PLUGIN_NAME)) ids.push(id);
    }
  } catch (_) {}
  return ids;
}

function getEnabledState() {
  const ids = getPluginIds();
  if (!fs.existsSync(claudeSettingsPath)) return { ids, enabled: {} };
  try {
    const data = JSON.parse(fs.readFileSync(claudeSettingsPath, 'utf8'));
    const enabled = data.enabledPlugins || {};
    return { ids, enabled };
  } catch (_) {
    return { ids, enabled: {} };
  }
}

function setPluginEnabled(enable) {
  const { ids, enabled } = getEnabledState();
  if (ids.length === 0) {
    console.log('未检测到已安装的飞书提醒插件，跳过启用/停用。请先从 Cursor 应用商店安装。');
    return;
  }
  for (const id of ids) {
    enabled[id] = !!enable;
  }
  let settings = {};
  if (fs.existsSync(claudeSettingsPath)) {
    try {
      settings = JSON.parse(fs.readFileSync(claudeSettingsPath, 'utf8'));
    } catch (_) {}
  }
  settings.enabledPlugins = { ...(settings.enabledPlugins || {}), ...enabled };
  fs.mkdirSync(path.dirname(claudeSettingsPath), { recursive: true });
  fs.writeFileSync(claudeSettingsPath, JSON.stringify(settings, null, 2), 'utf8');
  console.log(enable ? '已启用插件。' : '已停用插件。');
  console.log('请重启 Cursor 后生效。');
}

function showStatus() {
  const env = loadEnv();
  const hasUrl = !!env.FEISHU_WEBHOOK_URL;
  const hasSecret = !!env.FEISHU_SECRET;
  console.log('\n当前配置（飞书提醒插件）');
  console.log('─'.repeat(40));
  console.log('Webhook URL:', hasUrl ? maskUrl(env.FEISHU_WEBHOOK_URL) + ' (已设置)' : '(未设置)');
  console.log('签名密钥:  ', hasSecret ? '已设置' : '(未设置)');
  const { ids, enabled } = getEnabledState();
  if (ids.length > 0) {
    const anyOn = ids.some((id) => enabled[id]);
    console.log('插件状态:  ', anyOn ? '已启用' : '已停用');
  }
  console.log('');
}

function parseArgs() {
  const args = process.argv.slice(2);
  const out = { interactive: true, status: false, url: '', secret: '', enable: null };
  for (const a of args) {
    if (a === '--status' || a === '-s') out.status = true;
    else if (a === '--enable') out.enable = true;
    else if (a === '--disable') out.enable = false;
    else if (a.startsWith('--url=')) out.url = a.slice(6).trim();
    else if (a.startsWith('--secret=')) out.secret = a.slice(8).trim();
  }
  if (out.status || out.url || out.enable !== null) out.interactive = false;
  return out;
}

async function runInteractive() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  console.log('\n飞书提醒插件 - 命令行配置\n');

  showStatus();

  const url = await ask(rl, '飞书 Webhook URL（必填，留空则只改启用状态）');
  let env = loadEnv();
  if (url) {
    env.FEISHU_WEBHOOK_URL = url;
    const secret = await ask(rl, '飞书签名密钥（可选，未开启签名校验留空）');
    if (secret) env.FEISHU_SECRET = secret;
    else delete env.FEISHU_SECRET;
    writeEnv(env);
    console.log('已写入 ~/.cursor/.env');
  }

  const ids = getPluginIds();
  if (ids.length > 0) {
    const { enabled } = getEnabledState();
    const currentlyEnabled = ids.some((id) => enabled[id]);
    const def = currentlyEnabled ? 'Y' : 'n';
    const ans = await ask(rl, '是否启用插件？(Y/n)', def);
    const enable = ans === '' ? currentlyEnabled : /^y|yes|1$/i.test(ans);
    setPluginEnabled(enable);
  }

  rl.close();
  console.log('\n配置完成。');
}

async function main() {
  const args = parseArgs();

  if (args.status) {
    showStatus();
    return;
  }

  if (!args.interactive) {
    if (args.url) {
      const env = loadEnv();
      env.FEISHU_WEBHOOK_URL = args.url;
      if (args.secret) env.FEISHU_SECRET = args.secret;
      else delete env.FEISHU_SECRET;
      writeEnv(env);
      console.log('已写入 ~/.cursor/.env');
    }
    if (args.enable !== null) setPluginEnabled(args.enable);
    return;
  }

  await runInteractive();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
