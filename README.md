# 咔嚓森林：树叶捏压解压馆（KaChaForest）

面向抖音互动小站的纯原生 ES Module 树叶捏压 ASMR 解压互动内容。无构建工具依赖，通过抖音小站 CLI 进行合规检查与打包。

## 目录结构

- `index.html` / `main.js`：竖屏入口页面与画布/生命周期调度（设计稿 `720×1560`）
- `scenes/`：`feed.js`（信息流首屏）与 `detail.js`（完整详情页 9 种模式）
- `src/`：
  - `biomes-data.js`：6 大真实世界森林生态区与 14 树种归属映射
  - `trees-data.js`：14 种树木配置、稀有度、4 种每日气候与拟声词
  - `levels-data.js`：6 章巡游关卡配置与三星评价计算
  - `kacha-core.js`：核心状态机、盲盒抽卡、三波次玩法与对象池渲染
  - `leaf-renderer.js` / `forest-bg.js` / `ui-components.js`：程序化树叶、生态区背景与木质 UI 组件
  - `storage.js` / `cloud-progress.js`：本地持久化与云端存档合并
  - `audio-manager.js`：预烘焙 `.mp3` 采样播放与混音管理
  - `achievements.js` / `share-card.js`：12 枚成就徽章、6 阶成长等级与 9:16 分享海报
- `assets/audio/`：40 个预烘焙 `.mp3` 音效与环境音文件
- `fonts/`：`NotoSansSC-Subset.ttf` 字体子集
- `tests/verify.test.mjs`：纯 Node 内置测试运行器（`node --test`）验证脚本

## 分支与提交规范

- **`main`**：正式发布主干，仅接受来自 `develop`、`release/*` 或 `hotfix/*` 的 PR（且须来自本仓库，防止 Fork 同名绕过）。
- **`develop`**（默认分支）：开发测试主干，所有日常需求与修复均从 `develop` 拉取并通过 PR 合回。
- 详细红线与提交流程见 [`CONTRIBUTING.md`](CONTRIBUTING.md)。

## 本地校验

要求 Node.js 18+：

```bash
# 运行纯函数、存档合并、安全防护与跨文件一致性测试
node --test tests/verify.test.mjs

# 抖音小站合规检查与打包（需安装 douyin-interact-bridge-cli）
douyin-interact-bridge-cli check . --json
douyin-interact-bridge-cli pack . --json
```
