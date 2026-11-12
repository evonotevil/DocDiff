# 第 5 章 组件 · 试写三节（格式确认用）

每节固定六块：**用途 · 尺寸 · 变体 · 状态 · 可以 / 不可以 · 对照**。数值只写 token 名，括号里的像素仅供阅读。
“对照”写 Figma 组件名、代码里的名字和本节核对时发现的不一致（不一致在 5.0 定稿前要么改 Figma、要么改代码，结论记 ISSUES-2.0）。

---

## Button 按钮

**用途**　执行一个动作。外壳里唯一带立体底边的控件。只放在外壳上，不放在纸面里。

**尺寸**

| 尺寸 | 高 | 圆角 | 左右内边距 | 字 | 底边 | 用在 |
|---|---|---|---|---|---|---|
| L | `control-l`（48） | `radius-l` | `space-6`（24） | `fs-15` / 800 | 4 | 首页「比较」、弹窗主按钮 |
| M | `control-m`（36） | `radius-l` | `space-4`（16） | `fs-15` / 800 | 4 | 工具栏、审阅栏、弹窗次按钮（默认） |
| S | `control-s`（30） | `radius-m` | `space-3`（12） | `fs-13` / 800 | 3 | 行内、卡片标题行、设置 |

图标 20，在文字左侧，间距 `space-1-5`；有快捷键时 KeyCap 跟在文字后。只有图标时宽 = 高（方形）。

**变体**

| 变体 | 底 | 边 / 底边 | 字 | 用于 |
|---|---|---|---|---|
| Green | `feather` | `feather-lip` | `on-solid` | 前进、接受、导出。**一屏最多一个** |
| Red | `cardinal` | `cardinal-lip` | `on-solid` | 拒绝（只在审阅栏、确认弹窗） |
| Yellow | `bee` | `bee-lip` | `title` | 待议（只在审阅栏） |
| Outline | `surface` | `swan` | `eel` | 其余所有动作 |
| Outline Blue | `surface` | `swan` | `macaw-ink` | 选择 / 打开文件 |
| Plain | 透明 | 无 | `text-2` | 低频操作：恢复默认、取消、行尾小操作 |

**状态**　默认 · 悬停（提亮 4%；Outline / Plain 换 `hover` 底） · 按下（底边 4→2、下沉 2；S 为 3→2、下沉 1） · 焦点（全局焦点框，3px `macaw`） · 禁用（`swan` 底、`hare` 字、无立体底边，不可点）。时长 `dur-press`。

**可以**
- 按钮文字写动作（「生成审阅稿」），2–6 个字；英文句首大写。
- 危险动作用 Outline + `cardinal-ink` 字，执行前走确认弹窗。

**不可以**
- 不做 28 或其他高度；不做胶囊圆角；不加阴影代替底边。
- 同一屏不出现两个 Green；Red / Yellow 不离开审阅场景。
- 不用颜色表达“推荐”（推荐选项写在文字里）。

**对照**
- Figma：`Button`（Size L/M/S × Style 6 种，属性 Label、Show Icon、Icon、Show Key）。
- 代码：没有 React 组件，写 class：`.btn`（M）、`.big`（L）、`.sm`（S）；`.primary` = Green、`.red`、`.hold` = Yellow、`.blue` = Outline Blue、`.plain`、`.danger-outline`、`.icon`、`.block`。
- 核对发现：
  1. L 的左右内边距：Figma 24，代码 `space-8`（32）。
  2. 禁用：Figma 是 `swan` 底 + `hare` 字；代码只有 Green 这样做，其余用 `opacity: .55`。
  3. Plain、危险描边（`.danger-outline`）代码里有，Figma 没有对应变体。
  4. class 名和 Figma 变体名不一致（`primary` / Green、`hold` / Yellow、`big` / L）。

---

## NameField 文件名规则输入框（含 NameTag）

**用途**　编辑审阅稿、定稿的文件名规则：文字和标签（日期、对方文件名、版本号、审阅人）混排在一个框里。只用在 设置 · 审阅稿与定稿。

**尺寸**
- 框：最小高 `control-l`（48），圆角 `radius-m`，左右 `space-3`，边 2；标签与文字间距 2；内容超长自动换行。
- 标签 NameTag：高 28，圆角 `radius-s`，左 `space-3`、右 `space-1`；字 `fs-13` / 800；日期标签多一个 12 的下拉箭头；× 视觉 20、点击区补到 24。
- 文字：`fs-15` / 400，宽度按实际字宽；空文字位 6，开头结尾 2。
- 插入线：宽 2，高 = 文字行高 − 4，`macaw`。

