# 规范 5.0 · 组件逐个核对记录（Figma 和代码）

> 5.0 草稿。按组推进，本文件逐组追加。格式见 PLAN-2.0「组件对齐的处理规则」。
> 标「待选」的等用户在 Figma「方案 · 2.0 · 规范 5.0」页选完再定稿。

## 5.1 按钮与输入

### Button 按钮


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

**状态**　默认 · 悬停（提亮 4%；Outline / Plain 换 `hover` 底） · 按下（底边 4→2、下沉 2；S 为 3→2、下沉 1） · 焦点（全局焦点框，3px `macaw`） · 禁用（所有变体统一：`swan` 底、`hare` 字、无立体底边；Plain 只换 `hare` 字）。时长 `dur-press`。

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
  1. L 的左右内边距：Figma 24，代码 32 → **已改代码为 `space-6`**。
  2. 禁用：Figma 灰底灰字，代码其余按钮只变淡 → Q2 选 Figma，**已改代码**。
  3. Plain、Danger 代码有、Figma 没有 → **已补进 Figma**（Style=Plain / Danger）。
  4. class 名和 Figma 变体名不一致（`primary` / Green、`hold` / Yellow、`big` / L）。

### IconButton 图标按钮

**用途**　只有图标的操作：工具栏、区块标题右侧、收起侧栏。
**尺寸**　M `control-m`（36，工具栏）· S `control-s`（30，区块标题、行尾）；圆角 `radius-m`；图标 20；无边框。
**状态**　默认（透明底、`wolf` 图标）· 悬停（`hover` 底、`eel` 图标）· 焦点（全局焦点框）。
**可以**　必须有悬停提示（名称，有快捷键时「名称 · 快捷键」）和 `aria-label`。
**不可以**　不加边框和底边；不用彩色图标（模式图标除外）。
**对照**　Figma `IconButton`（Size M/S × State Default/Hover）；代码 `.ibtn`（`.sm`），另有 `.btn.plain.icon` 5 处是第二种写法（视觉相同，代码合并另记）。

### Switch 开关

**用途**　立刻生效的开关（设置、画布工具栏的“只看有变化的段落 / 行”）。勾上后一起生效的用 Checkbox。画布区块标题右侧的显示开关写法：Switch S + `fs-13` / 800 `text-2` 文字。
**尺寸**　M 44×26（设置）· S 36×22（画布工具栏，点击区补到 24 以上）；圆钮 20 / 16，`on-solid`，`shade` 投影。
**状态**　关（`swan` 底）· 开（`macaw` 底，圆钮右移）· 禁用（整体 40% 不透明）· 焦点。过渡 `dur-advance`。
**可以**　开关旁边的文字写“开了会怎样”，不写“开 / 关”。
**不可以**　不用绿色表示开；不在弹窗里用开关代替“确定后生效”的选项。
**对照**　Figma `Switch`（Size × On × State Default/Disabled）；代码 `Switch`（ui.tsx）、`.switch`。核对：禁用态 Figma 原来没有 → **已补进 Figma**。

### Seg 分段选择

**用途**　2–3 个互斥选项、立刻生效（外观浅色 / 深色、日期格式、图像的显示方式）。
**尺寸**　高 `control-m`（36）、圆角 `radius-m`、边 2 `swan`、内边距 2；选项高 28、左右 `space-3`、`fs-13` / 800。（Q1 已选：按 App）
**状态**　选中项 `surface` 底 + 2 `swan` 底影、`macaw-ink` 字；未选中 `text-2`，悬停 `text`。
**可以**　选项文字 2–6 个字；可以铺满（`.full`）。
**不可以**　超过 3 个选项改用 Select。
**对照**　Figma `Seg`；代码 `Seg`（ui.tsx）、`.seg`。核对：高度、字号、选中字色两边不同 → Q1 选 App，**已改 Figma**。

### Select 下拉选择 / SelectOption 选项

**用途**　4 个以上选项，或选项文字较长（往来稿「换个比较」、图像缩放、OCR 识别语言、比较设置灵敏度）。展开是无标题 Popover，在触发器下方 `space-2`，宽 = 触发器宽、最少 160，放不下翻到上方；上下各留 `space-2`。
**尺寸**　M `control-m`（弹窗、设置，字 `fs-15` / 700）· S `control-s`（工具栏、弹出层，字 `fs-13` / 800）；左右 `space-3`；圆角 `radius-m`；边 2；箭头 16。选项行高 40，左右 `space-3`，选中打 16 的勾。
**状态**　默认（`swan` 边）· 悬停（`hover` 底）· 展开（`macaw` 边、箭头朝上）· 禁用（`side` 底、`hare` 字）。选项：默认 · 悬停（`hover` 底）· 选中（`macaw-ink` 字 + 勾）。选项有 Text 和 Version（往来稿版本号 + 名称）两种。
**键盘与读屏**　聚焦后空格 / 回车 / ↓ 打开，↑ ↓ 移动，回车选中，Esc 关闭并回到触发器，输入首字母跳到对应项；读屏是 combobox + listbox。
**不可以**　不用系统原生下拉。
**对照**　Figma `Select`、`SelectOption`；代码 `Select`（Form.tsx）、`.sel-t` / `.sel-opt`。核对：右内边距 Figma 12、代码 8 → **已改代码**。

### TextInput 输入框 / NumberInput / Textarea

**用途**　单行文字（设置、导出、审阅人、审阅栏备注、模板名称）、页码范围、多行粘贴。
**标签与说明**　标签在上方 `fs-13` / 800 `text-2`（间距 `space-2`）；说明在下方 `fs-12` / 400（间距 `space-1`）；右侧可放 KeyCap 或清除按钮。NumberInput 没有上下箭头，↑ ↓ 加减 1，超出范围变红并说明。
**尺寸**　TextInput L `control-l`（左右 `space-4`）· M `control-m`（`space-3`，默认）· S `control-s`（`space-3`，字 `fs-13`）；圆角 `radius-m`；边 2；字 400。NumberInput 宽 72、居中、等宽数字。Textarea 最小高 160、上下 `space-3` 左右 `space-4`、可竖向拉伸。
**状态**　默认（`swan` 边，占位 `hare`）· 悬停（`hare` 边）· 聚焦（`macaw` 边，不另加焦点框）· 出错（`cardinal` 边，下方 `fs-12` / 700 `cardinal-ink` 一行说明）· 禁用（`side` 底、`hare` 字）。
**不可以**　不用系统原生 number 输入的上下箭头；出错只靠红边、不写原因。
**对照**　Figma `TextInput`、`NumberInput`、`Textarea`；代码 `TextInput` / `NumberInput` / `Textarea`（Form.tsx）、`.tin`（`.l` `.s` `.num` `.area`）。核对：NumberInput 左右 Figma 12、代码 8 → **已改代码**；Textarea 最小高 Figma 画的是 120 的示例，按代码 160 写进规范（粘贴文字需要更大的框），Figma 示例改为 160。

