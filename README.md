# Cursor Agent 结束 → 飞书手机提醒

在 Cursor Agent（Cmd+K / Agent Chat）单轮运行结束时，通过飞书自定义机器人向你的手机推送一条提醒消息。

---

## 一、从 Cursor 应用商店安装（推荐）

1. 在 Cursor 中打开 **Marketplace**（应用商店），搜索 **飞书提醒** 或 **feishu-agent-notify**，点击安装。
2. 安装后，在**任意项目**中使用 Agent，每次运行结束都会触发飞书提醒。

### 安装后必须配置一次

插件需要你的飞书 Webhook 地址才能发消息。**推荐：下面任选一种一行命令即可完成配置。**

#### 一行命令快速配置（推荐）

把下面命令里的 `你的Webhook地址` 换成你在飞书群机器人里复制的完整 URL，在终端执行一次即可（需 Node 18+）。执行后**重启 Cursor** 即可使用。

```bash
# Windows (PowerShell) — 将下面 URL 换成你的飞书 Webhook 地址
node $env:USERPROFILE\.cursor\plugins\feishu-agent-notify\scripts\configure.js --url=你的Webhook地址 --enable

# macOS / Linux
node ~/.cursor/plugins/feishu-agent-notify/scripts/configure.js --url=你的Webhook地址 --enable
```

例如 URL 为 `https://open.feishu.cn/open-apis/bot/v2/hook/abc123` 时，Windows 下完整命令为：

```powershell
node $env:USERPROFILE\.cursor\plugins\feishu-agent-notify\scripts\configure.js --url=https://open.feishu.cn/open-apis/bot/v2/hook/abc123 --enable
```

该命令会把 URL 写入 `~/.cursor/.env` 并启用插件，无需再手动编辑任何文件。

#### 用系统/用户环境变量快速添加（可选）

若你更习惯用环境变量，可用下面命令**永久**写入当前用户的环境变量（无需 Node，新开终端/Cursor 后生效）：

**Windows（PowerShell，用户级）** — 将 `你的Webhook地址` 换成完整 URL：

```powershell
[Environment]::SetEnvironmentVariable("FEISHU_WEBHOOK_URL", "你的Webhook地址", "User")
```

或用 CMD（用户级）：

```cmd
setx FEISHU_WEBHOOK_URL "你的Webhook地址"
```

**macOS / Linux** — 将 `你的Webhook地址` 换成完整 URL，按你使用的 shell 二选一：

```bash
# 使用 zsh（macOS 默认）
echo 'export FEISHU_WEBHOOK_URL="你的Webhook地址"' >> ~/.zshrc && source ~/.zshrc

# 使用 bash
echo 'export FEISHU_WEBHOOK_URL="你的Webhook地址"' >> ~/.bashrc && source ~/.bashrc
```

设置后**重启 Cursor** 即可。插件会优先读 `~/.cursor/.env`，没有时再读环境变量。

---

#### 方式一：交互式命令行配置

在终端运行插件自带的配置脚本，按提示输入 Webhook URL、可选签名密钥，并选择启用/停用插件。脚本会自动写入 `~/.cursor/.env`。

应用商店安装后，插件路径一般为：
- **Windows**：`%USERPROFILE%\.cursor\plugins\feishu-agent-notify`
- **macOS / Linux**：`~/.cursor/plugins/feishu-agent-notify`

在终端执行（需 Node 18+）：

```bash
# Windows (PowerShell)
node $env:USERPROFILE\.cursor\plugins\feishu-agent-notify\scripts\configure.js

# macOS / Linux
node ~/.cursor/plugins/feishu-agent-notify/scripts/configure.js
```

按提示输入飞书 Webhook URL、可选签名密钥，并选择是否启用插件。修改后建议重启 Cursor。

**非交互用法**：
- `node .../configure.js --status` — 查看当前配置（URL 会脱敏显示）
- `node .../configure.js --url=... [--secret=密钥] [--enable|--disable]` — 直接设置并启用/停用

#### 方式二：手动编辑 .env

