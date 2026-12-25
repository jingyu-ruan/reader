# Reader 维护入口

修改纸间的界面、排版、导航或阅读行为前，先读 [设计规范](docs/design.md) 和 [验收清单](docs/verification.md) 的相关章节。需要分步审查时按 [reader-design](.agents/skills/reader-design/SKILL.md) 执行。用户本次明确要求优先。

- 保持原生 HTML、CSS、JS 和本地字体。不要让运行时依赖测试包或第三方字体服务。经典脚本依赖 index.html 中的加载顺序。
- 先复用现有变量和组件。调整同类组件时同步检查侧栏和阅读设置、浅色和深色、指针和触屏。变更稳定规则时在同一提交更新文档。
- 保留阅读设置的全部键盘停靠点和可点击刻度。无需新增恢复默认入口。搜索关键词以高亮或字重强调，不包直角引号。用户文章原文保留原样。
- 公开 Git 仓库只用 dist/example.json 验收。不要提交私人文章索引、日记、浏览记录、站点身份、密钥或真实内容截图。导入测试使用临时目录，不覆盖工作中的 articles.json。
- 交付前跑相关检查，说明实际测过的部分。模拟 DOM 不能验证屏幕抗锯齿、浏览器布局或真实触摸手感。

## Agent quick start

- Run `npm run --silent context` for JSON or `npm run --silent context -- settings` for one area. Other keys are appearance, typography, hover, search, navigation and data. This reads only docs/reader.json and needs no installed packages.
- Install test dependencies with `npm ci --ignore-scripts` and run `npm run check`. Use `npm run preview` for an isolated sample snapshot, restarting after changes. No credentials required.
- Treat docs/reader.json as an executable expectation. Change a contract only for an intentional design decision, update the corresponding prose and test together. Do not edit expected values merely to silence a failure.
- Report behavior, checks and unverified platforms. Keep private content out of issue text, examples, prompts, test output and commits.
