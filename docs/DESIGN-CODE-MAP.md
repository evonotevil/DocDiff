# DocDiff 设计 ↔ 代码对照表（2.0.2）

Figma「组件 Components」页的每个组件，对应代码里的文件和样式类名。Figma 组件说明里也写了同样的「代码：」一行。
改组件时两边一起改；新增组件按 `docs/DESIGN-SYSTEM.md`「贡献规则」走。

| Figma 组件 | 代码文件 | 样式类名 | 状态 |
|---|---|---|---|
| DiffDot | ui.tsx | `.dot` | 已实现 |
| DiffBadge | ChangeList.tsx | `.rk` | 已实现 |
| CountPill | Panels.tsx | `.cnt` | 已实现 |
| KeyCap | ui.tsx（Kbd） | `.kbd` | 已实现 |
| TypeBadge | ui.tsx（TypeTag） | `.badge` | 已实现 |
| Switch | ui.tsx | `.switch` | 已实现 |
| ProgressBar | ui.tsx | `.progress` | 已实现 |
| IconButton | ui.tsx | `.ibtn` | 已实现 |
| ScrollBar | styles.css | `::-webkit-scrollbar` | 已实现 |
| Button | ui.tsx | `.btn` | 已实现 |
| Seg | ui.tsx | `.seg` | 已实现 |
| Select | Form.tsx | `.sel-t` | 已实现 |
| SelectOption | Form.tsx | `.sel-opt` | 已实现 |
| TextInput | Form.tsx | `.tin` | 已实现 |
| NumberInput | Form.tsx | `.tin（type=number）` | 已实现 |
| Textarea | Form.tsx | `.tin（textarea）` | 已实现 |
| Checkbox | Form.tsx | `.cbx` | 已实现 |
| Slider | Form.tsx | `.sld` | 已实现 |
| OptionCard | Form.tsx | `.opt-card` | 已实现 |
| NameTag | NameEditor.tsx | `.field 里的标签` | 已实现 |
| NameField | NameEditor.tsx | `.field` | 已实现 |
| SectionHeader | App.tsx | `.sh` | 已实现 |
| Row | ChangeList.tsx | `.drow` | 已实现 |
| NavItem | App.tsx | `.nav-item` | 已实现 |
| FilterChip | Panels.tsx | `.fchip` | 已实现 |
| MenuItem | Popover.tsx | `.menu-item` | 已实现 |
| FileRow | Library.tsx | `.file-row` | 已实现 |
| RecentRow | Library.tsx | `.lib-row` | 已实现 |
| VersionRow | Thread.tsx | `.ver-row` | 已实现 |
| Tabs | SettingsModal.tsx | `.set-tabs` | 已实现 |
| Toolbar | App.tsx | `.tbar` | 已实现 |
| FileChip | App.tsx | `.filechip` | 已实现 |
| FileChipMenu | Popover.tsx + App.tsx | `.pop-menu` | 已实现 |
| Paper | views/RichView.tsx | `.cell / .line-frame` | 已实现 |
| DiffMark | DocBlock.tsx | `.mk` | 已实现 |
| FindBar | FindBar.tsx | `.findbar` | 已实现 |
| RangeLine | PageRangeGate.tsx | `.range-line` | 已实现 |
| PageRangeGate | PageRangeGate.tsx | `.empty-state` | 已实现 |
| ChangeMap | ChangeMap.tsx | `.changemap` | 已实现 |
| LoadingBar | App.tsx | `.progress.indeterminate` | 已实现 |
| AlignChip | views/RichView.tsx | `.align-chip` | 已实现 |
| MoveTag | DocBlock.tsx | `.movetag` | 已实现 |
| Modal | Modal.tsx | `.modal` | 已实现 |
| Popover | Popover.tsx | `.pop` | 已实现 |
| PopoverOption | ui.tsx（Opt） | `.opt` | 已实现 |
| VersionPopover | Thread.tsx | `.ver-pop` | 已实现 |
| InfoTip | ui.tsx（Info） | `.qtip` | 已实现 |
| Notice | ui.tsx（Notice） | `.nt` | 已实现 |
| ConfirmDialog | Modal.tsx | `.modal（确认用法）` | 用 Modal 实现，没有单独组件 |
| UndoToast | App.tsx | `.toast` | 已实现 |
| SaveWarning | App.tsx | `.rb-unsaved` | 已实现 |
| UnsavedTag | App.tsx | `.rb-unsaved` | 已实现 |
| KeysModal | SettingsModal.tsx（快捷键页签） | `.keys-table` | 已合并：快捷键改在设置页签里 |
| SaveThreadDialog | Thread.tsx | `.save-th` | 已实现 |
| Tooltip | Tooltip.tsx | `.tip` | 已实现 |
| ContextMenu | — | `—` | 仅设计稿：代码里没有右键菜单 |
| ReviewBar | App.tsx | `.review-bar` | 已实现 |
| DraftChip | DraftChip.tsx | `.draft-chip` | 已实现 |
| DoneStat | views/RedlineView.tsx | `.done-stat` | 已实现 |
| DoneFinal | views/RedlineView.tsx | `.done-final` | 已实现 |
| AuthorTag | Comments.tsx | `.who` | 已实现 |
| CommentPin | Comments.tsx | `.cm-pin` | 已实现 |
| CommentMark | Comments.tsx | `.cm-mark` | 已实现 |
| CommentCard | Comments.tsx | `.cm-item` | 已实现 |
| ClauseHistory | App.tsx | `.clause-hist` | 已实现 |
| DropZone | App.tsx | `.drop` | 已实现 |
| ModuleCard | Library.tsx | `.mod-card` | 已实现 |
| EmptyCard | App.tsx | `.empty-card` | 已实现 |
| illo/new | Library.tsx | `.mod-illo` | 已实现 |
| illo/lib | Library.tsx | `.mod-illo` | 已实现 |
| illo/tpl | Library.tsx | `.mod-illo` | 已实现 |
| DemoDialog | Demo.tsx | `.demo-dlg` | 已实现 |
| ModalHeader | Modal.tsx | `.modal-head` | 已实现 |
| MascotBubble | Mascot.tsx | `.mascot-pop` | 已实现 |
| MascotPeek | MascotScenes.tsx | `.home-peek / .review-peek` | 已实现 |
| MomentToast | MascotScenes.tsx | `.moment` | 已实现 |
| CareCard | MascotScenes.tsx | `.care-card` | 已实现 |
| DexCard | Dex.tsx | `.dex-card` | 已实现 |

## 2.0.3 新增 / 变化

| Figma | 代码 | 说明 |
|---|---|---|
| DropZone · FileChip · NavItem | `components/Shell.tsx`：`DropZone`、`FilePill`、`ModeItem` | 从 App.tsx 抽出，应用、新手教程、说明动画共用 |
| ReviewBar（展开 / 收起） | `components/Shell.tsx`：`ReviewBar` | 同上；`feedback` 只在当前这处是反馈那处时显示（R5） |
| UndoToast · DoneStat | `components/Shell.tsx`：`UndoToastView`、`DoneStats` | 外观组件，倒计时由调用方管 |
| OptionCard（radio 层） | `components/Form.tsx` `OptionCard` + `.oc-r` | 22px 圆形单选钮（R4）；对勾只给 Checkbox |
| 方案 · 2.0.3 · 新手教程 | `components/Tutorial.tsx` `TutorialDialog` | 舞台复用 `Demo.tsx` 的 `Stage`（场景 1200 × 675） |
| 首页「第一次用 DocDiff？」 | `App.tsx` `.tut-invite` | 设置项 `tutorialAsked` |
