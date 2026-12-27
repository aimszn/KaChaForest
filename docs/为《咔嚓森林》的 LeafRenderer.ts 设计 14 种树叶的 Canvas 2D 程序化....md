为了让《咔嚓森林》在中低端移动设备上稳定 **≥ 50 FPS**，同时保证 14 种树叶轮廓高辨识度且能**精准沿叶脉裂开**，推荐采用 **「归一化 Path2D 预编译 \+ 叶脉对齐预设碎片（Pre-sliced Shards）」** 方案：

* **零运行时布尔运算**：不在点击瞬间做昂贵的多边形切割计算，而是为每种树叶预先定义好沿叶脉划分的 shards 子路径，初始化时一次性编译为 Path2D 缓存。  
* **三态无缝衔接**：  
  1. **完整态**：绘制 outline \+ veins（叶脉）。  
  2. **多段裂纹态**（如梧桐、龟背竹第 1–2 次点击）：沿 veins 路径叠加深色锯齿裂纹与微幅错位。  
  3. **碎裂飞散态**：隐藏完整叶，直接将 shards 数组中的子路径注入粒子对象池，按各自预设的法线方向 ejectVec 旋转飞散。

---

## **1\. 归一化坐标系规范**

所有路径参数统一定义在 **\[-100, 100\]** 的局部坐标系中（实际渲染时通过 ctx.scale(scale, scale) 缩放至目标像素尺寸）：

* **中心点**：(0, 0\) 为叶片几何重心。  
* **朝向**：叶尖朝上（y ≈ \-85），叶基朝下（y ≈ 60），叶柄向下延伸至 y ≈ 95。

---

## **2\. 14 种树叶程序化路径配置（src/config/leafPaths.config.ts）**

以下配置与 trees.config.json 中的 id 一一对应，可直接复制使用：