### NameField 文件名规则输入框（含 NameTag）
**用途**　编辑审阅稿、定稿的文件名规则：文字和标签（日期、对方文件名、版本号、审阅人）混排在一个框里。只用在 设置 · 审阅稿与定稿。

**尺寸**
- 框：最小高 `control-l`（48），圆角 `radius-m`，左右 `space-3`，边 2；标签与文字间距 2；内容超长自动换行。
- 标签 NameTag：高 28，圆角 `radius-s`，左 `space-3`、右 `space-1`；字 `fs-13` / 800；日期标签多一个 12 的下拉箭头；× 视觉 20、点击区补到 24。
- 文字：`fs-15` / 400，宽度按实际字宽；空文字位 6，开头结尾 2。
- 插入线：宽 2，高 = 文字行高 − 4，`macaw`。

**变体**　NameTag：Plain（对方文件名、版本号、审阅人）· Date（点开选格式 `20261030` / `2026-10-30`）。

**状态**
- 框：默认（`swan` 边）· 聚焦（`macaw` 边，下方出现「插入」按钮行）· 日期展开（下方出现日期格式 Seg）· 空（灰字写出默认规则）· 拖动中（`macaw` 边，指针为抓手）。
- 标签：默认（`macaw-tint` 底、`macaw-ink` 字）· 选中（加 2px `macaw` 描边）· 拖起（按住移动 4px 才拖起；跟手，`shade` 投影 + `macaw` 描边；原位置 35% 透明；落点只出现在两个标签之间或文字的字与字之间）。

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
  1. 标签左内边距：Figma 10 不在刻度 → **已改 Figma 为 12**（和代码一致）。
  2. Figma 框高固定 48；代码是最小 48、内容多时换行长高。Figma 缺一个“换行”的示例。
  3. Figma 没有 Date 的拖起态（只有 Plain）。

### Checkbox 复选框

**用途**　勾上后一起生效的选项（导出选项、批量操作的确认）。
**尺寸**　框 20、`radius-xs`、边 2；勾 14；文字在右 `space-3`、`fs-15` / 700；整行可点，点击区至少 24 高。
**状态**　默认（`swan` 边）· 悬停（`hare` 边）· 选中（`macaw` 底 + `macaw-lip` 4 底边 + `on-solid` 勾）· 焦点（焦点框画在框上）· 禁用（`side` 底、`hare` 字、400）· 选中且禁用（`hare` 底）。
**读屏**　checkbox。
**不可以**　立即生效的设置不用 Checkbox（用 Switch）；不用 `accent-color` 给系统控件染色。
**对照**　Figma `Checkbox`（6 种状态）；代码 `Checkbox`（Form.tsx）、`.cbx`。核对：一致。

### Slider 滑块

**用途**　连续值（图像「淡化」）。值写在旁边的文字里，不画气泡。
**尺寸**　高 24；轨道 8、圆角 `radius-pill`，已填部分 `macaw`、其余 `swan`；滑块 24、`surface` 底、2 `swan` 边、3 `swan` 底影。
**状态**　默认 · 拖动中（滑块 `macaw` 边）· 焦点 · 禁用（已填部分 `hare`）。
**键盘与读屏**　← → 每次 5%，Home / End 到两端；读屏是 slider，`aria-valuetext` 写“淡化 50%”。
**对照**　Figma `Slider`；代码 `Slider`（Form.tsx）、`.sld`。核对：拖动中的蓝边代码没有 → **已改代码**。（图像比较里的左右拉杆 `.slider-handle` 是另一个东西，归第 6 组。）

### OptionCard 单选卡片

**用途**　2–4 个互斥选项、每项需要一句说明（导出格式）。
**尺寸**　左右 `space-4`、上下 `space-3`；圆角 `radius-l`；边 2；单选圈 20（未选 2 `hare` 边，选中 6 `macaw` 边）；标题 `fs-15` / 800 `eel`，说明 `fs-13` `text-2`。
**状态**　默认 · 悬停（`hover` 底）· 选中（`macaw` 边、`macaw-tint` 底）。四边都是 2，不带立体底边（只有按钮带）。（Q3 已选：按 Figma，**已改代码**）
**对照**　Figma `OptionCard`；代码 `OptionCard`（Form.tsx）、`.opt-card`。

### KeyCap 键帽

**用途**　标出快捷键。
**变体**　InButton：跟在按钮文字后，高 18、`radius-xs`、2 当前文字色描边、75% 不透明、`fs-12` / 800。Standalone：快捷键速查表、设置 · 快捷键，22×22、`radius-s`、2 `swan` 边 + 3 底边、`surface` 底、`text-2` 字。
**不可以**　悬停提示里不画键帽（写成「名称 · ⇧⌘S」文字）。
**对照**　Figma `KeyCap`（Context InButton / Standalone）；代码 `Kbd`（ui.tsx）、`.kbd`、`.rb-acts .btn .kbd`。核对：Standalone 代码有、Figma 没有 → **已补进 Figma**，`KeyCap` 改成带 Context 属性的组件集。

### InfoTip 说明 ⓘ

**用途**　说明文字超过一行时，第一行留在界面上，其余放进 ⓘ。
**尺寸**　图标 16 `wolf`，点击区 24×24，不跟旁边的字号变；气泡 `eel` 底、`surface` 字、`fs-13` / 700、`radius-m`、内边距 `space-3`、最宽 300。
**状态**　默认 · 展开（悬停或键盘聚焦时出现，离开即收）。
**可以**　用在设置的区块标题、字段标签、首页卡片说明后面。说明用 `aria-describedby` 关联。
**对照**　Figma `InfoTip`；代码 `Info`（ui.tsx）、`.qtip`。核对：一致。

## 5.2 行与列表

### Row 行