| 方式 | 说明 |
|------|------|
| **用户级 .env** | 在 `~/.cursor/`（Windows：`%USERPROFILE%\.cursor\`）下创建 `.env` 文件，写入下面的变量。这样所有项目共用同一 Webhook。 |
| **系统/用户环境变量** | 在系统或用户环境中设置 `FEISHU_WEBHOOK_URL`（以及可选的 `FEISHU_SECRET`），确保 Cursor 启动时能继承到。 |

`.env` 示例（可复制本仓库根目录的 `.env.example` 到 `~/.cursor/.env` 后修改）：

```env
FEISHU_WEBHOOK_URL=https://open.feishu.cn/open-apis/bot/v2/hook/你的hook地址
# FEISHU_SECRET=   # 飞书机器人开启「签名校验」时填写
```

**安全**：不要将 Webhook URL 和密钥提交到任何仓库；`.env` 请勿放入项目目录并提交。

---

## 二、从 Git 安装并本地测试

在插件上架应用商店之前，或想从 GitHub 克隆后本地验证时，可以按下面步骤安装并测试。

### 1. 克隆仓库

```bash
git clone https://github.com/banwanmogu/cursor-notify.git
cd cursor-notify
```

### 2. 运行本地安装脚本

在仓库根目录执行（需 Node 18+）：

```bash
node scripts/install-plugin-local.js
```

脚本会：把插件复制到 `~/.cursor/plugins/feishu-agent-notify`，并在 `~/.claude/plugins/installed_plugins.json`、`~/.claude/settings.json` 中注册并启用该插件。

- **Windows**：`~` 对应 `%USERPROFILE%`（如 `C:\Users\你的用户名`）。
- 若 Cursor 提示需开启「第三方插件/技能」等选项，请在设置中打开。

### 3. 重启 Cursor

完全退出 Cursor 后重新打开，使插件生效。

### 4. 配置 Webhook

在 `~/.cursor/.env`（或系统环境变量）中设置 `FEISHU_WEBHOOK_URL`，详见上文「安装后必须配置一次」和「二、飞书端：创建自定义机器人」。

### 5. 验证

在任意项目中用 Cursor Agent（Cmd+K / Agent Chat）跑一次任务，结束后应在飞书群收到「Cursor Agent 运行结束」的提醒。

---

## 三、飞书端：创建自定义机器人

1. 打开飞书，进入要接收提醒的群（没有可先建一个群）。
2. 点击群右上角 **设置** → **群机器人** → **添加机器人**。
3. 选择 **自定义机器人**，设置名称（如「Cursor 提醒」）。
4. 复制生成的 **Webhook 地址**（形如 `https://open.feishu.cn/open-apis/bot/v2/hook/xxx`）。
5. 若需更高安全性，可开启 **签名校验**，并保存页面上生成的 **密钥**（用于 `FEISHU_SECRET`）。

---

## 四、环境变量说明

| 变量 | 必填 | 说明 |
|------|------|------|
| `FEISHU_WEBHOOK_URL` | 是 | 上一步复制的 Webhook 地址 |
| `FEISHU_SECRET` | 否 | 飞书机器人开启「签名校验」时填写的密钥 |

---

## 五、依赖与运行环境

- **Node.js**：需要 Node 18+（脚本使用全局 `fetch`）。请确保 `node` 在 PATH 中。
- **网络**：本机需能访问 `open.feishu.cn`；若走代理，请保证 Cursor 启动环境下的请求能到达飞书。

---

## 六、排查

- **收不到提醒**：检查手机飞书是否已加入该群、群消息通知是否开启；确认 `FEISHU_WEBHOOK_URL` 正确且环境变量被 Cursor 继承（插件会先读当前目录 `.env`，再读 `~/.cursor/.env`）。
- **飞书报签名错误**：若开启了签名校验，必须设置 `FEISHU_SECRET`，且与飞书机器人配置页的密钥一致；本机时间与标准时间不要偏差过大（通常要求 ±5 分钟内）。
- **钩子未执行**：确认插件已安装并启用；修改配置后若未生效可重启 Cursor。

---

## 七、从源码使用（未从商店安装时）

若你克隆了本仓库且未通过应用商店安装，可以按下面两种方式之一使用。

### 方式 A：仅当前项目生效

1. 在项目根目录：`cp .env.example .env`，编辑 `.env` 填入 `FEISHU_WEBHOOK_URL`（及可选的 `FEISHU_SECRET`）。
2. 确保 Cursor 能读到这些环境变量（例如从已 source 了 `.env` 的终端启动 Cursor，或在系统/用户环境中设置）。
3. 本仓库已包含 `.cursor/hooks.json`，会调用 `.cursor/hooks/feishu-notify.js`；在本项目中正常使用 Agent（Cmd+K），每次运行结束会发飞书提醒。

### 方式 B：对所有项目生效（用户级钩子）

1. 在用户目录创建：`~/.cursor/hooks.json` 和 `~/.cursor/hooks/`（Windows：`%USERPROFILE%\.cursor\`）。
2. 将本仓库中的 `.cursor/hooks/feishu-notify.js` 复制到 `~/.cursor/hooks/feishu-notify.js`。
3. 在 `~/.cursor/hooks.json` 中写入：
   ```json
   { "version": 1, "hooks": { "stop": [{ "command": "node ./hooks/feishu-notify.js" }] } }
   ```
4. 在 `~/.cursor/.env` 或系统/用户环境中设置 `FEISHU_WEBHOOK_URL` 和可选的 `FEISHU_SECRET`。

---

## 八、原理与文件说明

- 使用 Cursor 官方的 [Agent Hooks](https://cursor.com/docs/agent/hooks) 中的 **`stop`** 钩子，在每次 Agent 运行结束时触发脚本。
- 脚本读取 Cursor 传入的结束状态（completed / aborted / error），组装一条简短文案，通过飞书自定义机器人的 Webhook 发送到指定群；群消息会推送到已安装飞书且开启通知的手机。

**插件结构（供开发者参考）**：

| 路径 | 用途 |
|------|------|
| `.cursor-plugin/plugin.json` | 插件清单，供 Cursor Marketplace 发现 |
| `hooks/hooks.json` | 定义 `stop` 钩子及命令 |
| `scripts/feishu-notify.js` | 组文案并 POST 飞书 Webhook，支持用户级 `~/.cursor/.env` |
| `scripts/configure.js` | 交互式命令行配置：输入 URL/密钥、启用/停用插件，写入 `~/.cursor/.env` |
| `.env.example` | 环境变量示例，勿提交真实 URL/密钥 |