**变体**　NameTag：Plain（对方文件名、版本号、审阅人）· Date（点开选格式 `20261030` / `2026-10-30`）。

**状态**
- 框：默认（`swan` 边）· 聚焦（`macaw` 边，下方出现「插入」按钮行）· 日期展开（下方出现日期格式 Seg）· 空（灰字写出默认规则）· 拖动中（`macaw` 边，指针为抓手）。
- 标签：默认（`macaw-tint` 底、`macaw-ink` 字）· 选中（加 2px `macaw` 描边）· 拖起（跟手，`shade` 投影 + `macaw` 描边；原位置 35% 透明）。

**可以**
- 标签拖动换位置；「插入」按钮拖进框里；Alt+← / → 移动；Esc 取消拖动。
- 删空等于用默认规则，旁边出现「恢复默认」（Plain S）。
- 下方实时预览：TypeBadge + 生成的文件名。

**不可以**
- 不自动补分隔符；不把标签变成纯文字。
- 标签只用 `macaw` 一族颜色，不随标签种类换色。

**对照**
- Figma：`NameField`（State 5 种）、`NameTag`（Kind Plain/Date × State Default/Selected/Dragging）。
- 代码：`NameEditor`（components/NameEditor.tsx）一个组件包两者；`.name-box`、`.name-tag`、`.name-ins`、`.name-pre`、`.name-drop`。
- 核对发现：
  1. 标签左内边距：Figma 10，代码 `space-3`（12）。（10 不在间距刻度上，按刻度应改 Figma）
  2. Figma 框高固定 48；代码是最小 48、内容多时换行长高。Figma 缺一个“换行”的示例。
  3. Figma 没有 Date 的拖起态（只有 Plain）。

---

## ReviewBar 审阅栏

**用途**　修订审阅里对当前这一处做决定的唯一入口。浮在纸面下方，跟着“当前这一处”走。

**尺寸**　圆角 `radius-float`（18）；内边距 上下 `space-3`、左 `space-4`、右 `space-3`；边 2 `swan` + `shadow-float`；列间距 `space-4`、行间距 `space-3`；三列：编号圆 · 信息 · 按钮。

**结构**
1. 编号圆（DiffBadge，22）。
2. 信息：位置行（条款 · 类型 · 第 n / N 处，`fs-12` / 800 `text-2`，留意项带黄色 ⚠）· 差异摘录（`fs-15` / 700，墨色字 + 文中高亮 + 线型，和纸面一致）· 备注（TextInput S，可选，写进 Word 批注，右侧 KeyCap N）。
3. 按钮：拒绝（Red M，R）· 待议（Yellow M，H）· 接受（Green M，A）。
4. 可选一行：批注提示（附近有批注时，`side` 底一行，可点开）。

**状态**

| 状态 | 底 | 边 | 编号圆 |
|---|---|---|---|
| 未决定 | `surface` | `swan` | 差异色编号 |
| 已接受 | `diff-ins-bg` | `feather-lip` | ✓ |
| 待议 | `bee-tint` | `bee-lip` | ? |
| 已拒绝 | `surface` | `swan` | ✕ |

做出决定后整条变色，`dur-advance`（220ms）后跳到下一处；过半时提示一次「过半了！还剩 n 处」。

**可以**
- 快捷键 A / R / H / N / U，按钮上标 KeyCap。
- 窄窗口时备注收进一行，按钮不缩成图标。

**不可以**
- 不在审阅栏以外的地方放接受 / 拒绝按钮（批量操作除外，走确认弹窗）。
- 不加第四个决定按钮；按钮不用 S。

**对照**
- Figma：`ReviewBar`（State Default / Accepted / Hold，属性 Show Note）。
- 代码：App.tsx 内联，`.review-bar`、`.rb-info` / `.rb-where` / `.rb-diff` / `.rb-note` / `.rb-acts` / `.rb-hint` / `.rb-cm`。
- 核对发现：
  1. 已拒绝：Figma 说明写“保持白底”；代码 `.fb-r` 把边换成 `cardinal-lip`。
  2. Figma 没有 Rejected 变体，也没有“批注提示”那一行（`.rb-cm`）和“回滚提示”（`.rb-hint`）。
  3. 审阅栏没有独立组件，内联在 App.tsx。