**用途**　侧栏和检查器共用的唯一列表单元（差异清单、批注列表、比较范围里的项）。
**尺寸**　高 `row-h`（40），圆角 `radius-m`，内容左右 `space-3`（12，含 2 的透明边），元素间距 `space-2`；文字 `fs-15` / 700 `eel` 单行省略；前置标记 22 编号圆或 24 图标；后置信息 `fs-13` / 700 `text-2` 或 16 图标。
**状态**　默认 · 悬停（`hover` 底，纸面对应处描边）· 选中（`surface` 底 + 2 `swan` 边 + 4 底边；一栏只有一行选中）· 焦点（焦点框画在行内侧，滚动区里不被裁掉）。点击：纸面滚到对应处并闪一次。
**不可以**　行里不嵌套第二个可点的东西（“…”菜单浮在行上方）；不做两行（两行的用 RecentRow）。
**对照**　Figma `Row`（State 4 种）；代码 `.drow`（ChangeList、批注列表）。核对：左右内边距 Figma 12、代码 10 → **已改代码**；Figma 元素间距 10 不在刻度 → **已改 Figma 为 8**。

### NavItem 导航项

**用途**　侧栏里的比较模式入口；结果页里唯一出现彩色图标的地方。
**尺寸**　同 Row：高 40、`radius-m`、左右 `space-2`；模式图标 24，与文字间距 `space-3`；右侧计数 `fs-13` / 800 `text-2` 等宽数字（修订审阅写「已审 / 全部」）。收起时只剩图标，宽 44，名称进悬停提示。
**模式色**　富文本 `macaw` · 纯文本 `wolf` · 修订审阅 `bee` · 图像 `feather` · OCR 文本 `beetle` · 文件详情 `fox`。
**状态**　默认 · 悬停（`hover` 底）· 选中（同 Row 选中）· 有提醒（右上角小红点）。
**对照**　Figma `NavItem`（Layout × State，属性 Show Count）；代码 `.nav-item`（App.tsx）。核对：右侧计数代码有、Figma 没有 → **已补进 Figma**。

### FilterChip 筛选片

**用途**　检查器里唯一的筛选入口，同时是差异概览的计数。一次只选一个。
**尺寸**　高 `chip-h`（28），全圆角，2 `swan` 边，无立体底边；左右 `space-3`，间距 `space-1-5`；名称 `fs-13` / 800，计数 900 等宽。
**变体**　All（无点）· Dot（8 差异色点）· Warn（14 ⚠ `bee-lip`，计数 `bee-ink`）· 批注（14 批注图标 `wolf`）。
**状态**　默认（`surface` 底）· 悬停（`hover` 底）· 选中（`macaw-tint` 底、`macaw-lip` 边、`macaw-ink` 字和计数）。
**不可以**　不把差异色铺满筛选片；不用黄色做“需要留意”的底。
**对照**　Figma `FilterChip`（Type × State）；代码 `FilterChips`（Panels.tsx）、`.fchip`。核对：左内边距 Figma 10 不在刻度 → **已改 Figma 为 12**；批注变体代码有、Figma 没有 → 归第 7 组（批注）一起补。

### SectionHeader 区块标题

**用途**　一块内容的名字。整个 App 只有这一种区块标题。
**尺寸**　Section：高 `row-h`（40）、左右 `space-4`、`fs-13` / 800 `text-2`；后面可跟 CountPill；右侧最多一个操作（IconButton S 或 Plain S 按钮）。Group（分组标题，检查器里的条款名）：高 24、左右 `space-3`（和下面行里的编号圆左边对齐）、`fs-12` / 800 `text-2`，滚动时吸顶，底色同所在平面。
**不可以**　标题前不放图标；计数不写在括号里；英文句首大写，不全大写、不加字距。
**对照**　Figma `SectionHeader`（Type Section / Group）；代码 `.sh`（侧栏、检查器）、`.grp`（分组）、`.home-sh`（首页卡片）、`.set-sh` + `SH`（设置），共 4 份写法 → 规范只认这一种，代码合并记 ISSUES-2.0 第 5 条。核对：Figma 说明里“英文全大写”与英文规则冲突 → **已改 Figma 说明**。分组标题缩进 Figma 16、代码 8 → Q5 选对齐 12，**两边都已改**。

### CountPill 计数胶囊

**尺寸**　高 `badge`（22），全圆角，左右 `space-2`，`swan` 底，`fs-12` / 900 `title` 等宽数字。筛选后写「8 / 19」。
**对照**　Figma `CountPill`；代码 `.cnt`。核对：Figma 左右 7 → **已改为 8**。

### FileRow 文件行

**用途**　弹窗、设置里展示“哪一个文件”：类型徽章 + 文件名（中间省略）+ 右侧可选一个文字操作。
**尺寸**　最小高 `control-l`（48）、`radius-m`、左右 `space-3`、间距 `space-3`；`side` 底；文件名 `fs-15` / 700 `eel`；操作 `fs-13` / 800 `macaw-ink`。拖文件进来时 2 `macaw` 外框。
**对照**　Figma `FileRow`（Action Off / On）；代码 `.file-row`（App、DraftChip、Thread 三处各写结构，样式一份）。核对：一致。

### RecentRow 最近比较行

**用途**　首页「最近比较」的一行。
**尺寸**　高 56、`radius-m`、左 `space-3` 右 `space-1`、间距 `space-3`。第一行名字 `fs-15` / 800 `eel`；第二行不同的部分 + 时间 `fs-13` / 700–800 `text-2`；右侧状态列固定 96（已审完 `feather-ink` ✓ / 进度条 40 + 数字 / 空）；最右“…” IconButton S。
**变体**　Shared（共同名字只写一次）· Negotiation（往来稿名，第二行 V1 → V3）· Pair（没有共同部分，写 A → B）。
**状态**　默认 · 悬停（`hover` 底）· 保存中（主体 60% 不透明）。
**对照**　Figma `RecentRow`（Kind × Status）；代码 `RecentRow`（Library.tsx）、`.recent-row`。核对：一致。旧的卡片式最近比较（`.recent`、`.recent-item`、`.mini-prog`）已不用 → **已删代码**。

### 模板 / 往来稿行

**用途**　首页「模板」「往来稿」卡片里的一行。和 RecentRow 同一家族，单行。
**尺寸**　最小高 `row-h`、左 `space-3` 右 `space-1`、间距 `space-2`；名字 `fs-15` / 800 `eel`，和 RecentRow 一致。（Q4 已选：统一，**已改代码**）
**对照**　Figma 没有单独组件；代码 `.lib-row`（Library、Thread、Demo、App 四处）。

