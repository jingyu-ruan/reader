# Reader

一个为中文日记和长文设计的 Markdown 阅读器。日记按月翻阅，笔记按主题归档。全文搜索能把你带回记得的那几个字，长文则会记住上次读到的段落。

原生 HTML、CSS 和 JavaScript 实现。字体、图标及 Markdown 渲染器随项目提供，运行时无需构建、数据库或第三方 CDN。

## 用示例试读

```bash
git clone https://github.com/jingyu-ruan/reader.git
cd reader
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

打开 [localhost:8000](http://localhost:8000)。按 `Ctrl K` 或 `⌘ K` 搜索“水珠”，打开《雨停以前》，试试脚注预览和返回。按 `A` 调整排版，按 `F` 进入沉浸阅读。

页面通过 HTTP 获取文章，双击 HTML 文件无法加载索引。默认先请求 `articles.json`，返回 404 时读取 [示例文章](dist/example.json)。本地服务日志中出现这条 404 属于正常现象。

## 导入自己的 Markdown

准备一个包含以下任意一类文件的目录。日记每天一篇，笔记的主题由目录名决定。

| 示例路径 | 在阅读器中的位置 |
| --- | --- |
| `entries/2025/04/2025-04-06.md` | Diary → 2025 年 4 月 |
| `memos/life/reading.md` | Memo → 生活与写作 |
| `memos/photography/lens.md` | Memo → photography |

在仓库根目录运行以下命令，将参数换成自己的内容目录。脚本使用 Python 3.9 或更高版本的标准库。

```bash
python3 scripts/collect.py ~/Documents/notes
```

脚本仅从 `entries/` 和 `memos/` 读取 UTF-8 Markdown，重新生成 `dist/articles.json`。修改原稿后重新运行，刷新页面即可看到变化。阅读器也会在前台每分钟检查一次索引。

需要自定义索引时，可参考以下格式。重新运行导入脚本会覆盖手动编辑的索引。

```json
[
  {
    "path": "entries/2025/04/2025-04-01.md",
    "md": "河堤旁边新开了一条小路。",
    "displayTitle": "沿河散步"
  },
  {
    "path": "memos/life/reading.md",
    "md": "# 读书笔记\n\n正文",
    "featured": true
  }
]
```

- `path` 是文章标识，修改路径会影响收藏、历史和阅读位置的匹配。
- `md` 保存原文。首行的一级标题优先显示，缺少标题或只用日期作标题时，可用 `displayTitle` 指定阅读器标题。
- 有独立标题的日记、标记 `featured` 的笔记和个人收藏共同组成精选列表。
- 支持表格、代码块、相对路径链接和 Markdown 脚注。原始 HTML 默认关闭，图片以替代文字显示。

## 阅读与排版

在阅读设置中选择配色、黑体、宋体或楷体。字号可直接输入或长按加减按钮。字重、行高、行宽支持拖动、点击预设刻度和输入数值。黑体与宋体的字重范围为 300–600，楷体提供 300、400、500 三档。屏幕较窄时，正文宽度受视口限制。

桌面端拖动目录右边缘调整宽度，双击恢复默认。鼠标停在脚注编号上可预览注释，点击编号跳至文末。触屏设备轻触编号打开预览。

| 快捷键 | 功能 |
| --- | --- |
| `Ctrl K` / `⌘ K` | 聚焦全文搜索，方向键选择，Enter 打开 |
| `R` / `S` / `C` / `H` | 随机、精选、日历（Memo 中为排序）、历史 |
| `A` / `B` | 阅读设置、切换收藏 |
| `[` / `]` | 上一篇、下一篇 |
| `Ctrl \` / `⌘ \` | 切换目录 |
| `F` / `Esc` | 切换沉浸模式、退出当前操作 |

按住 `Ctrl` 或 `⌘` 半秒可以查看快捷键。打开搜索结果后，按 `Enter` 和 `Shift Enter` 在当前文章中循环查找，按 `Esc` 清除高亮。手机上可使用右下角的箭头。

独立地址使用 `#/diary/2025-04-06` 和 `#/memo/life/reading` 这样的格式。刷新、浏览器前进和后退都会保留文章标识。Memo 默认按主题分组，也可以按创建时间、标题或最近阅读排列。索引的 `createdAt` 接受 ISO 8601 时间，缺少时间的笔记排在末尾，同一时间按标题排序。导入脚本优先使用 Git 首次添加记录，其次采用文件系统提供的出生时间。

## 数据与部署

阅读偏好、侧栏宽度、收藏、历史和阅读位置保存在当前浏览器的 localStorage。不同设备各自保存，清除站点数据会重置这些记录。

部署时将 `dist/` 作为静态站点根目录。仅展示示例时，可在部署副本里将 `example.json` 复制为 `articles.json`。如果托管平台将不存在的文件重写到首页，也建议使用这种方式。

**文章索引含有全部原文。** Git 忽略规则只能避免误提交，上传整个本地目录仍可能公开文章。私人内容应放在具备访问控制的站点，且保护范围应包含 JSON 文件。公开演示建议从干净的 Git 检出目录部署。

## 源码

| 文件 | 职责 |
| --- | --- |
| [app.js](dist/app.js) | 索引加载、文章解析、目录、日历及导航 |
| [navigation.js](dist/navigation.js) | 文章地址、排序、搜索跳转和快捷键提示 |
| [reading.js](dist/reading.js) | 搜索、脚注渲染、阅读位置和键盘操作 |
| [controls.js](dist/controls.js) | 排版控件、快捷键提示和脚注浮层 |
| [style.css](dist/style.css) | 排版、布局、动效与减少动态效果适配 |
| [collect.py](scripts/collect.py) | 从 Markdown 目录生成本地索引 |

Markdown 渲染使用 [markdown-it](https://github.com/markdown-it/markdown-it)。字体采用 Noto Sans SC、Noto Serif SC 与[霞鹜文楷](https://github.com/lxgw/LxgwWenKai) 的网页子集，未收录字形由系统字体补足。授权信息见[第三方声明](dist/licenses.txt)和[字体许可](dist/font-license.txt)。交互参考 [UI Notes](https://ui.im0o.top/continuity-accordion-steps)。