```ts
export interface LeafShardDef {
  /** 沿叶脉切分的子路径（Path2D 语法） */
  path: string;
  /** 碎裂时的基础飞散方向向量 [vx, vy] */
  ejectVec: [number, number];
  /** 初始旋转角速度倾向 */
  spin: number;
}

export interface LeafPathConfig {
  id: string;
  /** 主轮廓 SVG Path（龟背竹等带孔叶片使用 evenodd 填充规则） */
  outline: string;
  fillRule?: 'nonzero' | 'evenodd';
  /** 叶柄路径 */
  petiole?: string;
  /** 主叶脉与侧脉路径（用于绘制纹理及多段点击时的裂纹基准线） */
  veins: string[];
  /** 沿叶脉对齐的碎裂子块（3~5 块，兼顾拟真度与 120 粒子上限） */
  shards: LeafShardDef[];
  /** 额外装饰（如月光夜樱伴生花瓣） */
  accentPath?: string;
}

export const LEAF_PATHS: Record<string, LeafPathConfig> = {
  // 1. 法国梧桐（掌状浅裂，五角宽大，2段点击沿掌状主脉裂开）
  sycamore: {
    id: 'sycamore',
    outline: 'M 0 58 C -25 65 -65 50 -78 22 L -52 12 L -86 -18 L -42 -26 L -50 -62 L -16 -46 L 0 -90 L 16 -46 L 50 -62 L 42 -26 L 86 -18 L 52 12 L 78 22 C 65 50 25 65 0 58 Z',
    petiole: 'M 0 58 Q -4 78 2 96',
    veins: ['M 0 58 L 0 -82', 'M 0 38 L -72 -14', 'M 0 38 L 72 -14', 'M 0 48 L -64 22', 'M 0 48 L 64 22'],
    shards: [
      { path: 'M 0 58 L -64 22 L -78 22 L -52 12 L -86 -18 L 0 38 Z', ejectVec: [-1.1, 0.2], spin: -0.08 },
      { path: 'M 0 38 L -86 -18 L -42 -26 L -50 -62 L -16 -46 L 0 -90 Z', ejectVec: [-0.7, -0.9], spin: -0.12 },
      { path: 'M 0 -90 L 16 -46 L 50 -62 L 42 -26 L 86 -18 L 0 38 Z', ejectVec: [0.7, -0.9], spin: 0.12 },
      { path: 'M 0 38 L 86 -18 L 52 12 L 78 22 L 0 58 Z', ejectVec: [1.1, 0.2], spin: 0.08 }
    ]
  },

  // 2. 垂柳（狭长披针形，沿中脉纵向撕裂成细条）
  weeping_willow: {
    id: 'weeping_willow',
    outline: 'M 0 72 C -18 35 -20 -25 0 -92 C 20 -25 18 35 0 72 Z',
    petiole: 'M 0 72 Q 3 84 0 96',
    veins: ['M 0 72 L 0 -86', 'M 0 20 L -11 -5', 'M 0 20 L 11 -5', 'M 0 -20 L -10 -42', 'M 0 -20 L 10 -42'],
    shards: [
      { path: 'M 0 72 C -18 35 -20 5 -12 -10 L 0 0 Z', ejectVec: [-0.9, 0.4], spin: -0.15 },
      { path: 'M 0 0 L -12 -10 C -14 -40 -8 -65 0 -92 Z', ejectVec: [-0.6, -1.0], spin: -0.18 },
      { path: 'M 0 -92 C 8 -65 14 -40 12 -10 L 0 0 Z', ejectVec: [0.6, -1.0], spin: 0.18 },
      { path: 'M 0 0 L 12 -10 C 20 5 18 35 0 72 Z', ejectVec: [0.9, 0.4], spin: 0.15 }
    ]
  },

  // 3. 白杨（宽卵形波状齿，放射状碎裂）
  poplar: {
    id: 'poplar',
    outline: 'M 0 60 C -38 62 -68 32 -62 -8 C -56 -42 -28 -68 0 -86 C 28 -68 56 -42 62 -8 C 68 32 38 62 0 60 Z',
    petiole: 'M 0 60 L 0 94',
    veins: ['M 0 60 L 0 -80', 'M 0 32 L -48 10', 'M 0 32 L 48 10', 'M 0 -5 L -44 -28', 'M 0 -5 L 44 -28'],
    shards: [
      { path: 'M 0 60 C -38 62 -68 32 -62 -8 L 0 12 Z', ejectVec: [-1.0, 0.5], spin: -0.1 },
      { path: 'M 0 12 L -62 -8 C -56 -42 -28 -68 0 -86 Z', ejectVec: [-0.8, -0.8], spin: -0.12 },
      { path: 'M 0 -86 C 28 -68 56 -42 62 -8 L 0 12 Z', ejectVec: [0.8, -0.8], spin: 0.12 },
      { path: 'M 0 12 L 62 -8 C 68 32 38 62 0 60 Z', ejectVec: [1.0, 0.5], spin: 0.1 }
    ]
  },

  // 4. 樟树（卵状椭圆形，典型三出脉折断）
  camphor: {
    id: 'camphor',
    outline: 'M 0 66 C -32 52 -50 12 -42 -26 C -34 -56 -12 -74 0 -90 C 12 -74 34 -56 42 -26 C 50 12 32 52 0 66 Z',
    petiole: 'M 0 66 Q -2 80 0 94',
    veins: ['M 0 66 L 0 -84', 'M 0 42 Q -32 10 -36 -28', 'M 0 42 Q 32 10 36 -28'],
    shards: [
      { path: 'M 0 66 C -32 52 -50 12 -42 -26 Q -32 10 0 42 Z', ejectVec: [-1.1, 0.3], spin: -0.09 },
      { path: 'M 0 42 Q -32 10 -42 -26 C -34 -56 -12 -74 0 -90 Z', ejectVec: [-0.5, -1.0], spin: -0.11 },
      { path: 'M 0 -90 C 12 -74 34 -56 42 -26 Q 32 10 0 42 Z', ejectVec: [0.5, -1.0], spin: 0.11 },
      { path: 'M 0 42 Q 32 10 42 -26 C 50 12 32 52 0 66 Z', ejectVec: [1.1, 0.3], spin: 0.09 }
    ]
  },

  // 5. 槐树（羽状复叶：由 7 枚对称椭圆形小叶组成，捏碎时小叶各自散飞）
  pagoda_tree: {
    id: 'pagoda_tree',
    outline: 'M 0 -88 C -14 -76 -14 -54 0 -46 C 14 -54 14 -76 0 -88 Z M -6 -38 C -36 -46 -56 -34 -52 -20 C -42 -12 -20 -16 -6 -28 Z M 6 -38 C 36 -46 56 -34 52 -20 C 42 -12 20 -16 6 -28 Z M -6 -6 C -42 -14 -64 0 -58 14 C -46 22 -22 18 -6 4 Z M 6 -6 C 42 -14 64 0 58 14 C 46 22 22 18 6 4 Z M -6 28 C -36 22 -54 34 -48 46 C -36 52 -18 46 -6 36 Z M 6 28 C 36 22 54 34 48 46 C 36 52 18 46 6 36 Z',
    petiole: 'M 0 -46 L 0 92',
    veins: ['M 0 -46 L 0 60'],
    shards: [
      { path: 'M 0 -88 C -14 -76 -14 -54 0 -46 C 14 -54 14 -76 0 -88 Z', ejectVec: [0, -1.2], spin: 0.14 },
      { path: 'M -6 -38 C -36 -46 -56 -34 -52 -20 C -42 -12 -20 -16 -6 -28 Z', ejectVec: [-1.1, -0.5], spin: -0.16 },
      { path: 'M 6 -38 C 36 -46 56 -34 52 -20 C 42 -12 20 -16 6 -28 Z', ejectVec: [1.1, -0.5], spin: 0.16 },
      { path: 'M -6 -6 C -42 -14 -64 0 -58 14 C -46 22 -22 18 -6 4 Z', ejectVec: [-1.2, 0.3], spin: -0.14 },
      { path: 'M 6 -6 C 42 -14 64 0 58 14 C 46 22 22 18 6 4 Z', ejectVec: [1.2, 0.3], spin: 0.14 }
    ]
  },

  // 6. 银杏（经典扇形 + 顶部中央微凹，沿二分叉扇形脉裂成 4 瓣）
  ginkgo: {
    id: 'ginkgo',
    outline: 'M 0 54 C -36 32 -78 -2 -76 -42 C -74 -72 -38 -82 -6 -68 L 0 -50 L 6 -68 C 38 -82 74 -72 76 -42 C 78 -2 36 32 0 54 Z',
    petiole: 'M 0 54 Q -3 76 0 96',
    veins: ['M 0 54 L 0 -50', 'M 0 54 L -38 -70', 'M 0 54 L 38 -70', 'M 0 54 L -66 -38', 'M 0 54 L 66 -38'],
    shards: [
      { path: 'M 0 54 C -36 32 -78 -2 -76 -42 L -38 -70 Z', ejectVec: [-1.2, -0.2], spin: -0.12 },
      { path: 'M 0 54 L -38 -70 C -22 -76 -12 -72 -6 -68 L 0 -50 Z', ejectVec: [-0.5, -1.1], spin: -0.1 },
      { path: 'M 0 54 L 0 -50 L 6 -68 C 12 -72 22 -76 38 -70 Z', ejectVec: [0.5, -1.1], spin: 0.1 },
      { path: 'M 0 54 L 38 -70 L 76 -42 C 78 -2 36 32 0 54 Z', ejectVec: [1.2, -0.2], spin: 0.12 }
    ]
  },

  // 7. 鸡爪槭/红枫（掌状 5 深裂，星形五瓣各自脆断）
  red_maple: {
    id: 'red_maple',
    outline: 'M 0 50 L -24 58 L -18 32 L -74 36 L -34 8 L -84 -24 L -30 -20 L -46 -68 L -12 -34 L 0 -90 L 12 -34 L 46 -68 L 30 -20 L 84 -24 L 34 8 L 74 36 L 18 32 L 24 58 Z',
    petiole: 'M 0 50 Q 4 74 0 96',
    veins: ['M 0 50 L 0 -84', 'M 0 50 L -78 -22', 'M 0 50 L 78 -22', 'M 0 50 L -68 32', 'M 0 50 L 68 32'],
    shards: [
      { path: 'M 0 50 L -12 -34 L 0 -90 L 12 -34 Z', ejectVec: [0, -1.3], spin: 0.08 },
      { path: 'M 0 50 L -34 8 L -84 -24 L -30 -20 L -46 -68 L -12 -34 Z', ejectVec: [-1.1, -0.6], spin: -0.14 },
      { path: 'M 0 50 L 12 -34 L 46 -68 L 30 -20 L 84 -24 L 34 8 Z', ejectVec: [1.1, -0.6], spin: 0.14 },
      { path: 'M 0 50 L -24 58 L -18 32 L -74 36 L -34 8 Z', ejectVec: [-0.9, 0.7], spin: -0.12 },
      { path: 'M 0 50 L 34 8 L 74 36 L 18 32 L 24 58 Z', ejectVec: [0.9, 0.7], spin: 0.12 }
    ]
  },

  // 8. 鹅掌楸/马褂木（独特截头马褂形，十字四象限折断）
  tulip_tree: {
    id: 'tulip_tree',
    outline: 'M 0 60 C -36 62 -76 48 -72 18 L -42 2 L -68 -48 C -44 -58 -24 -42 0 -46 C 24 -42 44 -58 68 -48 L 42 2 L 72 18 C 76 48 36 62 0 60 Z',
    petiole: 'M 0 60 L 0 94',
    veins: ['M 0 60 L 0 -46', 'M 0 18 L -64 20', 'M 0 18 L 64 20', 'M 0 -10 L -58 -44', 'M 0 -10 L 58 -44'],
    shards: [
      { path: 'M 0 60 C -36 62 -76 48 -72 18 L -42 2 L 0 10 Z', ejectVec: [-1.0, 0.6], spin: -0.1 },
      { path: 'M 0 10 L -42 2 L -68 -48 C -44 -58 -24 -42 0 -46 Z', ejectVec: [-0.8, -0.9], spin: -0.12 },
      { path: 'M 0 -46 C 24 -42 44 -58 68 -48 L 42 2 L 0 10 Z', ejectVec: [0.8, -0.9], spin: 0.12 },
      { path: 'M 0 10 L 42 2 L 72 18 C 76 48 36 62 0 60 Z', ejectVec: [1.0, 0.6], spin: 0.1 }
    ]
  },

  // 9. 玉兰（倒卵状宽厚大叶，沿粗壮中脉折断）
  magnolia: {
    id: 'magnolia',
    outline: 'M 0 68 C -26 42 -58 -4 -52 -46 C -46 -76 -16 -88 0 -92 C 16 -88 46 -76 52 -46 C 58 -4 26 42 0 68 Z',
    petiole: 'M 0 68 L 0 94',
    veins: ['M 0 68 L 0 -88', 'M 0 24 L -36 -4', 'M 0 24 L 36 -4', 'M 0 -22 L -44 -48', 'M 0 -22 L 44 -48'],
    shards: [
      { path: 'M 0 68 C -26 42 -44 10 -48 -14 L 0 -6 Z', ejectVec: [-0.9, 0.5], spin: -0.08 },
      { path: 'M 0 -6 L -48 -14 C -54 -48 -30 -82 0 -92 Z', ejectVec: [-0.7, -0.9], spin: -0.1 },
      { path: 'M 0 -92 C 30 -82 54 -48 48 -14 L 0 -6 Z', ejectVec: [0.7, -0.9], spin: 0.1 },
      { path: 'M 0 -6 L 48 -14 C 44 10 26 42 0 68 Z', ejectVec: [0.9, 0.5], spin: 0.08 }
    ]
  },

  // 10. 雪松（簇生放射状针叶束，碎裂为冰晶针束飞散）
  cedar: {
    id: 'cedar',
    outline: 'M 0 52 L -62 -20 L -50 -28 L 0 36 L -38 -64 L -24 -68 L 0 28 L -6 -88 L 6 -88 L 0 28 L 24 -68 L 38 -64 L 0 36 L 50 -28 L 62 -20 Z',
    petiole: 'M -8 52 L 8 52 L 4 86 L -4 86 Z',
    veins: ['M 0 52 L 0 -84', 'M 0 52 L -56 -24', 'M 0 52 L 56 -24'],
    shards: [
      { path: 'M 0 52 L -62 -20 L -50 -28 L 0 36 Z', ejectVec: [-1.2, -0.3], spin: -0.16 },
      { path: 'M 0 36 L -38 -64 L -24 -68 L 0 28 Z', ejectVec: [-0.6, -1.1], spin: -0.14 },
      { path: 'M 0 28 L -6 -88 L 6 -88 Z', ejectVec: [0, -1.3], spin: 0.1 },
      { path: 'M 0 28 L 24 -68 L 38 -64 L 0 36 Z', ejectVec: [0.6, -1.1], spin: 0.14 },
      { path: 'M 0 36 L 50 -28 L 62 -20 L 0 52 Z', ejectVec: [1.2, -0.3], spin: 0.16 }
    ]
  },

  // 11. 龟背竹（羽状孔裂大叶，使用 evenodd 绘制天然孔洞，3段点击撕裂）
  monstera: {
    id: 'monstera',
    fillRule: 'evenodd',
    outline: 'M 0 66 C -48 64 -76 28 -74 -12 L -36 -18 L -70 -30 C -62 -64 -32 -86 0 -90 C 32 -86 62 -64 70 -30 L 36 -18 L 74 -12 C 76 28 48 64 0 66 Z M -32 24 A 12 7 -20 1 0 -10 18 A 12 7 -20 1 0 -32 24 Z M 32 24 A 12 7 20 1 1 10 18 A 12 7 20 1 1 32 24 Z M -28 -48 A 10 6 -25 1 0 -10 -54 A 10 6 -25 1 0 -28 -48 Z M 28 -48 A 10 6 25 1 1 10 -54 A 10 6 25 1 1 28 -48 Z',
    petiole: 'M 0 66 L 0 96',
    veins: ['M 0 66 L 0 -86', 'M 0 18 L -68 12', 'M 0 18 L 68 12', 'M 0 -26 L -62 -38', 'M 0 -26 L 62 -38'],
    shards: [
      { path: 'M 0 66 C -48 64 -76 28 -74 -12 L 0 -10 Z', ejectVec: [-1.0, 0.5], spin: -0.08 },
      { path: 'M 0 -10 L -70 -30 C -62 -64 -32 -86 0 -90 Z', ejectVec: [-0.8, -0.9], spin: -0.1 },
      { path: 'M 0 -90 C 32 -86 62 -64 70 -30 L 0 -10 Z', ejectVec: [0.8, -0.9], spin: 0.1 },
      { path: 'M 0 -10 L 74 -12 C 76 28 48 64 0 66 Z', ejectVec: [1.0, 0.5], spin: 0.08 }
    ]
  },

  // 12. 红杉/水杉（条形羽状小枝，对称细羽段折断）
  redwood: {
    id: 'redwood',
    outline: 'M 0 -92 L -14 -70 L -4 -66 L -34 -46 L -6 -40 L -48 -14 L -6 -8 L -42 22 L -6 26 L -28 52 L 0 58 L 28 52 L 6 26 L 42 22 L 6 -8 L 48 -14 L 6 -40 L 34 -46 L 4 -66 L 14 -70 Z',
    petiole: 'M 0 58 L 0 94',
    veins: ['M 0 58 L 0 -88'],
    shards: [
      { path: 'M 0 -92 L -14 -70 L -4 -66 L 0 -30 L 4 -66 L 14 -70 Z', ejectVec: [0, -1.2], spin: 0.1 },
      { path: 'M 0 -30 L -34 -46 L -48 -14 L 0 10 Z', ejectVec: [-1.1, -0.3], spin: -0.14 },
      { path: 'M 0 -30 L 34 -46 L 48 -14 L 0 10 Z', ejectVec: [1.1, -0.3], spin: 0.14 },
      { path: 'M 0 10 L -42 22 L -28 52 L 0 58 Z', ejectVec: [-0.9, 0.6], spin: -0.12 },
      { path: 'M 0 10 L 42 22 L 28 52 L 0 58 Z', ejectVec: [0.9, 0.6], spin: 0.12 }
    ]
  },

  // 13. 千年古银杏（SSR：巨型双瓣鎏金扇形，更深的中裂与波浪外缘）
  ancient_ginkgo: {
    id: 'ancient_ginkgo',
    outline: 'M 0 58 C -42 36 -86 -4 -84 -46 C -82 -78 -48 -90 -24 -78 C -14 -86 -8 -78 -4 -64 L 0 -36 L 4 -64 C 8 -78 14 -86 24 -78 C 48 -90 82 -78 84 -46 C 86 -4 42 36 0 58 Z',
    petiole: 'M 0 58 Q -4 80 0 98',
    veins: ['M 0 58 L 0 -36', 'M 0 58 L -42 -78', 'M 0 58 L 42 -78', 'M 0 58 L -72 -42', 'M 0 58 L 72 -42'],
    shards: [
      { path: 'M 0 58 C -42 36 -86 -4 -84 -46 L -42 -78 Z', ejectVec: [-1.3, -0.2], spin: -0.12 },
      { path: 'M 0 58 L -42 -78 C -24 -86 -10 -78 -4 -64 L 0 -36 Z', ejectVec: [-0.5, -1.2], spin: -0.1 },
      { path: 'M 0 58 L 0 -36 L 4 -64 C 10 -78 24 -86 42 -78 Z', ejectVec: [0.5, -1.2], spin: 0.1 },
      { path: 'M 0 58 L 42 -78 L 84 -46 C 86 -4 42 36 0 58 Z', ejectVec: [1.3, -0.2], spin: 0.12 }
    ]
  },

  // 14. 月光夜樱（SSR：锯齿卵形樱叶 + 伴生樱花瓣 accentPath）
  moonlight_sakura: {
    id: 'moonlight_sakura',
    outline: 'M 0 64 L -22 50 L -32 34 L -46 18 L -42 -4 L -50 -24 L -34 -46 L -22 -64 L 0 -90 L 22 -64 L 34 -46 L 50 -24 L 42 -4 L 46 18 L 32 34 L 22 50 Z',
    petiole: 'M 0 64 Q 3 80 0 94',
    veins: ['M 0 64 L 0 -84', 'M 0 28 L -38 8', 'M 0 28 L 38 8', 'M 0 -14 L -42 -32', 'M 0 -14 L 42 -32'],
    accentPath: 'M 28 -58 C 18 -72 24 -86 36 -80 L 38 -72 L 44 -76 C 54 -66 44 -50 28 -58 Z',
    shards: [
      { path: 'M 0 64 L -32 34 L -46 18 L 0 4 Z', ejectVec: [-1.0, 0.5], spin: -0.12 },
      { path: 'M 0 4 L -46 18 L -50 -24 L -22 -64 L 0 -90 Z', ejectVec: [-0.7, -1.0], spin: -0.14 },
      { path: 'M 0 -90 L 22 -64 L 50 -24 L 46 18 L 0 4 Z', ejectVec: [0.7, -1.0], spin: 0.14 },
      { path: 'M 0 4 L 46 18 L 32 34 L 0 64 Z', ejectVec: [1.0, 0.5], spin: 0.12 }
    ]
  }
};
```