### VersionRow 版本行

**用途**　往来稿的版本链、版本选择。
**尺寸**　高 `row-h`、`radius-m`、左右 `space-3`、间距 `space-2`；版本号 `fs-15` / 900 等宽（我方 `macaw-ink`、对方 `fox`）、我方 / 对方 `fs-12` / 800 `text-2`、文件名 `fs-15` / 700、右侧时间 `fs-12`。
**状态**　默认 · 悬停 · 当前（同 Row 选中）· 不可选。
**对照**　Figma `VersionRow`；代码 `.ver-row`、`VerOpt`。核对：我方版本号 Figma 用 `macaw`（白底约 2.4:1，低于 4.5:1），代码 `macaw-ink` → 对比度规则优先，**已改 Figma**；对方 `fox` 属于已登记的品牌例外。

## 5.3 标签与提示

### TypeBadge 文件类型徽章

**用途**　文件片、文件行、最近比较行里标出文件类型。永远不压缩。
**尺寸**　高 20、`radius-xs`、左右 `space-1-5`；`fs-12` / 900 `on-solid`，不加字距；最小宽 44，三种类型等宽，列表里文件名对齐。（Q7 已选：按 App，**已改 Figma**）
**变体**　docx `badge-docx` · pdf `badge-pdf` · txt `badge-txt`（浅色、深色同值，白字 ≥ 5:1）。
**对照**　Figma `TypeBadge`；代码 `TypeTag`（ui.tsx）、`.badge`。核对：代码有 0.4 字距、英文规则不加字距 → **已改代码**。

### DiffDot 差异色点 / DiffBadge 编号圆

**用途**　界面里差异色只出现在这两处（另有纸面标记）。
**尺寸**　色点 `dot`（8）圆形。编号圆 `badge`（22）、全圆角、`fs-12` / 900 等宽数字、2 的内底边（各自的 `-lip`）。
**变体**　del · ins（亮面必须带 `diff-ins-lip` 1.5 描边）· mod（删除 / 新增斜分，白字带 `shade-text` 字影）· fmt · move；审阅结论 ok ✓ `feather` · no ✕ `cardinal` · hold ? `bee`（字 `title`）。
**不可以**　差异色不做大面积底色、不做文字颜色（纸面墨色除外）。
**对照**　Figma `DiffDot`、`DiffBadge`；代码 `.fdot`、`.nb`。核对：删除 / 格式 / 移动 / 修改的编号圆代码没有内底边 → **已改代码**。

### Notice 提示条

**用途**　页面或弹窗里需要读的状态说明：信息、留意、出错、完成。
**尺寸**　`radius-l`、内边距 `space-3`、2 边；图标 18；标题 + 说明 `fs-13`，标题 700 用语气色、说明 `text-2`；右侧最多两个 S 按钮。（Q6 已选：标题和说明同为 13，按 App，**已改 Figma**）
**变体**　Info（`macaw-tint` / `notice-info-border` / `macaw-ink`）· Warn（`bee-tint` / `notice-warn-border` / `bee-ink`）· Err（`cardinal-tint` / `notice-err-border` / `cardinal-ink`）· Ok（`feather-tint` / `notice-ok-border` / `feather-ink`）。
**可以**　先说发生了什么，再给一个办法（按钮写动作）。
**不可以**　不用 Notice 代替弹窗做确认；同一处最多一条。
**对照**　Figma `Notice`（Tone 4 种）；代码 `Notice`（Panel.tsx）、`.nt`。核对：Figma 圆角 14、内边距 10 不在刻度 → **已改 Figma 为 16 / 12**。

### UndoToast 撤销提示

**用途**　批量操作、删除之后底部居中出现，可撤销。
**尺寸**　单行不换行、`radius-l`、`title` 底 `surface` 字、`shadow-toast`；左 `space-6`、其余 `space-2`；整条最宽 560；对象名最宽 240、中间省略；“撤销 U”`feather` 字和 × 永远完整显示。
**对照**　Figma `UndoToast`（Plain / WithName）；代码 `.toast.undo`。核对：Figma 左 20 不在刻度 → **已改 Figma 为 24**；最宽 560 代码没有 → **已改代码**。

### DraftChip 审阅稿片

**用途**　修订审阅工具栏里显示审阅稿状态（没开始时是 Outline Blue M 按钮「生成审阅稿」）。
**尺寸**　高 `control-m`、全圆角、左右 `space-3`、间距 `space-2`、`fs-13` / 800；8 状态点；窄窗口只留点（左右 `space-2`）。
**状态**　已写好 / Word 开着（`feather` 点）· 保存中（`macaw`）· 留意（`bee`）· 出错（`cardinal`）。正常时只写“审阅稿”，出问题才把状态写在片上。
**对照**　Figma `DraftChip`；代码 `DraftChip`（DraftChip.tsx）、`.draft-chip`。核对：Figma 右 10 → **已改为 12**。

### ProgressBar 进度条

**用途**　审阅进度（工具栏、完成页）。
**尺寸**　高 12、全圆角、`swan` 槽、`feather` 进度、顶部 3 `glint` 内高光；工具栏里宽随窗口 96–200，其他地方 220。
**对照**　Figma `ProgressBar`；代码 `.tb-prog`。另有“比较中”的加载条（`.progress`，`brand` 色、可无限滚动），不是这个组件，归第 6 组（比较页外壳）。

### UnsavedTag 未保存标记 / SaveWarning 保存警告

**UnsavedTag**　审阅栏位置信息末尾的小胶囊：全圆角、左右 `space-2`、`cardinal-tint` 底、`fs-12` / 900 `cardinal-ink`。保存恢复后消失。
**SaveWarning**　存不进本机时放在画布顶部，不打断操作：Warn 色的提示条（`radius-l`、内边距 `space-3`），先说没保存，再说数据在哪、怎么办，最后一行 `fs-12` `text-2` 写系统原因；右侧「重试保存」S。审阅结论的警告不能手动关，下一次保存成功后自动消失。
**对照**　Figma `UnsavedTag`、`SaveWarning`；代码 `.rb-unsaved`、`.persist-warn` / `.persist-err`。核对：UnsavedTag 字 11 不在字阶 → **已改 Figma 为 12**；SaveWarning 内边距 14 → **已改为 12**；最后一行用 `hare` 违反对比度规则 → **已改 Figma 为 `text-2`**（代码本来就是）。

### RangeLine 范围说明

