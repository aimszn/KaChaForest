## 变更摘要

<!-- 简要说明本次 PR 的目标与核心改动 -->

- 

## 分支合规确认

- [ ] 本分支基于 `develop` 拉取
- [ ] 本 PR 的目标分支（Base branch）为 `develop`（若合入 `main`，仅限 `develop` / `release/*` / `hotfix/*`）

## 改动范围

- [ ] 森林生态场景 / 叶片与道具渲染
- [ ] 关卡设计 / 难度曲线 / 核心玩法
- [ ] 成就徽章 / 成长记录 / 存档
- [ ] 分享海报生成与导出
- [ ] 抖音小站容器适配 / 安全区 / 生命周期
- [ ] 文档 / 工程规范 / CI

## 抖音小站 CLI 验收清单

- [ ] `douyin-interact-bridge-cli check . --json` 通过（0 errors，0 `common.runtime-audio`）
- [ ] `douyin-interact-bridge-cli pack . --json` 通过且 ZIP ≤ 8 MB
- [ ] 无 `.webp` / `.ogg` / `.woff2` / `.wav` 文件与运行时外链 / `URL.createObjectURL`
- [ ] 已完成双 DPR（1× / 2×）无头触控自检与 `--scene detail` 冷启动自检（如适用）
- [ ] 已检查关键截图（全屏无黑边、安全区无遮挡、文字清晰无重叠）
