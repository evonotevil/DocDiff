# 组件盘点（2.0 / 规范 5.0 准备，2026-11-12）

只读盘点：Figma「组件 Components」页 vs 代码（renderer/src）。用于规范 5.0 第 5 章和补齐 Figma。

## A. Figma 有、代码里能对上（名字不同）

| Figma | 代码 |
|---|---|
| TypeBadge | `TypeTag`（ui.tsx）、`.badge` |
| InfoTip | `Info`（ui.tsx） |
| KeyCap | `Kbd`（ui.tsx）、`.kbd` |
| Button / IconButton | `.btn` / `.ibtn`（没有 React 组件，各处直接写 class） |
| SectionHeader | `SecHead`（views/sections.tsx）＋ `.home-sh` / `.set-sh` / `.nav .sh` / 设置里的 `SH`（三四份写法） |
| FilterChip | `FilterChips`（Panels.tsx）、`.chip` |
| FileChip | `FilePill`（App.tsx 内部）、`.filechip` |
| Toolbar | App.tsx 内联 |
| ReviewBar | App.tsx 内联、`.rb-*` |
| DiffMark | `TokSpan`（DocBlock.tsx） |
| UndoToast | App.tsx 内联、`.undo` |
| FileRow | `.file-row`（App / DraftChip / Thread 各写一遍） |
| DoneStat / DoneFinal | App.tsx 内联、`.done-stat` / `.done-final`；`FinalDialog` |
| ModuleCard | `.mod` / `.mod-h`（App、Demo、Library） |
| NameTag / NameField | `NameEditor`（一个组件包两者） |
| NavItem | `.nav-item`（App.tsx） |
| Row | `.lib-row` / `.row-open`（Library、Thread、Demo、App） |
| DropZone | App.tsx 内部 `DropZone`、`.drop` |
| Popover / MenuItem | `Popover`、`MenuItem`（Popover.tsx）、`.pop-menu` |
| VersionPopover / VersionRow | `VersionChip`、`VerOpt`（Thread.tsx）、`.ver-*` |
| CommentMark / Pin / Card / AuthorTag | Comments.tsx、`.cm-mark` 等 |
| MascotBubble / MascotPeek | `Bubble`（Mascot.tsx）/ `HomePeek`（MascotScenes.tsx） |
| MomentToast / CareCard / DexCard | App.tsx 内联 `.moment` / `.care` / Dex.tsx |
| ProgressBar / CountPill | `.prog` / `.count` |
| Paper | `.doc` / `.sheet` |
| SaveWarning / UnsavedTag | `.persist-err` / App.tsx 内联 |
| Select、TextInput、NumberInput、Textarea、Checkbox、Slider、OptionCard、Seg、Switch、Notice、FindBar、RecentRow、EmptyCard、KeysModal、DemoDialog、PageRangeGate、RangeLine、DraftChip | 同名 |

## B. 代码有、Figma 组件页没有（需要补）

- `PasswordModal`、`PasteModal`（App.tsx）、`ExportDialog`、`TemplateCompareDialog`、`AddVersionDialog`、`DropInternalModal`：弹窗本体没有组件，只有 ModalHeader。
- `CommentPop`、`CommentList`、`CommentHint`（批注弹出层、检查器批注列表、审阅栏提示）。
- `ChangeList` 行（`DRow`）、`ChangeMap`（差异地图）、`ScopeBody`（比较范围）、`ClauseHistory`、`HintLine`、`MatchNotice`。
- `Confetti`、`WaitMascot`、`ReviewPeek`（对对的另外几种场景）。
- `Wordmark` / `LogoMark` 在品牌页，组件页没有界面用的尺寸变体（首页 26 / 侧栏 22）。
- `Opt`（设置行：标签 + 说明 + 控件）、`KeywordEditor`、`MemberEditor`（名单编辑）。

## C. Figma 有、代码里没有对应的独立实现（待核对）

- ConfirmDialog：代码里是 `Modal` 拼的，没有统一的确认弹窗组件。
- PopoverOption：代码里没找到对应 class，需要确认是哪里用的。
- DiffBadge / DiffDot：编号圆、圆点在代码里散在各处 class，没有统一实现。
- FileChipMenu、Tabs：代码里内联在 App.tsx，没有独立组件或 class 名。
- IconButton 只有 M / S 两档，代码里另有 36 / 30 以外的写法待查。

## D. 一个组件多份写法（5.0 写规范时要选定一种）

- SectionHeader：`SecHead`、`.home-sh`、`.set-sh`、`SH`、`.nav .sh` 共 4–5 份。
- FileRow：App / DraftChip / Thread 各写一遍 `.file-row` 的内容。
- Row：`.lib-row` 在 Library、Thread、Demo、App 四处。

## 结论

- Figma 组件页的组件大都能在代码里找到，但代码里约一半没有独立组件（直接写 class 或内联在 App.tsx），名字和 Figma 也不同。
- 规范 5.0 第 5 章按 **Figma 名** 写，每节注明代码里的名字（上表 A）。
- B 类约 20 个要在 Figma 补组件；C 类 5 项要逐个确认；D 类在规范里定一种写法，代码合并另记 ISSUES。
