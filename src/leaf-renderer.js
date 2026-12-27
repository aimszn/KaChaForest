/**
 * 《咔嚓森林：树叶捏压解压馆》v2.0
 * 14 种树叶归一化 Path2D 预编译渲染器 + 松果彩蛋渲染。
 *
 * 严格遵循规范：
 * - 归一化坐标系 [-100, 100]，重心 (0, 0)，叶尖向上，叶柄向下。
 * - 零持续离屏 Canvas。
 * - 严禁跨帧/跨上下文缓存 CanvasGradient。
 * - 仅使用默认 'source-over' 混合模式。
 */

export const LEAF_PATHS = {
  // 1. 法国梧桐（掌状浅裂，五角宽大，2段点击沿掌状主脉裂开）
  sycamore: {
    id: 'sycamore',
    outline:
      'M 0 58 C -25 65 -65 50 -78 22 L -52 12 L -86 -18 L -42 -26 L -50 -62 L -16 -46 L 0 -90 L 16 -46 L 50 -62 L 42 -26 L 86 -18 L 52 12 L 78 22 C 65 50 25 65 0 58 Z',
    petiole: 'M 0 58 Q -4 78 2 96',
    veins: [
      'M 0 58 L 0 -82',
      'M 0 38 L -72 -14',
      'M 0 38 L 72 -14',
      'M 0 48 L -64 22',
      'M 0 48 L 64 22',
    ],
    shards: [
      {
        path: 'M 0 58 L -64 22 L -78 22 L -52 12 L -86 -18 L 0 38 Z',
        ejectVec: [-1.1, 0.2],
        spin: -0.08,
      },
      {
        path: 'M 0 38 L -86 -18 L -42 -26 L -50 -62 L -16 -46 L 0 -90 Z',
        ejectVec: [-0.7, -0.9],
        spin: -0.12,
      },
      {
        path: 'M 0 -90 L 16 -46 L 50 -62 L 42 -26 L 86 -18 L 0 38 Z',
        ejectVec: [0.7, -0.9],
        spin: 0.12,
      },
      {
        path: 'M 0 38 L 86 -18 L 52 12 L 78 22 L 0 58 Z',
        ejectVec: [1.1, 0.2],
        spin: 0.08,
      },
    ],
  },

  // 2. 垂柳（狭长披针形，沿中脉纵向撕裂成细条）
  weeping_willow: {
    id: 'weeping_willow',
    outline: 'M 0 72 C -18 35 -20 -25 0 -92 C 20 -25 18 35 0 72 Z',
    petiole: 'M 0 72 Q 3 84 0 96',
    veins: [
      'M 0 72 L 0 -86',
      'M 0 20 L -11 -5',
      'M 0 20 L 11 -5',
      'M 0 -20 L -10 -42',
      'M 0 -20 L 10 -42',
    ],
    shards: [
      {
        path: 'M 0 72 C -18 35 -20 5 -12 -10 L 0 0 Z',
        ejectVec: [-0.9, 0.4],
        spin: -0.15,
      },
      {
        path: 'M 0 0 L -12 -10 C -14 -40 -8 -65 0 -92 Z',
        ejectVec: [-0.6, -1.0],
        spin: -0.18,
      },
      {
        path: 'M 0 -92 C 8 -65 14 -40 12 -10 L 0 0 Z',
        ejectVec: [0.6, -1.0],
        spin: 0.18,
      },
      {
        path: 'M 0 0 L 12 -10 C 20 5 18 35 0 72 Z',
        ejectVec: [0.9, 0.4],
        spin: 0.15,
      },
    ],
  },

  // 3. 白杨（宽卵形波状齿，放射状碎裂）
  poplar: {
    id: 'poplar',
    outline:
      'M 0 60 C -38 62 -68 32 -62 -8 C -56 -42 -28 -68 0 -86 C 28 -68 56 -42 62 -8 C 68 32 38 62 0 60 Z',
    petiole: 'M 0 60 L 0 94',
    veins: [
      'M 0 60 L 0 -80',
      'M 0 32 L -48 10',
      'M 0 32 L 48 10',
      'M 0 -5 L -44 -28',
      'M 0 -5 L 44 -28',
    ],
    shards: [
      {
        path: 'M 0 60 C -38 62 -68 32 -62 -8 L 0 12 Z',
        ejectVec: [-1.0, 0.5],
        spin: -0.1,
      },
      {
        path: 'M 0 12 L -62 -8 C -56 -42 -28 -68 0 -86 Z',
        ejectVec: [-0.8, -0.8],
        spin: -0.12,
      },
      {
        path: 'M 0 -86 C 28 -68 56 -42 62 -8 L 0 12 Z',
        ejectVec: [0.8, -0.8],
        spin: 0.12,
      },
      {
        path: 'M 0 12 L 62 -8 C 68 32 38 62 0 60 Z',
        ejectVec: [1.0, 0.5],
        spin: 0.1,
      },
    ],
  },

  // 4. 樟树（卵状椭圆形，典型三出脉折断）
  camphor: {
    id: 'camphor',
    outline:
      'M 0 66 C -32 52 -50 12 -42 -26 C -34 -56 -12 -74 0 -90 C 12 -74 34 -56 42 -26 C 50 12 32 52 0 66 Z',
    petiole: 'M 0 66 Q -2 80 0 94',
    veins: [
      'M 0 66 L 0 -84',
      'M 0 42 Q -32 10 -36 -28',
      'M 0 42 Q 32 10 36 -28',
    ],
    shards: [
      {
        path: 'M 0 66 C -32 52 -50 12 -42 -26 Q -32 10 0 42 Z',
        ejectVec: [-1.1, 0.3],
        spin: -0.09,
      },
      {
        path: 'M 0 42 Q -32 10 -42 -26 C -34 -56 -12 -74 0 -90 Z',
        ejectVec: [-0.5, -1.0],
        spin: -0.11,
      },
      {
        path: 'M 0 -90 C 12 -74 34 -56 42 -26 Q 32 10 0 42 Z',
        ejectVec: [0.5, -1.0],
        spin: 0.11,
      },
      {
        path: 'M 0 42 Q 32 10 42 -26 C 50 12 32 52 0 66 Z',
        ejectVec: [1.1, 0.3],
        spin: 0.09,
      },
    ],
  },

  // 5. 槐树（羽状复叶：7 枚对称小叶，捏碎时小叶各自散飞）
  pagoda_tree: {
    id: 'pagoda_tree',
    outline:
      'M 0 -88 C -14 -76 -14 -54 0 -46 C 14 -54 14 -76 0 -88 Z M -6 -38 C -36 -46 -56 -34 -52 -20 C -42 -12 -20 -16 -6 -28 Z M 6 -38 C 36 -46 56 -34 52 -20 C 42 -12 20 -16 6 -28 Z M -6 -6 C -42 -14 -64 0 -58 14 C -46 22 -22 18 -6 4 Z M 6 -6 C 42 -14 64 0 58 14 C 46 22 22 18 6 4 Z M -6 28 C -36 22 -54 34 -48 46 C -36 52 -18 46 -6 36 Z M 6 28 C 36 22 54 34 48 46 C 36 52 18 46 6 36 Z',
    petiole: 'M 0 -46 L 0 92',
    veins: ['M 0 -46 L 0 60'],
    shards: [
      {
        path: 'M 0 -88 C -14 -76 -14 -54 0 -46 C 14 -54 14 -76 0 -88 Z',
        ejectVec: [0, -1.2],
        spin: 0.14,
      },
      {
        path: 'M -6 -38 C -36 -46 -56 -34 -52 -20 C -42 -12 -20 -16 -6 -28 Z',
        ejectVec: [-1.1, -0.5],
        spin: -0.16,
      },
      {
        path: 'M 6 -38 C 36 -46 56 -34 52 -20 C 42 -12 20 -16 6 -28 Z',
        ejectVec: [1.1, -0.5],
        spin: 0.16,
      },
      {
        path: 'M -6 -6 C -42 -14 -64 0 -58 14 C -46 22 -22 18 -6 4 Z',
        ejectVec: [-1.2, 0.3],
        spin: -0.14,
      },
      {
        path: 'M 6 -6 C 42 -14 64 0 58 14 C 46 22 22 18 6 4 Z',
        ejectVec: [1.2, 0.3],
        spin: 0.14,
      },
    ],
  },

  // 6. 银杏（经典扇形 + 顶部中央微凹，沿二分叉扇形脉裂成 4 瓣）
  ginkgo: {
    id: 'ginkgo',
    outline:
      'M 0 56 C -32 34 -74 6 -78 -36 C -74 -58 -60 -70 -44 -68 C -32 -78 -18 -72 -8 -62 L -1 -46 L 8 -66 C 22 -78 40 -76 52 -66 C 68 -70 80 -54 78 -34 C 74 4 36 32 0 56 Z',
    petiole: 'M 0 56 Q -7 76 -2 98',
    veins: [
      'M 0 56 Q -2 10 -1 -46',
      'M 0 56 Q -18 8 -34 -34',
      'M -34 -34 L -48 -64',
      'M -34 -34 L -20 -66',
      'M 0 56 Q 18 6 36 -34',
      'M 36 -34 L 50 -64',
      'M 36 -34 L 22 -68',
      'M 0 56 Q -34 18 -64 -26',
      'M 0 56 Q 36 16 66 -24',
    ],
    shards: [
      {
        path: 'M 0 54 C -36 32 -78 -2 -76 -42 L -38 -70 Z',
        ejectVec: [-1.2, -0.2],
        spin: -0.12,
      },
      {
        path: 'M 0 54 L -38 -70 C -22 -76 -12 -72 -6 -68 L 0 -50 Z',
        ejectVec: [-0.5, -1.1],
        spin: -0.1,
      },
      {
        path: 'M 0 54 L 0 -50 L 6 -68 C 12 -72 22 -76 38 -70 Z',
        ejectVec: [0.5, -1.1],
        spin: 0.1,
      },
      {
        path: 'M 0 54 L 38 -70 L 76 -42 C 78 -2 36 32 0 54 Z',
        ejectVec: [1.2, -0.2],
        spin: 0.12,
      },
    ],
  },

  // 7. 鸡爪槭/红枫（掌状 5 深裂，星形五瓣各自脆断）
  red_maple: {
    id: 'red_maple',
    outline:
      'M 0 50 L -24 58 L -18 32 L -74 36 L -34 8 L -84 -24 L -30 -20 L -46 -68 L -12 -34 L 0 -90 L 12 -34 L 46 -68 L 30 -20 L 84 -24 L 34 8 L 74 36 L 18 32 L 24 58 Z',
    petiole: 'M 0 50 Q 4 74 0 96',
    veins: [
      'M 0 50 L 0 -84',
      'M 0 50 L -78 -22',
      'M 0 50 L 78 -22',
      'M 0 50 L -68 32',
      'M 0 50 L 68 32',
    ],
    shards: [
      {
        path: 'M 0 50 L -12 -34 L 0 -90 L 12 -34 Z',
        ejectVec: [0, -1.3],
        spin: 0.08,
      },
      {
        path: 'M 0 50 L -34 8 L -84 -24 L -30 -20 L -46 -68 L -12 -34 Z',
        ejectVec: [-1.1, -0.6],
        spin: -0.14,
      },
      {
        path: 'M 0 50 L 12 -34 L 46 -68 L 30 -20 L 84 -24 L 34 8 Z',
        ejectVec: [1.1, -0.6],
        spin: 0.14,
      },
      {
        path: 'M 0 50 L -24 58 L -18 32 L -74 36 L -34 8 Z',
        ejectVec: [-0.9, 0.7],
        spin: -0.12,
      },
      {
        path: 'M 0 50 L 34 8 L 74 36 L 18 32 L 24 58 Z',
        ejectVec: [0.9, 0.7],
        spin: 0.12,
      },
    ],
  },

  // 8. 鹅掌楸/马褂木（独特截头马褂形，十字四象限折断）
  tulip_tree: {
    id: 'tulip_tree',
    outline:
      'M 0 60 C -36 62 -76 48 -72 18 L -42 2 L -68 -48 C -44 -58 -24 -42 0 -46 C 24 -42 44 -58 68 -48 L 42 2 L 72 18 C 76 48 36 62 0 60 Z',
    petiole: 'M 0 60 L 0 94',
    veins: [
      'M 0 60 L 0 -46',
      'M 0 18 L -64 20',
      'M 0 18 L 64 20',
      'M 0 -10 L -58 -44',
      'M 0 -10 L 58 -44',
    ],
    shards: [
      {
        path: 'M 0 60 C -36 62 -76 48 -72 18 L -42 2 L 0 10 Z',
        ejectVec: [-1.0, 0.6],
        spin: -0.1,
      },
      {
        path: 'M 0 10 L -42 2 L -68 -48 C -44 -58 -24 -42 0 -46 Z',
        ejectVec: [-0.8, -0.9],
        spin: -0.12,
      },
      {
        path: 'M 0 -46 C 24 -42 44 -58 68 -48 L 42 2 L 0 10 Z',
        ejectVec: [0.8, -0.9],
        spin: 0.12,
      },
      {
        path: 'M 0 10 L 42 2 L 72 18 C 76 48 36 62 0 60 Z',
        ejectVec: [1.0, 0.6],
        spin: 0.1,
      },
    ],
  },

  // 9. 玉兰（倒卵状宽厚大叶，沿粗壮中脉折断）
  magnolia: {
    id: 'magnolia',
    outline:
      'M 0 68 C -26 42 -58 -4 -52 -46 C -46 -76 -16 -88 0 -92 C 16 -88 46 -76 52 -46 C 58 -4 26 42 0 68 Z',
    petiole: 'M 0 68 L 0 94',
    veins: [
      'M 0 68 L 0 -88',
      'M 0 24 L -36 -4',
      'M 0 24 L 36 -4',
      'M 0 -22 L -44 -48',
      'M 0 -22 L 44 -48',
    ],
    shards: [
      {
        path: 'M 0 68 C -26 42 -44 10 -48 -14 L 0 -6 Z',
        ejectVec: [-0.9, 0.5],
        spin: -0.08,
      },
      {
        path: 'M 0 -6 L -48 -14 C -54 -48 -30 -82 0 -92 Z',
        ejectVec: [-0.7, -0.9],
        spin: -0.1,
      },
      {
        path: 'M 0 -92 C 30 -82 54 -48 48 -14 L 0 -6 Z',
        ejectVec: [0.7, -0.9],
        spin: 0.1,
      },
      {
        path: 'M 0 -6 L 48 -14 C 44 10 26 42 0 68 Z',
        ejectVec: [0.9, 0.5],
        spin: 0.08,
      },
    ],
  },

  // 10. 雪松（簇生放射状针叶束，碎裂为冰晶针束飞散）
  cedar: {
    id: 'cedar',
    outline:
      'M 0 52 L -62 -20 L -50 -28 L 0 36 L -38 -64 L -24 -68 L 0 28 L -6 -88 L 6 -88 L 0 28 L 24 -68 L 38 -64 L 0 36 L 50 -28 L 62 -20 Z',
    petiole: 'M -8 52 L 8 52 L 4 86 L -4 86 Z',
    veins: ['M 0 52 L 0 -84', 'M 0 52 L -56 -24', 'M 0 52 L 56 -24'],
    shards: [
      {
        path: 'M 0 52 L -62 -20 L -50 -28 L 0 36 Z',
        ejectVec: [-1.2, -0.3],
        spin: -0.16,
      },
      {
        path: 'M 0 36 L -38 -64 L -24 -68 L 0 28 Z',
        ejectVec: [-0.6, -1.1],
        spin: -0.14,
      },
      {
        path: 'M 0 28 L -6 -88 L 6 -88 Z',
        ejectVec: [0, -1.3],
        spin: 0.1,
      },
      {
        path: 'M 0 28 L 24 -68 L 38 -64 L 0 36 Z',
        ejectVec: [0.6, -1.1],
        spin: 0.14,
      },
      {
        path: 'M 0 36 L 50 -28 L 62 -20 L 0 52 Z',
        ejectVec: [1.2, -0.3],
        spin: 0.16,
      },
    ],
  },

  // 11. 龟背竹（羽状孔裂大叶，evenodd 镂空天然孔洞，3段点击撕裂）
  monstera: {
    id: 'monstera',
    fillRule: 'evenodd',
    outline:
      'M 0 66 C -48 64 -76 28 -74 -12 L -36 -18 L -70 -30 C -62 -64 -32 -86 0 -90 C 32 -86 62 -64 70 -30 L 36 -18 L 74 -12 C 76 28 48 64 0 66 Z M -32 24 A 12 7 -20 1 0 -10 18 A 12 7 -20 1 0 -32 24 Z M 32 24 A 12 7 20 1 1 10 18 A 12 7 20 1 1 32 24 Z M -28 -48 A 10 6 -25 1 0 -10 -54 A 10 6 -25 1 0 -28 -48 Z M 28 -48 A 10 6 25 1 1 10 -54 A 10 6 25 1 1 28 -48 Z',
    petiole: 'M 0 66 L 0 96',
    veins: [
      'M 0 66 L 0 -86',
      'M 0 18 L -68 12',
      'M 0 18 L 68 12',
      'M 0 -26 L -62 -38',
      'M 0 -26 L 62 -38',
    ],
    shards: [
      {
        path: 'M 0 66 C -48 64 -76 28 -74 -12 L 0 -10 Z',
        ejectVec: [-1.0, 0.5],
        spin: -0.08,
      },
      {
        path: 'M 0 -10 L -70 -30 C -62 -64 -32 -86 0 -90 Z',
        ejectVec: [-0.8, -0.9],
        spin: -0.1,
      },
      {
        path: 'M 0 -90 C 32 -86 62 -64 70 -30 L 0 -10 Z',
        ejectVec: [0.8, -0.9],
        spin: 0.1,
      },
      {
        path: 'M 0 -10 L 74 -12 C 76 28 48 64 0 66 Z',
        ejectVec: [1.0, 0.5],
        spin: 0.08,
      },
    ],
  },

  // 12. 红杉/水杉（条形羽状小枝，对称细羽段折断）
  redwood: {
    id: 'redwood',
    outline:
      'M 0 -92 L -14 -70 L -4 -66 L -34 -46 L -6 -40 L -48 -14 L -6 -8 L -42 22 L -6 26 L -28 52 L 0 58 L 28 52 L 6 26 L 42 22 L 6 -8 L 48 -14 L 6 -40 L 34 -46 L 4 -66 L 14 -70 Z',
    petiole: 'M 0 58 L 0 94',
    veins: ['M 0 58 L 0 -88'],
    shards: [
      {
        path: 'M 0 -92 L -14 -70 L -4 -66 L 0 -30 L 4 -66 L 14 -70 Z',
        ejectVec: [0, -1.2],
        spin: 0.1,
      },
      {
        path: 'M 0 -30 L -34 -46 L -48 -14 L 0 10 Z',
        ejectVec: [-1.1, -0.3],
        spin: -0.14,
      },
      {
        path: 'M 0 -30 L 34 -46 L 48 -14 L 0 10 Z',
        ejectVec: [1.1, -0.3],
        spin: 0.14,
      },
      {
        path: 'M 0 10 L -42 22 L -28 52 L 0 58 Z',
        ejectVec: [-0.9, 0.6],
        spin: -0.12,
      },
      {
        path: 'M 0 10 L 42 22 L 28 52 L 0 58 Z',
        ejectVec: [0.9, 0.6],
        spin: 0.12,
      },
    ],
  },

  // 13. 千年古银杏（SSR：巨型双瓣鎏金扇形，更深的中裂与波浪外缘）
  ancient_ginkgo: {
    id: 'ancient_ginkgo',
    outline:
      'M 0 58 C -38 38 -84 2 -86 -42 C -82 -70 -62 -86 -40 -76 C -26 -86 -14 -76 -5 -60 L 1 -36 L 7 -64 C 18 -80 34 -88 48 -76 C 68 -84 86 -66 84 -40 C 80 0 42 36 0 58 Z',
    petiole: 'M 0 58 Q -8 80 -2 100',
    veins: [
      'M 0 58 Q -2 12 1 -36',
      'M 0 58 Q -20 6 -38 -38',
      'M -38 -38 L -54 -72',
      'M -38 -38 L -24 -74',
      'M 0 58 Q 20 8 40 -36',
      'M 40 -36 L 56 -70',
      'M 40 -36 L 26 -72',
      'M 0 58 Q -38 14 -72 -38',
      'M 0 58 Q 38 12 72 -34',
    ],
    shards: [
      {
        path: 'M 0 58 C -42 36 -86 -4 -84 -46 L -42 -78 Z',
        ejectVec: [-1.3, -0.2],
        spin: -0.12,
      },
      {
        path: 'M 0 58 L -42 -78 C -24 -86 -10 -78 -4 -64 L 0 -36 Z',
        ejectVec: [-0.5, -1.2],
        spin: -0.1,
      },
      {
        path: 'M 0 58 L 0 -36 L 4 -64 C 10 -78 24 -86 42 -78 Z',
        ejectVec: [0.5, -1.2],
        spin: 0.1,
      },
      {
        path: 'M 0 58 L 42 -78 L 84 -46 C 86 -4 42 36 0 58 Z',
        ejectVec: [1.3, -0.2],
        spin: 0.12,
      },
    ],
  },

  // 14. 月光夜樱（SSR：锯齿卵形樱叶 + 伴生樱花瓣 accentPath）
  moonlight_sakura: {
    id: 'moonlight_sakura',
    outline:
      'M 0 64 L -22 50 L -32 34 L -46 18 L -42 -4 L -50 -24 L -34 -46 L -22 -64 L 0 -90 L 22 -64 L 34 -46 L 50 -24 L 42 -4 L 46 18 L 32 34 L 22 50 Z',
    petiole: 'M 0 64 Q 3 80 0 94',
    veins: [
      'M 0 64 L 0 -84',
      'M 0 28 L -38 8',
      'M 0 28 L 38 8',
      'M 0 -14 L -42 -32',
      'M 0 -14 L 42 -32',
    ],
    accentPath:
      'M 28 -58 C 18 -72 24 -86 36 -80 L 38 -72 L 44 -76 C 54 -66 44 -50 28 -58 Z',
    shards: [
      {
        path: 'M 0 64 L -32 34 L -46 18 L 0 4 Z',
        ejectVec: [-1.0, 0.5],
        spin: -0.12,
      },
      {
        path: 'M 0 4 L -46 18 L -50 -24 L -22 -64 L 0 -90 Z',
        ejectVec: [-0.7, -1.0],
        spin: -0.14,
      },
      {
        path: 'M 0 -90 L 22 -64 L 50 -24 L 46 18 L 0 4 Z',
        ejectVec: [0.7, -1.0],
        spin: 0.14,
      },
      {
        path: 'M 0 4 L 46 18 L 32 34 L 0 64 Z',
        ejectVec: [1.0, 0.5],
        spin: 0.12,
      },
    ],
  },
};