---

## **3\. LeafRenderer.ts 核心预编译与渲染逻辑**

在初始化时将上述字符串一次性转为 Path2D，渲染时零字符串解析开销：

```ts
import { LEAF_PATHS, LeafPathConfig } from '../config/leafPaths.config';

interface CompiledLeaf {
  config: LeafPathConfig;
  outline: Path2D;
  petiole?: Path2D;
  veins: Path2D[];
  shards: { path: Path2D; ejectVec: [number, number]; spin: number }[];
  accent?: Path2D;
}

export class LeafRenderer {
  private cache = new Map<string, CompiledLeaf>();

  constructor() {
    for (const [id, cfg] of Object.entries(LEAF_PATHS)) {
      this.cache.set(id, {
        config: cfg,
        outline: new Path2D(cfg.outline),
        petiole: cfg.petiole ? new Path2D(cfg.petiole) : undefined,
        veins: cfg.veins.map((v) => new Path2D(v)),
        shards: cfg.shards.map((s) => ({
          path: new Path2D(s.path),
          ejectVec: s.ejectVec,
          spin: s.spin,
        })),
        accent: cfg.accentPath ? new Path2D(cfg.accentPath) : undefined,
      });
    }
  }

  /** 绘制完整或带裂纹状态的树叶 */
  public drawLeaf(
    ctx: CanvasRenderingContext2D,
    treeId: string,
    color: string,
    x: number,
    y: number,
    scale: number,
    rotation: number,
    crackLevel: number, // 0=完好, 1~2=多段点击裂纹深度
    isWet: boolean
  ) {
    const leaf = this.cache.get(treeId);
    if (!leaf) return;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);

    // 1. 绘制叶柄
    if (leaf.petiole) {
      ctx.strokeStyle = '#5C4033';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke(leaf.petiole);
    }

    // 2. 填充叶片主体（龟背竹使用 evenodd 抠出孔洞）
    ctx.fillStyle = color;
    ctx.fill(leaf.outline, leaf.config.fillRule ?? 'nonzero');

    // 3. 绘制自然叶脉（半透明浅色/深色）
    ctx.strokeStyle = 'rgba(60, 40, 20, 0.28)';
    ctx.lineWidth = 2.5;
    for (const v of leaf.veins) ctx.stroke(v);

    // 4. 多段点击裂纹态：沿叶脉高亮深色撕裂线
    if (crackLevel > 0) {
      ctx.strokeStyle = 'rgba(35, 20, 10, 0.85)';
      ctx.lineWidth = 2.5 + crackLevel * 1.5;
      ctx.setLineDash([8, 4]);
      const showCount = Math.min(leaf.veins.length, crackLevel * 2);
      for (let i = 0; i < showCount; i++) {
        ctx.stroke(leaf.veins[i]);
      }
      ctx.setLineDash([]);
    }

    // 5. 露水湿叶水珠高光
    if (isWet) {
      ctx.fillStyle = 'rgba(215, 245, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(-16, -12, 8, 0, Math.PI * 2);
      ctx.arc(14, 10, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. 伴生装饰（如月光夜樱花瓣）
    if (leaf.accent) {
      ctx.fillStyle = '#FFE4EC';
      ctx.fill(leaf.accent);
    }

    ctx.restore();
  }

  /** 获取预设碎片供 ObjectPool 生成飞散粒子 */
  public getShards(treeId: string) {
    return this.cache.get(treeId)?.shards ?? [];
  }
}
```