**用途**　图像、OCR 只比了一部分页时，画布顶部一行说明。
**尺寸**　上下 `space-2`、左右 `space-4`、`fs-13` / 800。全部：`text-2`“比较了全部 n 页”；只比一段：`eel` + `bee-lip` 的 ⚠ + 「更改」（`macaw-ink`）。
**不可以**　不用整条黄色底。
**对照**　Figma `RangeLine`；代码 `RangeLine`（PageRangeGate.tsx）、`.range-line`。核对：一致。

## 5.4 浮层与弹窗

### Popover 弹出层 / PopoverOption

**用途**　低频设置和信息：比较设置、比较范围、文件详情、审阅稿状态。改动即时生效，没有“确定”。
**尺寸**　宽 300–360；`surface` 底、2 `swan` 边、`shadow-float`、`radius-float`（18）。标题行 上 `space-4` 左右 `space-4` 下 `space-2`、`fs-15` / 900 `title`，右侧最多一个文字操作。选项行最小高 `row-h`、上下 `space-1-5` 左右 `space-4`、名称 `fs-15` / 700 + 说明 `fs-13` / 700 `text-2`、右侧开关或链接。
**行为**　从触发按钮下方弹出（空间不够时向上），`dur-pop`，96% → 100%；Esc 或点外部关闭，焦点回到触发按钮。
**对照**　Figma `Popover`、`PopoverOption`；代码 `Popover`（Popover.tsx）、`.pop`、`.pop-h`、`.pop-b > .opt`。核对：一致。

### MenuItem 菜单项

**用途**　“…”菜单、文件片菜单里的一项。菜单是无标题的 Popover，上下各留 `space-2`。
**尺寸**　高 `row-h`、`radius-m`、左右缩进 `space-2`、内边距 `space-3`、间距 `space-2`；`fs-15` / 700 `eel`，图标 20 `wolf`。
**状态**　默认 · 悬停（`hover` 底）· Danger（`cardinal-ink` 字和图标，只用于会删掉东西的操作）。
**对照**　Figma `MenuItem`；代码 `MenuItem`（Popover.tsx）、`.menu-item`。核对：Figma 内边距、间距 10 不在刻度 → **已改 Figma 为 12 / 8**。

### FileChipMenu 文件片菜单 · VersionPopover 往来稿弹出层

**FileChipMenu**　点工具栏的文件片弹出的 Menu：换一个文件… / 存为往来稿。宽 260。
**VersionPopover**　往来稿弹出层，宽 380、内边距 `space-4`、间距 `space-3`：标题（`fs-15` / 900）· 版本链（VersionRow）· 比较过的（`fs-13` / 700 `text-2` 小标题 + 行）· 选版本（Select S + SelectOption Version）· 操作（Button S）。
**对照**　Figma `FileChipMenu`、`VersionPopover`；代码在 App.tsx、Thread.tsx 内联（`.ver-pop`）。核对：VersionPopover 标题 17 不在字阶 → **已改 Figma 为 15**。

### Modal 弹窗

**用途**　需要用户专门处理一件事时：确认、导出、粘贴、输入密码、模板比较、添加版本、内部批注确认、快捷键速查、演示。所有弹窗用同一个外壳拼，不另做。
**尺寸**　宽 440（默认）或 720（Wide）；`surface` 底、2 `swan` 边、`shadow-modal`、`radius-xl`（20）；背后 `scrim-strong`。标题行 上 `space-4` 右 `space-4` 下 `space-2` 左 `space-6`，标题 `fs-22` / 900 `title`，可带 ModalHeader 的 36 静态对对（关掉“让对对出来走走”时不显示），右侧 × IconButton。内容 左右 `space-6`、上 `space-1` 下 `space-4`，说明文字 `text-2`。按钮行 2 `swan` 上边线、上 `space-3` 下 `space-4` 左右 `space-6`、右对齐、按钮 M、间距 `space-2`，主操作在最右。
**行为**　Esc 等于取消；焦点锁在弹窗内，关闭后回到触发处。
**不可以**　弹窗里不再弹弹窗；不用弹窗显示只需要读的信息（用 Notice 或 Popover）。
**对照**　Figma `Modal`（Width Default / Wide，**5.0 新增**）、`ModalHeader`；代码 `Modal`（Modal.tsx）、`.modal`、`.modal-head`、`.modal-body`、`.acts`。核对：
1. 代码标题字号写了两次（20，后面又覆盖成 22）→ **已合并为 22**。
2. `.modal.spec` 圆角 18、其余 20 → **已统一为 20**（`.spec` 只保留内容区更大的留白）。
3. Figma 各弹窗的标题、内容、按钮行左右 20（不在刻度），ModalHeader 12 / 16 → **已改 Figma 为代码的 24 / 16 / 8**。
4. 导出、粘贴、密码等弹窗 Figma 没有 → 补了通用外壳 `Modal`，具体弹窗按第 6 章的流程写，不再一个个画组件。

### ConfirmDialog 确认弹窗

**用途**　只用在会一次改掉很多结论、或删掉保存的数据之前：全部接受、全部拒绝、重置所有决定、清理审阅记录。单个决定不弹确认。
**写法**　Modal 默认宽；标题用问句写动作和数量；内容逐条列影响（会覆盖几个、本来就是几个、未决定几个）；按钮写具体动作：接受 Green、拒绝 Red、清空 / 删除 Danger。执行后出 UndoToast。
**对照**　Figma `ConfirmDialog`（Action 3 种）；代码用 `Modal` 拼（App.tsx）。

### FindBar 查找栏

**用途**　Ctrl / ⌘ + F，画布右上角查找文字。
**尺寸**　`surface` 底、2 `swan` 边、`shadow-float`、`radius-l`；内边距 `space-2`（左 `space-3`）、间距 `space-2`。输入框用 TextInput S（宽 240，`macaw` 边，`fs-13` / 400）；计数 `fs-12` / 800 `text-2` 等宽、最小宽 56；上一处 / 下一处 / × 用 IconButton S。
**状态**　有结果（纸上匹配 `bee-tint` 底，当前一处 `bee` 实色 + 深色描边）· 没有结果（输入框 `cardinal` 边，计数写「没有找到」`cardinal-ink`）。
**对照**　Figma `FindBar`；代码 `FindBar`（FindBar.tsx）、`.findbar`、`.find-in`。核对：输入框高 32 不是控件高度 → **已改代码为 30**；外框内边距 6 / 间距 4 → **已改代码为 Figma 的 8 / 12 / 8**；输入文字 700 → **已改代码为 400**（和 TextInput 一致）；Figma 输入框 35 高、15 号字 → **已改 Figma**。

