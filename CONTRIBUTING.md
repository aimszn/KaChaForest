# 贡献与分支 / PR 规范（KaChaForest）

## 分支模型

- **`main`**：正式发布主干，仅接受来自 `develop`、`release/*` 或 `hotfix/*` 的合并请求。
- **`develop`**：**开发测试主干（仓库默认分支）**。所有日常需求、重构与缺陷修复必须从 `develop` 拉取分支，并通过 PR 合并回 `develop`。
- **工作分支命名**：
  - 新功能：`feat/<简短描述>`（例如 `feat/v3-biomes-levels-badges-share`）
  - 缺陷修复：`fix/<简短描述>`
  - 文档 / 工具链 / 杂项：`chore/<简短描述>` 或 `docs/<简短描述>`
  - 紧急线上修复：`hotfix/<简短描述>`（合并 `main` 后同步回 `develop`）

## 标准 PR 流程

1. 同步最新 `develop`：
   ```bash
   git checkout develop
   git pull origin develop
   git checkout -b feat/your-topic develop
   ```
2. 开发并在提交前完成抖音小站 CLI 自检：
   - 保持 `docs/` 原有规范文档完整；临时脚本、中间音频母带与截图证据放在工程目录外。
   - 不新增 `.webp`、`.ogg`、`.woff2`、`.wav` 文件，不使用运行时音频合成/滤波 API，不读取 `event.canvasX/Y`，不使用 `URL.createObjectURL`。
   - 执行并确认通过：
     ```bash
     douyin-interact-bridge-cli check . --json
     douyin-interact-bridge-cli pack . --json
     ```
   - 涉及交互、布局或场景变更时，使用 `--selftest-browser auto --dpr both` 运行无头真实触控自检及 `--scene detail` 冷启动自检，确认无黑屏、无运行错误、安全区无遮挡。
3. 推送分支并向 `develop` 发起 PR：
   ```bash
   git push -u origin feat/your-topic
   gh pr create --base develop --head feat/your-topic
   ```
4. `.github/workflows/pr-target-develop.yml` 会自动校验 PR 目标分支是否合规；全部检查通过后合并入 `develop`。

## 发版流程

当 `develop` 完成测试与真机模拟预览验收后，发起 `develop` → `main` 的发布 PR 进行合入与提审打包。
