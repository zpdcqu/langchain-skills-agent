# B站视频脚本：Skills 原理深度解析 + Agent 实战

## 视频信息
- **平台**: B站
- **时长**: ~9分钟
- **风格**: 快节奏技术干货
- **差异化**: 其他博主只讲"怎么用"，我们讲"为什么"和"底层原理"

---

## 【开场 Hook】30秒

> [画面：快速切换各种 Skills 教程封面]

Claude Code 最近加了个新功能叫 Skills，官方说它能让 AI 变成专家。

> [画面：刷教程的动作]

但我看了十几个教程，全都在教你怎么用。

> [画面：思考表情 + 问号特效]

有没有人想过：它到底是怎么实现的？

> [画面：切到代码界面]

今天我不光要告诉你原理，还要带你从零写一个能加载 Skills 的 Agent。

看到最后，一键三连，我把完整源码发给你。

---

## 【Part 1: 30秒搞懂 Skills】

> [画面：简洁的图示]

Skills 是什么？一句话：让 AI 变成专家的"能力包"。

> [画面：展示官方 Skills 列表]

Anthropic 官方给了 4 个：
- PowerPoint：做 PPT
- Excel：处理表格
- Word：写文档
- PDF：生成报告

> [画面：对比图]

和普通 Prompt 的区别？

Prompt 是一次性指令，Skills 是可复用的专家知识。

用一次教会 AI，永远不用重复。

---

## 【Part 2: 核心原理 - 三层加载】3分钟

> [画面：三层架构图，逐层展开动画]

Skills 最核心的设计叫「三层加载」。这是 Anthropic 的精髓

### Level 1：启动时

> [Level 1 动画展开]

AI 启动的时候，只加载每个 Skill 的「名字」和「简介」。每个 Skill 大概 100 个 token。 注入到系统System Prompt中

> [画面：代码片段 - YAML frontmatter]

```yaml
---
name: news-extractor
description: 提取公众号文章内容
---
```

你装 100 个 Skills？启动成本也才 1 万 token。这就是为什么 Skills 可以无限扩展。

### Level 2：触发时

> [Level 2 动画展开]

当你的请求匹配某个 Skill，AI 自己决定：我要调用 `load_skill()`。

> [画面：代码片段 - load_skill 返回内容]

这时候才加载完整的使用指南。大概 5000 token，包含详细的操作步骤。

### Level 3：执行时

> [Level 3 动画展开]

最骚的来了。Skill 里可以带脚本，比如 Python 文件。

> [画面：subprocess.run 代码]

AI 用 bash 执行脚本，但脚本代码本身永远不会进入对话！

只有执行结果返回给 AI。100KB 的脚本，对话里可能只有几行输出。

### 总结

> [画面：总结图]

三层加载 = 启动时轻量 + 按需加载 + 代码隔离

这就是 Skills 能无限扩展的秘密。

---

## 【Part 3: 代码实战】3分钟

> [画面：IDE 界面]

原理讲完了，我们看代码。我用 LangChain 1.0 实现了一个完整的 Skills Agent。

> [画面：项目结构]

```
skills-agent-proto/
├── skill_loader.py   # 三层加载核心
├── tools.py          # 工具定义
├── agent.py          # Agent 主体
└── cli.py            # 命令行
```

### SkillLoader 类 - 三层加载的核心

> [画面：skill_loader.py 核心代码]

`scan_skills()` - 扫描所有 SKILL.md，提取元数据

> [高亮代码：正则匹配 YAML frontmatter]

`load_skill()` - 读取完整指令

> [高亮代码：返回 SKILL.md body]

`build_system_prompt()` - 注入到 system prompt

### Tools - LangChain 的 @tool 装饰器

> [画面：tools.py]

`load_skill` 工具 - 第二层的入口

`bash` 工具 - 第三层，`subprocess.run()`

> [高亮：capture_output=True，只返回输出]

### 终端演示

> [画面：终端演示]

跑起来看看效果：

```bash
# 查看发现的 Skills
uv run langchain-skills --list-skills

# 查看注入的 System Prompt（第一层）
uv run langchain-skills --show-prompt

# 实际使用
uv run langchain-skills "提取这篇文章"
```

> [画面：实际运行效果，看到 thinking + tool_call + 结果]

---

## 【Part 4: 接口点AI 植入】1分钟

> [画面：代码运行中]

好，到这里你可能想自己跑一下。Claude API 在国内不太好直接用，所以推荐一个中转站：jiekou.ai。

国内直连，不需要魔法，充多少到账多少，Claude 模型还有 9 折。 我最近做Agent项目需要用到claude API都是用他们家，非常稳定～

> [画面：注册页面]

**第一步：注册**

点击评论区置顶链接注册，绑定邀请码可以领 3 美金试用券。

> [画面：后台创建 API Key]

**第二步：创建 API Key**

注册完进入后台，创建一个 API Key，复制保存。

> [画面：.env 配置文件]

**第三步：配置项目**

打开项目的 `.env` 文件，填入两行配置：

```
ANTHROPIC_AUTH_TOKEN=你的token
ANTHROPIC_BASE_URL=https://api.jiekou.ai/anthropic
```

> [画面：终端运行]

然后直接跑：

```bash
uv run langchain-skills "提取这篇文章"
```

搞定。

---

## 【Part 5: 总结 + 引流】1分钟

> [画面：回顾总结图]

快速回顾：
1. Skills = 可复用的 AI 能力包
2. 三层加载 = 元数据 → 指令 → 脚本执行
3. 核心哲学：让 AI 成为真正的智能体
4. 脚本代码永不进入上下文

> [画面：GitHub 页面 / 代码截图]

这个项目的完整源码，一键三连后私信我，我发给你。




---

## 时长分配

| 章节 | 时长 | 内容 |
|------|------|------|
| Hook | 30s | 反差开场 + 价值承诺 |
| Part 1 | 30s | Skills 是什么 |
| Part 2 | 3min | 三层加载原理 |
| Part 3 | 3min | 代码实战演示 |
| Part 4 | 1min | 接口点AI 植入 |
| Part 5 | 1min | 总结 + 引流 |
| **总计** | **~9min** | |

---

## 需要准备的素材

### 视觉素材
1. 三层加载架构图 - 动画版，逐层展开
2. 代码高亮截图
3. 终端录屏 - CLI 运行效果
4. SKILL.md 格式示例

### 文案素材
1. 评论区置顶：接口点AI 链接
2. 私信自动回复：代码获取说明
