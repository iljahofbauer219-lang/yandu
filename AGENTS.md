# 砚都跨境 AI 开发规范（AGENTS.md）

## 功能页「开发规则」强制先读约定

主帐号可在应用顶栏「设置」右侧的「开发规则」按钮查看与修改各功能页的流程框架规则。规则真值源保存在仓库 `docs/dev-rules/<pageKey>.md`（前端入口映射定义在 `src/shared/devRules.ts`）。

1. **修改任何已配置功能页相关代码前（含渲染层、主进程、共享规则模块），必须先完整读取该页对应的 `docs/dev-rules/*.md` 文件**，并在实现与自检中严格遵守其中的流程、事实源、门禁与禁止事项，不得凭通用习惯偏离本页既定规则。
2. 若用户的新指令与本页开发规则冲突，先向用户确认是要「本次特例」还是「修改规则本身」；确认修改规则时同步更新对应的 `docs/dev-rules/*.md` 文件（不要只改代码不改规则文件）。
3. 新增页面规则时：在 `src/shared/devRules.ts` 的 `DEV_RULE_REGISTRY` 注册 pageKey 与 `.md` 文件名、补充 `resolveDevRuleKey` 映射，并在下表登记；同时把规则真值文件 `docs/dev-rules/<pageKey>.md` 一并提交版本库（提交需用户口令）。

### 页面规则映射表

| pageKey | 页面定位 | 规则文件 |
| --- | --- | --- |
| `ebay-title` | AI跨境（eBay平台，`page='ebay'`）→ AI优化（`activeTab='optimize'`）→ 标题优化（`optimizeMode='title'`） | `docs/dev-rules/ebay-title.md` |

## 常用校验命令

- 双类型检查：`npx tsc --noEmit && npx tsc -p tsconfig.main.json --noEmit`
- 测试：`npx vitest run`（守卫测试含源码字面串断言，改动 App.tsx 被守表达式时先查相关测试）
- 提交、推送、热更同步（`hot:sync`）与重启均须用户明确口令，不随「执行」自动执行。