### KeysModal 快捷键速查 · DemoDialog 演示弹窗 · PageRangeGate 页码范围

**KeysModal**　按 `?` 打开，Modal Wide；和 设置 · 快捷键 同一张表：两栏，分组标题用 SectionHeader Group 写法（`fs-12` / 800 `text-2`），每行名称 + KeyCap Standalone。
**DemoDialog**　模板 / 往来稿演示，Modal Wide：舞台 + 字幕 + 步骤点 + 暂停 / 重播。舞台里是缩小的界面示意，字号不受字阶约束。
**PageRangeGate**　任一份文档超过 300 页时，图像 / OCR 开始前显示在画布中央（不是弹窗）：96 的对对（思考）+ 标题 `fs-22` / 900 + 页数和预计时间 `fs-15` / 700 `text-2` + 主操作「比较全部 n 页」Green L + 页码输入（NumberInput）和「比较这些页」。不再静默截断。
**对照**　Figma `KeysModal`、`DemoDialog`、`PageRangeGate`；代码 `KeysModal`（SettingsModal.tsx）、`DemoDialog`（Demo.tsx）、`PageRangeGate`（PageRangeGate.tsx）。核对：速查表分组标题 700 / `text-3` → **已改代码为 800 / `text-2`**（和分组标题一致）。

## 5.5 首页

### ModuleCard 模块卡片

**用途**　首页三块：新比较、最近比较 | 往来稿、模板。三块外观一致，不用颜色区分。
**尺寸**　`surface` 底、2 `swan` 边、`radius-l`，没有灰色标题条；标题行 左右 `space-4`、高 48，前面 28 扁平插画（illo/new · lib · tpl），标题 `fs-18` / 900 `title`；右侧最多一个按钮（S）。内容区可滚动。
**不可以**　卡片本身不能点、没有悬停；里面的行悬停 = `hover` 底、`radius-m`。
**对照**　Figma `ModuleCard`；代码 `.mod`、`.mod-h`（App、Library、Demo）。核对：Figma 标题字重 700 和说明里的 900 不一致 → **已改 Figma 为 900**（代码是 900）。

### Tabs 下划线页签

**用途**　卡片标题位置的切换（最近比较 | 往来稿）。
**尺寸**　高 36、页签间距 `space-4`；`fs-15` / 800 `text-2`，悬停 `title`；选中 `macaw-ink` 字 900 + 3 `macaw` 下划线；计数是灰色文字（选中时 `macaw-ink`），不加底色，0 不显示。
**对照**　Figma `Tabs`；代码 `.mod-tabs`（App.tsx，`role="tablist"`）。核对：选中文字用 `macaw`（白底 2.4:1，不够 4.5:1）→ **两边都改为 `macaw-ink`**，下划线保留 `macaw`。

### EmptyCard 空卡片

**用途**　卡片里还没有内容时。
**尺寸**　居中，间距 `space-2`；72 插画 + 标题 `fs-15` / 900 `title` + 说明 `fs-13` `text-2`（最宽 320）+ 往来稿、模板（以及最近比较空着时）多一个「看看怎么用（30 秒）」`fs-13` / 800 `macaw-ink`，打开 DemoDialog。
**对照**　Figma `EmptyCard`；代码 `EmptyCard`（Library.tsx）、`.empty-card`。核对：Figma 底色写死 `#ffffff`、链接用 `macaw` → **已改为 `surface` / `macaw-ink`**。

### DropZone 放置区

**用途**　放入要比较的两份文件。整块都能拖放。
**变体**　Full（最小高 280，只在第一次用、库是空的时候出现：左上角“原始 / 修改后”、标题 `fs-20` / 900、格式说明 `text-2`、两个按钮）· Compact（88 高，一行写清是哪一边 + 两个 S 按钮）。
**尺寸**　`radius-xl`；空：3 `swan-strong` 虚线；放了文件：2 `swan` 实线 + 4 底边；拖到上面：`macaw` 实线 + `macaw-tint` 底（Full 放大 1%）。左右两块和下面的卡片用同一套列（1fr 54 1fr）。
**对照**　Figma `DropZone`；代码 App.tsx 内部 `DropZone`、`.drop`（`.compact` `.filled` `.over`）。核对：Full 放了文件底边 6 → **已改代码为 4**；左上角标签 14 / 18 不在刻度 → **已改代码为 12 / 16**；Figma 空边用 `swan`、说明用 `hare`、间距 10、Compact 左 20 → **已改 Figma 为 `swan-strong` / `text-2` / 8 / 24**。

## 5.6 比较页外壳

### Toolbar 工具栏

**用途**　放作用于整份比较的事。高 `toolbar-h`（56），是贯穿三栏的第一条水平线（2 `swan` 下边线）。
**布局**　左：（侧栏收起时）开关、两个 FileChip、交换。中：上一处 / 下一处与“第 n / N 处”，审阅时换成 ProgressBar 和“11 / 19”。右：比较设置、复制摘要、导出，最右端是检查器开关。
**压缩顺序**　先压文件名开头，再把“复制摘要”收成图标；上一处 / 下一处和导出永远不压缩。
**颜色**　导出是结果页唯一的实心绿；审阅时导出变描边，把绿色让给审阅栏的“接受”。修订审阅里导出左边是 DraftChip（或「生成审阅稿」）。
**平台**　窗口按钮区见第 3 章。
**对照**　Figma `Toolbar`（Mode 4 种）；代码 App.tsx 内联、`.tbar`。核对：一致。

### FileChip 文件片

**用途**　工具栏里的一份文件。点开是 FileChipMenu。
**尺寸**　高 `control-m`、`radius-m`、2 `swan` 边、无底边；宽 96–280（最多占工具栏 25%）；左 `space-1-5` 右 `space-3`、间距 `space-2`。TypeBadge + “原始 / 修改后” `fs-12` / 800 `text-2` + 文件名 `fs-13` / 700 `eel`。
**截断**　只压缩文件名开头；结尾（扩展名前 6 个字 + 扩展名）永远完整。窄窗口不显示“原始 / 修改后”。
**状态**　默认 · 悬停（`hover` 底）· 展开（`macaw` 边）· 拖文件到上面（`macaw` 边 + `macaw-tint` 底）· 磁盘上的文件被改了（右上角 10 的 `macaw` 点，带 2 `surface` 外圈）。
**对照**　Figma `FileChip`；代码 App.tsx 内部 `FilePill`、`.filechip`。核对：最窄 Figma 120、代码 96（窄窗口需要）→ **已改 Figma 说明为 96**。往来稿片（`.ver-chip`）名字 900 `title`，是另一个组件，见 VersionPopover。

