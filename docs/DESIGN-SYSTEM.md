# DocDiff 设计系统 · 怎么运作

规范内容见 `docs/design-standard.md`（当前 5.1）。这份文件只讲这套系统怎么维护：东西放在哪、怎么保持同步、怎么改、怎么查。

## 1 四层各放在哪

| 层 | 内容 | 唯一来源 | 其它地方 |
|---|---|---|---|
| 原则与品牌 | 定位、原则、语气、对对、庆祝时刻 | `design-standard.md` 第 1、7、8 章 | Figma「规范 Guidelines」「品牌 Brand」 |
| 基础 | 颜色（浅 / 深）、间距、圆角、尺寸、时长、文字样式 | `docs/design-tokens.json` | 代码：`styles.css` 顶部，由 `npm run tokens` 生成；Figma：变量（Color 两种模式、Spacing、Radius、Size、Duration） |
| 组件与模式 | 78 个组件、状态、用法 | `design-standard.md` 第 5、6 章 | Figma「组件 Components」：组件、「用法 · 这样用 / 别这样用」、「设计 ↔ 代码对照」；代码：`renderer/src/components` |
| 运作 | 同步、版本、贡献、统计 | 本文件 | `docs/DESIGN-CODE-MAP.md`、`docs/figma-variables.json` |

文字规范和 Figma 不一致时，以 `design-standard.md` 为准，并同时改 Figma。

## 2 同步：保证三边一致

| 检查 | 命令 | 查什么 |
|---|---|---|
| token → CSS | `npm run tokens:check` | `styles.css` 顶部的变量和 `design-tokens.json` 一致 |
| 代码不写死数值 | `node scripts/check-tokens-usage.mjs` | 颜色、间距、控件高度、时长只用变量 |
| 不用系统原生控件 | `node scripts/check-native-controls.mjs` | 表单控件都走组件 |
| 英文文案 | `node scripts/check-en.mjs` | 每条中文都有英文 |
| **Figma 变量 ↔ token**（2.0.2 新增） | `npm run tokens:figma` | `docs/figma-variables.json`（Figma 快照）和 `design-tokens.json` 的名字、浅色 / 深色值、数值完全一致 |

**改了 Figma 变量以后：** 重新导出快照：在 Figma 插件环境里运行 `scripts/figma-export-variables.js`（Claude 用 Figma 连接器就能跑），把返回的 JSON 存成 `docs/figma-variables.json`，再跑 `npm run tokens:figma`。

**改了 token 以后：** 先改 `design-tokens.json`，跑 `npm run tokens`，再在 Figma 里改对应变量，最后重新导出快照。三步做完 `tokens:figma` 才会通过。

**组件和代码：** `docs/DESIGN-CODE-MAP.md` 记着每个 Figma 组件对应的代码文件和类名。Figma 组件说明的最后一行也写了「代码：…」。改组件时两边一起改，表也一起改。没有用 Figma Code Connect（需要 Organization 或 Enterprise 方案）。

## 3 版本

- 设计系统有自己的版本号，写在 `design-standard.md` 开头和第 10 章，Figma 封面同步。
- 规则或组件有增删改：次版本 +1（5.0 → 5.1）。只是修正说明、补示例：不升版本，在第 10 章当前版本下追加一句。
- 每个 DocDiff 版本发布前，第 10 章要写清这一版设计系统改了什么。

## 4 贡献规则：新增、评审、停用

DocDiff 现在是一个人维护、Claude 协助，所以流程很短，但每一步都不跳。

1. **提出。** 先看能不能用现有组件加变体解决。不能，才新增组件。
2. **出方案。** 在 Figma 建方案页「方案 · 版本号 · 主题（待确认）」，每条写现状 / 改后对照，用组件库实例拼，不用截图。
3. **评审。** 逐条确认（弹窗问「采用 / 不改」）。确认后方案页标「已确认，待实施」。
4. **实施。** 代码、Figma 组件、规范文字、对照表一起改；跑第 2 节全部检查和测试。新组件必须有：说明、所有状态变体、「代码：」一行、至少一条「这样用 / 别这样用」。
5. **归档。** 发布后方案页标「已上线 x.y.z」，移到「归档」分隔页之后，合并成一个版本一页。
6. **停用。** 组件不再用：说明第一行写「已停用（版本）：改用 …」，从对照表标「停用」，下一个次版本从组件页移到「归档 · 停用组件」。不直接删，避免旧设计稿断链。

## 5 统计

每次发版前在 Figma 里统计一次（让 Claude 用连接器跑）：
- 每个组件有多少实例（设计稿里用得多的先保证质量）。
- 从没被用过的组件（考虑停用或补示例）。
- 被拆开的组件：名字和组件一样、却是普通框的图层（说明有人“魔改”了）。

2.0.2 的结果：
- 用得最多：Button 398、IconButton 273、TypeBadge 215、Row 118、NavItem 92。
- 没被任何设计稿用到的组件有 26 个（Modal、Popover、Tabs、FindBar、DemoDialog、对对的几个卡片等）。大多是因为它们只出现在组件页和规范图示里；ContextMenu 是唯一一个代码里也没有实现的。
- 被拆开的：结果页主组件里的 SectionHeader、Paper 是普通框，不是实例。

## 6 已知差距（留给后续版本）

- 状态变体：2.0.2 补了 Button（M 号）、IconButton、Switch、MenuItem、Seg、FilterChip、FileChip、ModuleCard、DropZone、VersionRow 的悬停 / 按下 / 焦点 / 禁用 / 编辑；L、S 号按钮和其它组件还没补齐。
- 「这样用 / 别这样用」先做了 10 条，覆盖最容易用错的组件；其余组件按需补。
- ContextMenu 只有设计稿；要么实现，要么停用。
- 结果页主组件里拆开的 SectionHeader、Paper 改回实例。