function makePath(d) {
  if (typeof Path2D === 'function' && d) {
    return new Path2D(d);
  }
  return null;
}

export class LeafRenderer {
  constructor() {
    this.cache = new Map();
    this._compileAll();
  }

  _compileAll() {
    const entries = Object.entries(LEAF_PATHS);
    for (let i = 0; i < entries.length; i++) {
      const id = entries[i][0];
      const cfg = entries[i][1];
      this.cache.set(id, {
        config: cfg,
        outline: makePath(cfg.outline),
        petiole: cfg.petiole ? makePath(cfg.petiole) : null,
        veins: cfg.veins.map((v) => makePath(v)),
        shards: cfg.shards.map((s) => ({
          path: makePath(s.path),
          rawPath: s.path,
          ejectVec: s.ejectVec,
          spin: s.spin,
        })),
        accent: cfg.accentPath ? makePath(cfg.accentPath) : null,
      });
    }
  }

  _ensureCompiled(treeId) {
    let leaf = this.cache.get(treeId);
    if (!leaf) return null;
    if (!leaf.outline && typeof Path2D === 'function') {
      this.cache.clear();
      this._compileAll();
      leaf = this.cache.get(treeId);
    }
    return leaf;
  }

  /**
   * 绘制完整 / 多段裂纹 / 露水 / 鎏金 / 树王 / 蓄力震颤状态的树叶。
   */
  drawLeaf(
    ctx,
    treeId,
    color,
    x,
    y,
    scale,
    rotation,
    crackLevel = 0,
    isWet = false,
    opts = {}
  ) {
    const leaf = this._ensureCompiled(treeId) || this._ensureCompiled('ginkgo');
    if (!leaf || !leaf.outline || !ctx) return;

    const isGolden = Boolean(opts.isGolden);
    const isFever = Boolean(opts.isFever);
    const isKing = Boolean(opts.isKing);
    const silhouette = Boolean(opts.silhouette);
    const holdCharge = Math.max(0, Math.min(1, Number(opts.holdCharge) || 0));
    const pulseTime = Number(opts.pulseTime) || 0;
    const baseAlpha = opts.alpha !== undefined ? opts.alpha : 1;
    const fillRule = leaf.config.fillRule || 'nonzero';
    const shadowAlpha = opts.shadowAlpha !== undefined ? opts.shadowAlpha : 0.22;

    // 蓄力紧缩与微颤
    let tremorX = 0;
    let tremorY = 0;
    let squeezeX = 1;
    let squeezeY = 1;
    if (holdCharge > 0) {
      const freq = 36 + holdCharge * 38;
      const amp = (1.5 + holdCharge * 5.2) * Math.max(0.55, scale);
      tremorX = Math.sin(pulseTime * freq * 1.13 + x * 0.1) * amp;
      tremorY = Math.cos(pulseTime * freq * 1.37 + y * 0.1) * amp * 0.85;
      squeezeX = 1 - holdCharge * 0.14;
      squeezeY = 1 - holdCharge * 0.11;
    }

    ctx.save();
    if (baseAlpha < 1) {
      ctx.globalAlpha = Math.max(0, Math.min(1, baseAlpha));
    }
    ctx.translate(x + tremorX, y + tremorY);

    // 1. 树王巨叶金色皇冠光晕与呼吸脉冲环
    if (isKing && !silhouette) {
      const pulse = 0.5 + 0.5 * Math.sin(pulseTime * 3.4);
      const auraR = (96 + pulse * 14 + holdCharge * 18) * scale;
      const auraGrad = ctx.createRadialGradient(0, 0, auraR * 0.18, 0, 0, auraR);
      auraGrad.addColorStop(0, 'rgba(255, 224, 120, 0.42)');
      auraGrad.addColorStop(0.55, 'rgba(245, 190, 68, 0.18)');
      auraGrad.addColorStop(1, 'rgba(245, 190, 68, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      // 外圈柔和脉冲细环
      ctx.strokeStyle = `rgba(255, 232, 150, ${0.28 + pulse * 0.3})`;
      ctx.lineWidth = Math.max(2, 2.6 * scale * 0.65);
      ctx.beginPath();
      ctx.arc(0, 0, (82 + pulse * 12) * scale, 0, Math.PI * 2);
      ctx.stroke();

      // 轻微环绕星点
      ctx.fillStyle = 'rgba(255, 245, 196, 0.88)';
      for (let i = 0; i < 6; i++) {
        const a = pulseTime * 0.85 + (i * Math.PI) / 3;
        const dist = (78 + Math.sin(pulseTime * 2.5 + i) * 7) * scale;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, 3.2 * Math.max(0.7, scale * 0.55), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if ((isGolden || isFever) && !silhouette) {
      const gPulse = 0.5 + 0.5 * Math.sin(pulseTime * 4.5 + x * 0.05);
      const auraR = (84 + gPulse * 10) * scale;
      const gAura = ctx.createRadialGradient(0, 0, auraR * 0.12, 0, 0, auraR);
      gAura.addColorStop(0, isGolden ? 'rgba(255, 224, 96, 0.36)' : 'rgba(255, 210, 90, 0.24)');
      gAura.addColorStop(1, 'rgba(255, 210, 90, 0)');
      ctx.fillStyle = gAura;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.rotate(rotation);
    ctx.scale(scale * squeezeX, scale * squeezeY);

    // 2. 柔和投影（无 shadowBlur，纯几何位移阴影）
    if (!silhouette && shadowAlpha > 0) {
      ctx.save();
      ctx.translate(6, 11);
      ctx.fillStyle = `rgba(42, 30, 18, ${shadowAlpha})`;
      ctx.fill(leaf.outline, fillRule);
      ctx.restore();
    }

    // 3. 叶柄
    if (leaf.petiole) {
      ctx.strokeStyle = silhouette
        ? 'rgba(138, 124, 106, 0.42)'
        : isGolden
          ? '#9E7420'
          : '#5C4033';
      ctx.lineWidth = treeId === 'cedar' ? 1 : 4.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (treeId === 'cedar') {
        ctx.fillStyle = silhouette ? 'rgba(138, 124, 106, 0.42)' : '#6C503C';
        ctx.fill(leaf.petiole);
      } else {
        ctx.stroke(leaf.petiole);
      }
    }

    // 4. 叶片主体填充（每帧局部新建渐变，绝不缓存 CanvasGradient）
    if (silhouette) {
      ctx.fillStyle = color || 'rgba(164, 152, 134, 0.42)';
      ctx.fill(leaf.outline, fillRule);
      ctx.strokeStyle = 'rgba(130, 116, 98, 0.35)';
      ctx.lineWidth = 2.2;
      ctx.stroke(leaf.outline);
      ctx.strokeStyle = 'rgba(248, 242, 232, 0.28)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < leaf.veins.length; i++) {
        if (leaf.veins[i]) ctx.stroke(leaf.veins[i]);
      }
      ctx.restore();
      return;
    }

    ctx.fillStyle = color || '#D9A74A';
    ctx.fill(leaf.outline, fillRule);

    // 暖色立体高光渐变叠层
    const shadeGrad = ctx.createLinearGradient(-68, -78, 70, 66);
    if (isGolden) {
      shadeGrad.addColorStop(0, 'rgba(255, 252, 210, 0.56)');
      shadeGrad.addColorStop(0.45, 'rgba(255, 215, 72, 0.14)');
      shadeGrad.addColorStop(1, 'rgba(160, 102, 14, 0.32)');
    } else if (isWet) {
      shadeGrad.addColorStop(0, 'rgba(220, 248, 255, 0.34)');
      shadeGrad.addColorStop(0.5, 'rgba(180, 224, 232, 0.06)');
      shadeGrad.addColorStop(1, 'rgba(24, 48, 52, 0.22)');
    } else {
      shadeGrad.addColorStop(0, 'rgba(255, 246, 218, 0.30)');
      shadeGrad.addColorStop(0.48, 'rgba(255, 246, 218, 0)');
      shadeGrad.addColorStop(1, 'rgba(52, 28, 12, 0.24)');
    }
    ctx.fillStyle = shadeGrad;
    ctx.fill(leaf.outline, fillRule);

    // 逆光半透叶缘高光（轻微内缩受光感，零 shadowBlur）
    ctx.save();
    ctx.globalAlpha *= isGolden || isKing ? 0.48 : 0.24;
    ctx.strokeStyle = isWet ? '#E4FAFF' : isGolden || isKing ? '#FFFBE0' : '#FFF4D4';
    ctx.lineWidth = isKing ? 2.4 : 1.6;
    ctx.translate(-1.2, -1.6);
    ctx.stroke(leaf.outline);
    ctx.restore();

    // 外边缘柔和描边 / 鎏金流光边 / 树王金边
    if (isGolden || isFever || isKing) {
      ctx.strokeStyle = isKing ? '#FFF0A6' : isGolden ? '#FFE98A' : 'rgba(255, 230, 130, 0.9)';
      ctx.lineWidth = isKing ? 4.4 : 3.2;
      ctx.lineJoin = 'round';
      ctx.stroke(leaf.outline);
    } else {
      ctx.strokeStyle = 'rgba(72, 46, 22, 0.22)';
      ctx.lineWidth = 1.8;
      ctx.lineJoin = 'round';
      ctx.stroke(leaf.outline);
    }

    // 5. 自然叶脉
    if (isGolden || isFever || isKing) {
      ctx.strokeStyle = 'rgba(255, 244, 178, 0.86)';
      ctx.lineWidth = isKing ? 3.2 : 2.6;
    } else {
      ctx.strokeStyle = 'rgba(60, 38, 18, 0.28)';
      ctx.lineWidth = 2.4;
    }
    ctx.lineCap = 'round';
    for (let i = 0; i < leaf.veins.length; i++) {
      if (leaf.veins[i]) ctx.stroke(leaf.veins[i]);
    }

    // 细微受光高光脉（仅中心主脉提亮一点手感）
    if (leaf.veins[0] && !isGolden && !isFever) {
      ctx.strokeStyle = 'rgba(255, 246, 214, 0.24)';
      ctx.lineWidth = 1.3;
      ctx.stroke(leaf.veins[0]);
    }

    // 6. 多段点击裂纹态：沿叶脉高亮深色撕裂线 + 细碎锯齿裂纹
    if (crackLevel > 0) {
      const clampedCrack = Math.min(3, crackLevel);
      ctx.strokeStyle = isGolden ? 'rgba(92, 52, 8, 0.88)' : 'rgba(34, 18, 8, 0.86)';
      ctx.lineWidth = 2.4 + clampedCrack * 1.4;
      ctx.lineCap = 'round';
      ctx.setLineDash([9, 4]);
      const showCount = Math.min(leaf.veins.length, clampedCrack * 2);
      for (let i = 0; i < showCount; i++) {
        if (leaf.veins[i]) ctx.stroke(leaf.veins[i]);
      }
      ctx.setLineDash([]);

      // 额外横切折痕锯齿，强化脆裂错位感
      ctx.strokeStyle = 'rgba(255, 240, 210, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-22 * clampedCrack * 0.45, -10);
      ctx.lineTo(-4, -2);
      ctx.lineTo(14 * clampedCrack * 0.4, -14);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(36, 18, 8, 0.78)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-22 * clampedCrack * 0.45, -7);
      ctx.lineTo(-4, 1);
      ctx.lineTo(14 * clampedCrack * 0.4, -11);
      if (clampedCrack >= 2) {
        ctx.moveTo(-30, 18);
        ctx.lineTo(-8, 12);
        ctx.lineTo(6, 22);
        ctx.lineTo(28, 14);
      }
      ctx.stroke();
    }

    // 7. 露水湿叶水珠（晶莹剔透带高光）
    if (isWet) {
      const drops = [
        { dx: -19, dy: -16, r: 9.2 },
        { dx: 16, dy: 12, r: 6.8 },
        { dx: -6, dy: 24, r: 5.0 },
      ];
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        // 水珠底部微影
        ctx.fillStyle = 'rgba(24, 58, 72, 0.24)';
        ctx.beginPath();
        ctx.arc(d.dx + 1.5, d.dy + 2.5, d.r, 0, Math.PI * 2);
        ctx.fill();
        // 水珠本体渐变
        const dg = ctx.createRadialGradient(
          d.dx - d.r * 0.32,
          d.dy - d.r * 0.34,
          d.r * 0.12,
          d.dx,
          d.dy,
          d.r
        );
        dg.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
        dg.addColorStop(0.35, 'rgba(204, 244, 255, 0.86)');
        dg.addColorStop(1, 'rgba(116, 198, 224, 0.62)');
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.arc(d.dx, d.dy, d.r, 0, Math.PI * 2);
        ctx.fill();
        // 亮白高光点
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.beginPath();
        ctx.arc(d.dx - d.r * 0.34, d.dy - d.r * 0.34, Math.max(1.5, d.r * 0.24), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 8. 冰霜晶边（黑森林第5关 / 覆霜落叶）
    if (opts.isFrosted) {
      ctx.strokeStyle = 'rgba(218, 244, 255, 0.92)';
      ctx.lineWidth = 4.2;
      ctx.lineJoin = 'round';
      ctx.stroke(leaf.outline);
      ctx.fillStyle = 'rgba(230, 248, 255, 0.78)';
      const crystals = [
        { cx: -28, cy: -22, r: 5 },
        { cx: 24, cy: -14, r: 4.5 },
        { cx: -12, cy: 18, r: 4 },
        { cx: 18, cy: 24, r: 3.5 },
      ];
      for (let i = 0; i < crystals.length; i++) {
        const c = crystals[i];
        ctx.beginPath();
        ctx.moveTo(c.cx, c.cy - c.r);
        ctx.lineTo(c.cx + c.r * 0.7, c.cy);
        ctx.lineTo(c.cx, c.cy + c.r);
        ctx.lineTo(c.cx - c.r * 0.7, c.cy);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 9. 蓄力白热裂光脉冲
    if (holdCharge > 0.25) {
      ctx.strokeStyle = `rgba(255, 246, 200, ${(holdCharge - 0.25) * 1.1})`;
      ctx.lineWidth = 2 + holdCharge * 3;
      ctx.setLineDash([7, 5]);
      for (let i = 0; i < Math.min(leaf.veins.length, 3); i++) {
        if (leaf.veins[i]) ctx.stroke(leaf.veins[i]);
      }
      ctx.setLineDash([]);
    }

    // 9. 月光夜樱伴生花瓣
    if (leaf.accent) {
      const pg = ctx.createLinearGradient(20, -86, 52, -52);
      pg.addColorStop(0, '#FFF6F9');
      pg.addColorStop(1, '#F9CCD9');
      ctx.fillStyle = pg;
      ctx.fill(leaf.accent);
      ctx.strokeStyle = 'rgba(214, 128, 152, 0.48)';
      ctx.lineWidth = 1.4;
      ctx.stroke(leaf.accent);
    }

    ctx.restore();
  }

  /**
   * 绘制单个飞散碎屑粒子。
   */
  drawShard(ctx, shardPath, color, x, y, scale, rotation, alpha = 1, isGolden = false) {
    if (!ctx || !shardPath || alpha <= 0.01) return;
    const p2d = shardPath.path ? shardPath.path : shardPath;
    if (!p2d) return;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(x, y);
    ctx.rotate(rotation);
    const tiltY = opts && opts.tiltY ? Math.max(0.55, Math.min(1.0, Number(opts.tiltY))) : 1;
    ctx.scale(scale, scale * tiltY);

    ctx.fillStyle = isGolden ? '#FFE066' : color || '#D4A54C';
    ctx.fill(p2d);

    ctx.strokeStyle = isGolden
      ? 'rgba(255, 250, 205, 0.92)'
      : 'rgba(68, 42, 18, 0.35)';
    ctx.lineWidth = isGolden ? 2.6 : 1.8;
    ctx.lineJoin = 'round';
    ctx.stroke(p2d);

    ctx.restore();
  }

  /**
   * 绘制波次2/树梢摇落松果彩蛋。
   */
  drawPinecone(ctx, x, y, scale = 1, rotation = 0, opts = {}) {
    if (!ctx) return;
    const holdCharge = Math.max(0, Math.min(1, Number(opts.holdCharge) || 0));
    const pulseTime = Number(opts.pulseTime) || 0;
    const alpha = opts.alpha !== undefined ? opts.alpha : 1;
    const frosted = Boolean(opts.frosted);

    const tx = holdCharge > 0 ? Math.sin(pulseTime * 50) * 3.5 * holdCharge : 0;
    const ty = holdCharge > 0 ? Math.cos(pulseTime * 56) * 3.0 * holdCharge : 0;

    ctx.save();
    if (alpha < 1) ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(x + tx, y + ty);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);

    // 柔和阴影
    ctx.fillStyle = 'rgba(38, 24, 14, 0.25)';
    ctx.beginPath();
    ctx.ellipse(5, 10, 38, 48, 0, 0, Math.PI * 2);
    ctx.fill();

    // 短果柄
    ctx.strokeStyle = '#4B311E';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.quadraticCurveTo(4, -64, 1, -74);
    ctx.stroke();

    // 底层卵形松果轮廓
    const bodyGrad = ctx.createLinearGradient(-34, -46, 36, 48);
    if (frosted) {
      bodyGrad.addColorStop(0, '#6F8B9C');
      bodyGrad.addColorStop(0.55, '#4A6475');
      bodyGrad.addColorStop(1, '#2D3F4D');
    } else {
      bodyGrad.addColorStop(0, '#9B6B40');
      bodyGrad.addColorStop(0.55, '#6F4626');
      bodyGrad.addColorStop(1, '#4A2B15');
    }
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.bezierCurveTo(34, -42, 46, -4, 34, 30);
    ctx.bezierCurveTo(24, 52, -24, 52, -34, 30);
    ctx.bezierCurveTo(-46, -4, -34, -42, 0, -52);
    ctx.closePath();
    ctx.fill();

    // 分层叠合木质鳞片
    const rows = [
      { y: -32, count: 3, w: 13, h: 12, spread: 14 },
      { y: -14, count: 4, w: 15, h: 14, spread: 21 },
      { y: 6, count: 4, w: 16, h: 15, spread: 23 },
      { y: 26, count: 3, w: 14, h: 13, spread: 16 },
    ];
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < row.count; c++) {
        const t = row.count === 1 ? 0 : (c / (row.count - 1)) * 2 - 1;
        const sx = t * row.spread;
        const sy = row.y + (1 - Math.abs(t)) * 4;
        ctx.fillStyle = frosted
          ? (r % 2 === 0 ? '#5E7A8C' : '#4C6678')
          : (r % 2 === 0 ? '#875730' : '#7A4D29');
        ctx.beginPath();
        ctx.moveTo(sx - row.w * 0.72, sy - row.h * 0.45);
        ctx.quadraticCurveTo(sx, sy - row.h * 0.95, sx + row.w * 0.72, sy - row.h * 0.45);
        ctx.quadraticCurveTo(sx + row.w * 0.55, sy + row.h * 0.55, sx, sy + row.h * 0.78);
        ctx.quadraticCurveTo(sx - row.w * 0.55, sy + row.h * 0.55, sx - row.w * 0.72, sy - row.h * 0.45);
        ctx.closePath();
        ctx.fill();

        // 鳞片边缘高光（黑森林霜裹冷杉果使用清冷冰霜高光）
        ctx.strokeStyle = frosted ? 'rgba(228, 244, 255, 0.78)' : 'rgba(226, 186, 132, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sx - row.w * 0.55, sy + row.h * 0.3);
        ctx.quadraticCurveTo(sx, sy + row.h * 0.74, sx + row.w * 0.55, sy + row.h * 0.3);
        ctx.stroke();
      }
    }

    // 霜冻微粒点缀（无 shadowBlur，保持小站帧率友好）
    if (frosted) {
      ctx.fillStyle = 'rgba(244, 250, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(-10, -28, 3.2, 0, Math.PI * 2);
      ctx.arc(14, -8, 2.8, 0, Math.PI * 2);
      ctx.arc(-8, 12, 3.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 外缘细描边
    ctx.strokeStyle = frosted ? 'rgba(206, 232, 248, 0.65)' : 'rgba(56, 32, 16, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.bezierCurveTo(34, -42, 46, -4, 34, 30);
    ctx.bezierCurveTo(24, 52, -24, 52, -34, 30);
    ctx.bezierCurveTo(-46, -4, -34, -42, 0, -52);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * 绘制橡果道具（蒙特韦德云雾雨林 / 红杉林下彩蛋）。
   */
  drawAcorn(ctx, x, y, scale = 1, rotation = 0, opts = {}) {
    if (!ctx) return;
    const alpha = opts.alpha !== undefined ? opts.alpha : 1;
    ctx.save();
    if (alpha < 1) ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);

    ctx.fillStyle = 'rgba(38, 24, 14, 0.24)';
    ctx.beginPath();
    ctx.ellipse(4, 12, 30, 38, 0, 0, Math.PI * 2);
    ctx.fill();

    // 光滑果仁
    const nutGrad = ctx.createRadialGradient(-10, -2, 4, 0, 10, 38);
    nutGrad.addColorStop(0, '#D99E54');
    nutGrad.addColorStop(0.65, '#A06228');
    nutGrad.addColorStop(1, '#683814');
    ctx.fillStyle = nutGrad;
    ctx.beginPath();
    ctx.moveTo(-26, -6);
    ctx.bezierCurveTo(-28, 32, -8, 48, 0, 52);
    ctx.bezierCurveTo(8, 48, 28, 32, 26, -6);
    ctx.closePath();
    ctx.fill();

    // 壳斗帽
    ctx.fillStyle = '#5E3D22';
    ctx.beginPath();
    ctx.ellipse(0, -10, 31, 19, 0, Math.PI, 0, false);
    ctx.quadraticCurveTo(0, 4, -31, -10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(182, 138, 86, 0.45)';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 11, -24);
      ctx.lineTo(i * 9 + 2, -6);
      ctx.stroke();
    }
    // 果柄
    ctx.strokeStyle = '#4A2C16';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.quadraticCurveTo(6, -42, 12, -46);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * 绘制红枫双翅果（京都岚山秋林彩蛋）。
   */
  drawSamara(ctx, x, y, scale = 1, rotation = 0, opts = {}) {
    if (!ctx) return;
    const alpha = opts.alpha !== undefined ? opts.alpha : 1;
    ctx.save();
    if (alpha < 1) ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);

    ctx.fillStyle = 'rgba(196, 86, 52, 0.88)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-18, -28, -58, -32, -64, -12);
    ctx.bezierCurveTo(-60, 8, -24, 14, 0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(18, -28, 58, -32, 64, -12);
    ctx.bezierCurveTo(60, 8, 24, 14, 0, 8);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(116, 40, 20, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.lineTo(-56, -14);
    ctx.moveTo(4, -2);
    ctx.lineTo(56, -14);
    ctx.stroke();

    ctx.fillStyle = '#8C3820';
    ctx.beginPath();
    ctx.ellipse(-6, 4, 8, 6, -0.3, 0, Math.PI * 2);
    ctx.ellipse(6, 4, 8, 6, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * 绘制悬铃木绒球果（江南烟雨古道彩蛋）。
   */
  drawSeedBall(ctx, x, y, scale = 1, rotation = 0, opts = {}) {
    if (!ctx) return;
    const alpha = opts.alpha !== undefined ? opts.alpha : 1;
    ctx.save();
    if (alpha < 1) ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);

    ctx.strokeStyle = '#6A4E2A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.quadraticCurveTo(4, -46, -2, -58);
    ctx.stroke();

    const g = ctx.createRadialGradient(-8, -8, 4, 0, 0, 30);
    g.addColorStop(0, '#D4B06E');
    g.addColorStop(0.7, '#A0783C');
    g.addColorStop(1, '#6E4C20');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(246, 224, 174, 0.6)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
      ctx.lineTo(Math.cos(a) * 32, Math.sin(a) * 32);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * 绘制吉野山专属彩蛋道具：夜樱花枝（弯曲褐枝 + 双朵五瓣月夜樱花 + 金蕊微光）。
   */
  drawSakuraTwig(ctx, x, y, scale = 1, rotation = 0, opts = {}) {
    if (!ctx) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);
    ctx.globalAlpha = opts.alpha !== undefined ? opts.alpha : 1;

    // 柔暖微光衬底（零 shadowBlur）
    const glow = ctx.createRadialGradient(0, -6, 4, 0, -6, 40);
    glow.addColorStop(0, 'rgba(255, 214, 232, 0.42)');
    glow.addColorStop(1, 'rgba(255, 214, 232, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -6, 40, 0, Math.PI * 2);
    ctx.fill();

    // 弯曲樱枝主干与分杈
    ctx.strokeStyle = '#5A3A36';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-26, 28);
    ctx.quadraticCurveTo(-4, 6, 22, -24);
    ctx.stroke();

    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-2, 4);
    ctx.quadraticCurveTo(-18, -6, -24, -18);
    ctx.stroke();

    const drawBlossom = (bx, by, r, rot) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot);
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        ctx.save();
        ctx.rotate(a);
        const pg = ctx.createLinearGradient(0, 0, 0, -r * 1.15);
        pg.addColorStop(0, '#F7A8C4');
        pg.addColorStop(1, '#FFF1F6');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-r * 0.56, -r * 0.55, -r * 0.16, -r * 1.08);
        ctx.lineTo(0, -r * 0.90);
        ctx.lineTo(r * 0.16, -r * 1.08);
        ctx.quadraticCurveTo(r * 0.56, -r * 0.55, 0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#FFE28A';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    drawBlossom(12, -14, 17, 0.2);
    drawBlossom(-19, -15, 13, -0.35);

    ctx.restore();
  }

  /**
   * 统一道具分发渲染（松果/橡果/双翅果/绒球果/夜樱花枝）。
   */
  drawProp(ctx, propType, x, y, scale = 1, rotation = 0, opts = {}) {
    if (propType === 'acorn') return this.drawAcorn(ctx, x, y, scale, rotation, opts);
    if (propType === 'samara') return this.drawSamara(ctx, x, y, scale, rotation, opts);
    if (propType === 'seedball') return this.drawSeedBall(ctx, x, y, scale, rotation, opts);
    if (propType === 'sakura_twig') return this.drawSakuraTwig(ctx, x, y, scale, rotation, opts);
    if (propType === 'frost_pinecone') return this.drawPinecone(ctx, x, y, scale, rotation, { ...opts, frosted: true });
    return this.drawPinecone(ctx, x, y, scale, rotation, opts);
  }

  /**
   * 获取预编译碎屑数组（供对象池飞散粒子直接复用）。
   */
  getShards(treeId) {
    const leaf = this._ensureCompiled(treeId);
    return leaf ? leaf.shards : [];
  }
}

export const leafRenderer = new LeafRenderer();