### Paper 纸 · DiffMark 纸面差异

**Paper**　文档本身：`paper` 底、2 `swan` 边、`radius-l`，内边距 `space-6` / `space-8`；正文 `font-doc`、`fs-15`、行高 1.6、`doc-ink`；纸上标题字号跟原文档走（不受字阶约束）；表格线 1 `paper-rule`。纸是界面上唯一的大面积白。
**DiffMark**　纸面上差异的唯一写法：墨色字 + 文中高亮 + 线型。删除：`diff-del-ink` / `-hl` + 删除线；新增：+ 下划线；格式：虚线下划线；移动：双下划线。线 `diff-*-lip`、粗 2、偏移 4。修改 = 删除紧跟新增。当前这一处加 2 `macaw` 外框，选中时闪一次。不只靠颜色区分。
**对照**　Figma `Paper`、`DiffMark`；代码 `.doc`、`.blk`、`.t-del` / `.t-ins` / `.t-fmt` / `.t-move`、`TokSpan`（DocBlock.tsx）。核对：正文行高 Figma 1.85、代码 1.6 → 纸面排版以实际阅读效果为准，**已改 Figma 为 1.6**；纸面字体在代码里写了三份（ISSUES-2.0 第 3 条，2.0 代码修）。

### ChangeMap 差异地图（5.0 补进 Figma）

**用途**　画布右侧，一眼看到差异分布，点刻度跳过去。
**尺寸**　宽 14、`radius-xs`、`hover` 底，上下各留 `space-2`。每处差异一条刻度：差异色亮面、左右缩 2、最小高 3、`radius-2xs`（新增带 1 `diff-ins-lip` 描边）；太密时直角、最小高 1。
**状态**　当前这一处刻度加宽到两边并在左侧出 `macaw-lip` 小三角；悬停同样加宽；筛选时不相关的刻度 25% 不透明；视口是 2 `macaw-lip` 内描边，可拖动。
**对照**　Figma `ChangeMap`（**新增**）；代码 `ChangeMap`（ChangeMap.tsx）、`.changemap`、`.cm-tick`、`.cm-view`。

### ScopeBody 比较范围 · LoadingBar 加载条 · 空状态

**ScopeBody**　检查器底部的比较范围一行 → 弹出层：两列（72 + 1fr），左 `fs-13` / 800 `text-2`、右 `fs-13` / 700 `eel`；文件路径用等宽字 `text-2`。操作叫「更改」。
**LoadingBar**　比较中、读文件时在画布中央：宽 360（最宽 80%）× 12、`radius-xs`、`hover` 槽 + `feather` 进度；不知道进度时 40% 一段来回滑（`dur-spin`）。（**5.0 补进 Figma**；和 ProgressBar 不是一个东西）
**空状态**　画布里没有内容时：居中、标题 `fs-22` / 900、说明 `text-2`，可带对对。
**对照**　代码 `ScopeBody`（Panels.tsx）、`.scope`；`.progress`；`.empty-state`。ScopeBody、空状态 Figma 在结果页里有示例，不单独做组件。


## 5.7 审阅与批注

### ReviewBar 审阅栏


**用途**　修订审阅里对当前这一处做决定的唯一入口。浮在纸面下方，跟着“当前这一处”走。

**尺寸**　圆角 `radius-float`（18）；内边距 上下 `space-3`、左 `space-4`、右 `space-3`；边 2 `swan` + `shadow-float`；列间距 `space-4`、行间距 `space-3`；三列：编号圆 · 信息 · 按钮。

**结构**
1. 编号圆（DiffBadge，22）。
2. 信息：位置行（条款 · 类型 · 第 n / N 处，`fs-12` / 800 `text-2`，留意项带黄色 ⚠）· 差异摘录（`fs-15` / 700，墨色字 + 文中高亮 + 线型，和纸面一致）· 备注（TextInput S，可选，写进 Word 批注，右侧 KeyCap N）。
3. 按钮：拒绝（Red M，R）· 待议（Yellow M，H）· 接受（Green M，A）。
4. 可选附加行（高 `control-s`、`radius-m`、`fs-13` / 700）：批注提示（附近有批注，`side` 底，可点开）· 改回提示（之前决定过、对方又改回去，`bee-tint` 底 `bee-ink` 字）。

**状态**

| 状态 | 底 | 边 | 编号圆 |
|---|---|---|---|
| 未决定 | `surface` | `swan` | 差异色编号 |
| 已接受 | `diff-ins-bg` | `feather-lip` | ✓ |
| 待议 | `bee-tint` | `bee-lip` | ? |
| 已拒绝 | `surface` | `cardinal-lip` | ✕ |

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
  1. 已拒绝：Figma 没有这个变体，代码是白底 + `cardinal-lip` 边 → **已补进 Figma**（State=Rejected），四种决定都有一眼可见的颜色。
  2. 附加行：批注提示（`.rb-cm`，`side` 底）和改回提示（`.rb-hint`，`bee-tint` 底）Figma 没有 → **已在组件旁补示例**。
  3. 审阅栏没有独立组件，内联在 App.tsx（ISSUES-2.0 第 5 条）。

### DoneStat 完成统计 · DoneFinal 定稿已生成

**DoneStat**　完成页的三个数：接受 / 拒绝 / 待议。最小宽 112、`radius-l`、2 语气色边 + 4 底边；顶条语气色实底，`fs-12` / 800 `on-solid`（待议用 `title` 字）；数字 `fs-22` / 900 语气 ink 色、等宽，`surface` 底。
**DoneFinal**　生成定稿后回到完成页时出现，不另弹提示：`feather-tint` 底、`radius-m`、内边距 `space-3`、间距 `space-2`；标题（Ok 图标 + `fs-15` / 800 `feather-ink`）· FileRow（`surface` 底）· 两个 Outline S 按钮。最宽不超过完成卡片（412）。
**对照**　Figma `DoneStat`、`DoneFinal`；代码 App.tsx 内联、`.done-stat`、`.done-final`。核对：DoneStat Figma 圆角 14、数字 32 → **已改 Figma 为 16 / 22**（按 App）；顶条字重代码 900 → **已改代码为 800**；DoneFinal Figma 间距 10 → **已改为 8**。

