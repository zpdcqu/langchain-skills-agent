# LangChain Skills Agent

使用 LangChain 1.0 构建的 Skills Agent，演示 Anthropic Skills 三层加载机制的底层原理。

现在支持 **Web UI** 和 **CLI** 两种使用方式！

> **二开来源**: [NanmiCoder/skills-agent-proto](https://github.com/NanmiCoder/skills-agent-proto/tree/main)

## Web UI 预览

![Web UI Screenshot](docs/images/web-ui-screenshot.png)

## 特性

- **Extended Thinking**: 显示模型的思考过程
- **流式输出**: Token 级实时显示响应
- **工具调用可视化**: 显示工具名称、参数、执行结果
- **三层 Skills 加载**: Level 1 元数据注入 → Level 2 指令加载 → Level 3 脚本执行
- **Web UI**: FastAPI 后端 + React 前端，现代化界面

## 快速开始

### 1. 安装

```bash
git clone https://github.com/NanmiCoder/skills-agent-proto.git
cd skills-agent-proto
uv sync
```

### 2. 配置 Claude API Key

创建 `.env` 文件：

```bash
ANTHROPIC_AUTH_TOKEN=sk-xxx
ANTHROPIC_BASE_URL=https://api.anthropic.com  # 或使用第三方代理
```

### 3. 运行方式

#### Web UI (推荐)

```bash
# 启动后端
uv run langchain-skills-server

# 或者直接使用 uvicorn
uv run uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000
```

然后访问 `http://localhost:8000`（前端会自动从后端服务）

#### CLI 模式

```bash
uv run langchain-skills --interactive
```

## Web UI 架构

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser                               │
│  ┌─────────────────────────────────────────────────────────┐│
│  │ React Frontend (Vite + TypeScript + Tailwind)           ││
│  │  - ThinkingPanel: 思考过程显示                          ││
│  │  - ToolCallsPanel: 工具调用可视化                       ││
│  │  - ResponsePanel: Markdown 响应渲染                     ││
│  └─────────────────────┬───────────────────────────────────┘│
│                        │ WebSocket                          │
└────────────────────────┼────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  FastAPI Backend (Python)                                   │
│  ┌─────────────────────────────────────────────────────────┐│
│  │ WebSocket Endpoint (/ws/chat)                           ││
│  │  - Connection management                                ││
│  │  - Session handling                                     ││
│  │  - Event streaming                                      ││
│  └─────────────────────┬───────────────────────────────────┘│
│                        │                                     │
│  ┌─────────────────────▼───────────────────────────────────┐│
│  │ Agent Service                                           ││
│  │  - LangChainSkillsAgent wrapper                         ││
│  │  - Async streaming interface                            ││
│  │  - Session management                                   ││
│  └─────────────────────┬───────────────────────────────────┘│
│                        │                                     │
│  ┌─────────────────────▼───────────────────────────────────┐│
│  │ LangChain Skills Agent (Core)                           ││
│  │  - Extended Thinking                                    ││
│  │  - Tool execution                                       ││
│  │  - Skills loading                                       ││
│  └─────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
```

## WebSocket 协议

### 连接

**Client → Server**
```json
{"type": "connect", "data": {"sessionId": "...", "config": {"model": "...", "enableThinking": true}}}
```

**Server → Client**
```json
{"type": "connected", "data": {"sessionId": "...", "skills": [{"name": "...", "description": "..."}]}}
```

### 发送消息

**Client → Server**
```json
{"type": "message", "data": {"content": "用户消息", "threadId": "optional"}}
```

### 流式事件 (Server → Client)

```json
{"type": "event", "data": {"eventType": "thinking", "payload": {"content": "...", "id": 0}, "timestamp": 1234567890.123}}
```

事件类型：
- `thinking`: 思考内容
- `text`: 响应文本
- `tool_call`: 工具调用
- `tool_result`: 工具结果
- `done`: 完成
- `error`: 错误

## 项目结构

```
skills-agent-proto/
├── backend/                        # FastAPI 后端
│   ├── app/
│   │   ├── main.py                # FastAPI 入口
│   │   ├── config.py              # 配置管理
│   │   ├── models/
│   │   │   └── events.py          # WebSocket 事件模型
│   │   ├── api/
│   │   │   └── websocket.py       # WebSocket 端点
│   │   └── services/
│   │       └── agent_service.py   # Agent 包装服务
│
├── frontend/                       # React 前端
│   ├── src/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   ├── components/panels/     # UI 面板组件
│   │   ├── hooks/                 # React Hooks
│   │   ├── services/websocket.ts  # WebSocket 服务
│   │   ├── store/                 # Redux 状态管理
│   │   └── types/events.ts        # TypeScript 类型
│   └── package.json
│
├── src/langchain_skills/          # 核心 Agent 逻辑
│   ├── agent.py                   # LangChainSkillsAgent
│   ├── skill_loader.py
│   ├── tools.py
│   ├── cli.py                     # CLI 入口（保留）
│   └── stream/                    # 流式处理模块
│       ├── emitter.py
│       ├── tracker.py
│       └── formatter.py
│
├── .claude/skills/                # 示例 Skills
│   └── news-extractor/
│       ├── SKILL.md
│       └── scripts/extract_news.py
│
├── pyproject.toml
└── README.md
```

## 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `ANTHROPIC_AUTH_TOKEN` | API Key | 必填 |
| `ANTHROPIC_BASE_URL` | 代理地址 | 官方 API |
| `CLAUDE_MODEL` | 模型名称 | claude-sonnet-4-5-20250929 |
| `MAX_TOKENS` | 最大 tokens | 16000 |
| `THINKING_BUDGET` | Thinking 预算 | 10000 |

### Web UI 额外配置

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `API_HOST` | 后端监听地址 | 0.0.0.0 |
| `API_PORT` | 后端端口 | 8000 |
| `CORS_ORIGINS` | CORS 允许来源 | localhost:5173,localhost:3000 |

## CLI 命令

```bash
# 交互式模式
uv run langchain-skills --interactive

# 单次执行
uv run langchain-skills "列出当前目录"

# 查看发现的 Skills
uv run langchain-skills --list-skills

# 查看 System Prompt
uv run langchain-skills --show-prompt
```

## 开发

### 后端开发

```bash
# 启动后端（带热重载）
uv run uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000

# 运行测试
uv run python -m pytest tests/ -v
```

### 前端开发

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器（已配置代理到 localhost:8000）
npm run dev

# 构建
npm run build
```

## 参考文档

- [docs/skill_introduce.md](./docs/skill_introduce.md) - Skills 详细介绍
- [docs/langchain_agent_skill.md](./docs/langchain_agent_skill.md) - LangChain 实现说明

## License

MIT
