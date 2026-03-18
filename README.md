# Cursor Agent 结束 → 飞书手机提醒

在 Cursor Agent（Cmd+K / Agent Chat）单轮运行结束时，通过飞书自定义机器人向你的手机推送一条提醒消息。

---

## 一、从 Cursor 应用商店安装（推荐）

1. 在 Cursor 中打开 **Marketplace**（应用商店），搜索 **飞书提醒** 或 **feishu-agent-notify**，点击安装。
2. 安装后，在**任意项目**中使用 Agent，每次运行结束都会触发飞书提醒。

### 安装后必须配置一次

插件需要你的飞书 Webhook 地址才能发消息，请任选一种方式配置：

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

## 二、飞书端：创建自定义机器人

1. 打开飞书，进入要接收提醒的群（没有可先建一个群）。
2. 点击群右上角 **设置** → **群机器人** → **添加机器人**。
3. 选择 **自定义机器人**，设置名称（如「Cursor 提醒」）。
4. 复制生成的 **Webhook 地址**（形如 `https://open.feishu.cn/open-apis/bot/v2/hook/xxx`）。
5. 若需更高安全性，可开启 **签名校验**，并保存页面上生成的 **密钥**（用于 `FEISHU_SECRET`）。

---

## 三、环境变量说明

| 变量 | 必填 | 说明 |
|------|------|------|
| `FEISHU_WEBHOOK_URL` | 是 | 上一步复制的 Webhook 地址 |
| `FEISHU_SECRET` | 否 | 飞书机器人开启「签名校验」时填写的密钥 |

---

## 四、依赖与运行环境

- **Node.js**：需要 Node 18+（脚本使用全局 `fetch`）。请确保 `node` 在 PATH 中。
- **网络**：本机需能访问 `open.feishu.cn`；若走代理，请保证 Cursor 启动环境下的请求能到达飞书。

---

## 五、排查

- **收不到提醒**：检查手机飞书是否已加入该群、群消息通知是否开启；确认 `FEISHU_WEBHOOK_URL` 正确且环境变量被 Cursor 继承（插件会先读当前目录 `.env`，再读 `~/.cursor/.env`）。
- **飞书报签名错误**：若开启了签名校验，必须设置 `FEISHU_SECRET`，且与飞书机器人配置页的密钥一致；本机时间与标准时间不要偏差过大（通常要求 ±5 分钟内）。
- **钩子未执行**：确认插件已安装并启用；修改配置后若未生效可重启 Cursor。

---

## 六、从源码使用（未从商店安装时）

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

## 七、原理与文件说明

- 使用 Cursor 官方的 [Agent Hooks](https://cursor.com/docs/agent/hooks) 中的 **`stop`** 钩子，在每次 Agent 运行结束时触发脚本。
- 脚本读取 Cursor 传入的结束状态（completed / aborted / error），组装一条简短文案，通过飞书自定义机器人的 Webhook 发送到指定群；群消息会推送到已安装飞书且开启通知的手机。

**插件结构（供开发者参考）**：

| 路径 | 用途 |
|------|------|
| `.cursor-plugin/plugin.json` | 插件清单，供 Cursor Marketplace 发现 |
| `hooks/hooks.json` | 定义 `stop` 钩子及命令 |
| `scripts/feishu-notify.js` | 组文案并 POST 飞书 Webhook，支持用户级 `~/.cursor/.env` |
| `.env.example` | 环境变量示例，勿提交真实 URL/密钥 |