### AuthorTag 作者归属

**用途**　批注作者是谁的人：对方 / 我方 / 我方内部（混在对方稿里）。
**尺寸**　`fs-12` / 800，图标 12，间距 2。颜色是身份色：对方 `fox`（已登记的品牌例外）· 我方 `macaw-ink` · 内部 `bee-ink`。
**不可以**　身份色不借用差异色和留意黄的底。
**对照**　Figma `AuthorTag`；代码 `AuthorTag`（Comments.tsx）、`.atag`。核对：内部 Figma 用 `macaw-ink`、规范和代码都是 Bee → **已改 Figma 为 `bee-ink`**。

### CommentPin 纸边批注标 · CommentMark 被批注的文字

**CommentPin**　一段里的批注合成一个标，数字是条数。高 24、全圆角、`surface` 底、2 身份色边（对方 `fox-lip`、我方 `macaw-lip`），展开或悬停时边换成 `fox` / `macaw`；数字 `fs-12` / 900（对方 `fox`、我方 `macaw-ink`）；图标 14；间距 `space-1`。检查器里的静态标（`.static`）同样子，点了打开卡片。
**CommentMark**　纸上被批注的文字下面 2 `wolf` 点线（用下边框，和删除线、下划线叠在一起都看得清）；展开时加 `hover` 底。
**整段被去掉**　批注所在段落按决定被去掉时，原位置显示占位说明行：虚线框（2 `paper-rule`）、最小高 `control-s`、`radius-s`、内边距 `space-1` / `space-3`、`fs-13` / 700 `paper-muted`、不用斜体；点它打开批注卡片。
**对照**　Figma `CommentPin`、`CommentMark`；代码 `CommentPin`（Comments.tsx）、`.cm-pin`、`.cm-mark`、`.cm-ghost`。核对：Figma 默认边是 `swan`、圆角 12、展开都用 `macaw`；代码是身份色边、全圆角 → **已改 Figma 按 App**（身份色规则）；图标间距代码 2 不在刻度 → **已改代码为 4**。

### CommentCard 批注卡片 · CommentPop · CommentList · CommentHint

**CommentCard**　无标题 Popover 样式（`CommentPop` 是它的弹出外壳），宽 340、内边距 `space-4`、间距 `space-3`；多条之间 2 `swan` 分隔线。内容：被批注的文字（`fs-12` / 800 `text-2` 小标题 + 原文摘录）· 作者行（AuthorTag + 名字 + 时间）· 正文 `fs-13` / 700 `eel` · 回复（缩进 `space-4`，左侧 2 `swan` 竖线，你的回复 `macaw` 竖线）· 回复框（Textarea）和「回复」S 按钮 · 底部「作者：对方 · 更改」。
**变体**　Thread · Replying · Resolved（对方已解决，默认收起）· Internal（我方内部批注，Bee 色标出，可一键不带入）。
**CommentList**　检查器选中「批注」筛选片时的列表，用 Row（前置 CommentPin static）。
**CommentHint**　审阅栏里的批注提示行（见 ReviewBar 附加行）。
**对照**　Figma `CommentCard`（Kind 4 种）；代码 `CommentCard`、`CommentPop`、`CommentList`、`CommentHint`（Comments.tsx）、`.cm-card`。核对：一致。检查器的「批注」筛选片 → **已补进 Figma**（FilterChip Type=Comment）。

## 5.8 对对

对对什么时候出来、说什么，见第 8 章「品牌 · 对对」。这里只写它出现时用的组件。所有对对组件在关掉“让对对出来走走”后都不出现（图鉴除外）。

### MascotBubble 对对气泡

**尺寸**　`surface` 底、2 `swan` 边、`radius-m`、内边距 `space-1-5` / `space-3`；`fs-13` / 800 `eel`，一行；尖角朝向对对。4 秒后淡出。
**对照**　Figma `MascotBubble`；代码 `.m-bubble`（MascotScenes.tsx）。核对：圆角代码 16 → **已改代码为 12**；旧的 `.bubble` 样式已不用 → **已删代码**。

### MascotPeek 首页探头 · ReviewPeek · WaitMascot

**MascotPeek**　首页底栏左侧上沿，72 的对对露出约 60%；窗口窄于 1100 只露头不显示气泡；可以把文件拖给它。
**ReviewPeek**　修订审阅过半、完成时在画布边探头，同样子。
**WaitMascot**　比较、读文件等待时在 LoadingBar 上方，96 的对对。
**对照**　Figma `MascotPeek`（ReviewPeek、WaitMascot 用品牌页的 `mascot/action`，不另做组件）；代码 `HomePeek`、`ReviewPeek`、`WaitMascot`（MascotScenes.tsx）、`.home-peek`。

### MomentToast 完成的瞬间 · Confetti 彩纸

**MomentToast**　完成一件事的瞬间：44 的对对在 UndoToast 样式的提示条左边 1.2 秒；同一种 30 秒内最多一次；出错不加。
**Confetti**　审阅完成时（设置里可关），彩纸用四种差异色以外的品牌色，2 秒内落完，“减少动态效果”时不放。
**对照**　Figma `MomentToast`；代码 `.moment`、`Confetti`（Mascot.tsx）。

### CareCard 休息提醒

**尺寸**　右下角浮层：`surface` 底、2 `swan` 边、`shadow-float`、`radius-float`；内边距 `space-3` / `space-4`、间距 `space-3`；56 对对“递一杯水” + `fs-15` 一句话 + 两个 S 按钮。一天最多两次。
**对照**　Figma `CareCard`；代码 `.care-card`。核对：正文字号代码 14 → **已改代码为 15**。

### DexCard 图鉴卡片

**尺寸**　`canvas` 底、`radius-l`、内边距 `space-3` / `space-1-5`、间距 `space-1`；名字 `fs-13` / 800 `title`、说明 `fs-13` / 700 `text-2`。没见过的是剪影（`mascot/locked`）+ 半句提示，名字 `text-2`。图鉴分类用 FilterChip。
**对照**　Figma `DexCard`；代码 `Dex`（Dex.tsx）、`.dex-card`、`.dex-tabs`。核对：Figma 上下 10 → **已改为 12**；卡片间距代码 2 → **已改为 4**；分类按钮选中用 `macaw` 边，和筛选片不一致 → **已改代码为 `macaw-lip`**。
