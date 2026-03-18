#!/usr/bin/env node
/**
 * Cursor stop hook: on Agent run end, POST a text message to Feishu webhook.
 * Requires: FEISHU_WEBHOOK_URL. Optional: FEISHU_SECRET for signature verification.
 * When used as a plugin: reads .env from plugin cwd, then from ~/.cursor/ (user-level).
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const os = require('os');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return false;
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq > 0) {
        const key = trimmed.slice(0, eq).trim();
        const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
        if (key === 'FEISHU_WEBHOOK_URL' || key === 'FEISHU_SECRET') process.env[key] = val;
      }
    }
    return true;
  } catch (_) {
    return false;
  }
}

// Load FEISHU_* from .env: 1) cwd (plugin dir or project root), 2) user-level ~/.cursor/.env
if (!process.env.FEISHU_WEBHOOK_URL || !process.env.FEISHU_SECRET) {
  loadEnvFile(path.resolve(process.cwd(), '.env'));
}
if (!process.env.FEISHU_WEBHOOK_URL || !process.env.FEISHU_SECRET) {
  const userCursorDir = path.join(os.homedir(), '.cursor');
  loadEnvFile(path.join(userCursorDir, '.env'));
}

const WEBHOOK_URL = process.env.FEISHU_WEBHOOK_URL;
const SECRET = process.env.FEISHU_SECRET;

function readStdin() {
  return new Promise((resolve, reject) => {
    const chunks = [];
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => chunks.push(chunk));
    process.stdin.on('end', () => resolve(chunks.join('')));
    process.stdin.on('error', reject);
  });
}

function buildMessage(status) {
  const statusText = {
    completed: '已完成',
    aborted: '已中止',
    error: '错误'
  }[status] || status;
  return `Cursor Agent 运行结束\n状态: ${statusText}`;
}

function buildBody(text) {
  const payload = {
    msg_type: 'text',
    content: { text }
  };
  if (SECRET) {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const toSign = timestamp + '\n' + SECRET;
    const sign = crypto.createHmac('sha256', SECRET).update(toSign).digest('base64');
    payload.timestamp = timestamp;
    payload.sign = sign;
  }
  return JSON.stringify(payload);
}

async function main() {
  const output = {};
  try {
    if (!WEBHOOK_URL) {
      process.stderr.write('[feishu-notify] FEISHU_WEBHOOK_URL not set, skip\n');
      process.stdout.write(JSON.stringify(output) + '\n');
      return;
    }
    const raw = await readStdin();
    let status = 'completed';
    if (raw.trim()) {
      try {
        const data = JSON.parse(raw);
        if (data.status) status = data.status;
      } catch (_) {}
    }
    const text = buildMessage(status);
    const body = buildBody(text);
    const res = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body
    });
    if (!res.ok) {
      process.stderr.write(`[feishu-notify] POST failed ${res.status}: ${await res.text()}\n`);
    }
  } catch (err) {
    process.stderr.write('[feishu-notify] ' + (err.message || String(err)) + '\n');
  }
  process.stdout.write(JSON.stringify(output) + '\n');
}

main();
