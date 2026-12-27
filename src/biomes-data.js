/**
 * 《咔嚓森林：树叶捏压解压馆》v3.0
 * 6 大真实世界森林生态区定义（纯数据，Node 可直接导入验证）。
 *
 * 每个生态区参考真实地理森林的树种、植被分布、地形与光影特征，
 * 驱动 forest-bg.js 绘制差异化地貌、地标、树冠与氛围光效。
 */

export const BIOMES = [
  {
    id: 'jiangnan_grove',
    name: '江南烟雨古道',
    shortName: '江南古道',
    region: '中国江南',
    subtitle: '垂柳拂岸 · 青石黛瓦',
    description: '烟雨远山层叠，石板古道与远方飞檐亭台隐于薄雾，垂柳丝绦随微风轻晃。',
    trees: ['sycamore', 'weeping_willow', 'pagoda_tree', 'ancient_ginkgo'],
    propTypes: ['seedball', 'pinecone'],
    landmarkHint: '飞檐亭台与青石古道',
    accentColor: '#7A9A78',
    badgeBg: '#E6EFE4',
    posterPalette: { top: '#79999B', mid: '#C8D8D2', bottom: '#E6EBD8', ink: '#334C48' },
  },
  {
    id: 'kyoto_arashiyama',
    name: '京都岚山秋林',
    shortName: '岚山秋林',
    region: '日本京都',
    subtitle: '红枫朱桥 · 苔径石灯',
    description: '夕阳暖金穿过层叠岚山红枫，苔藓石灯笼与朱红拱桥映照出沉静秋韵。',
    trees: ['red_maple', 'ginkgo', 'magnolia'],
    propTypes: ['samara', 'pinecone'],
    landmarkHint: '苔径石灯笼与朱红拱桥',
    accentColor: '#C45338',
    badgeBg: '#F9E6E0',
    posterPalette: { top: '#834D59', mid: '#D47F5B', bottom: '#F6CCA0', ink: '#5C2518' },
  },
  {
    id: 'monteverde_cloud',
    name: '蒙特韦德云雾雨林',
    shortName: '云雾雨林',
    region: '哥斯达黎加',
    subtitle: '板根巨木 · 垂藤蕨叶',
    description: '云雾穿行于热带高大板根树与气生垂藤间，翡翠透光与硕大蕨叶层层交错。',
    trees: ['monstera', 'camphor'],
    propTypes: ['acorn', 'seedball'],
    landmarkHint: '板根巨木与低空垂藤',
    accentColor: '#4E8259',
    badgeBg: '#E1EFE4',
    posterPalette: { top: '#3B635C', mid: '#6E9987', bottom: '#C3DBC9', ink: '#224432' },
  },
  {
    id: 'california_redwood',
    name: '加州红杉国家公园',
    shortName: '加州红杉',
    region: '美国加州',
    subtitle: '百米巨干 · 晨雾圣光',
    description: '深纵裂红褐巨杉直插云端，太平洋晨光破雾成束，林下铺满剑蕨与倒木。',
    trees: ['redwood', 'poplar', 'tulip_tree'],
    propTypes: ['pinecone', 'acorn'],
    landmarkHint: '百米红褐巨干与剑蕨',
    accentColor: '#9E482A',
    badgeBg: '#F6E6DF',
    posterPalette: { top: '#5D464E', mid: '#BD7850', bottom: '#F0C792', ink: '#4D2818' },
  },
  {
    id: 'black_forest',
    name: '德国黑森林冬夜',
    shortName: '黑森林冬夜',
    region: '德国巴登',
    subtitle: '覆雪冷杉 · 暖窗霜夜',
    description: '陡峭阿尔卑斯山影与尖塔状覆雪冷杉林，远方木屋暖灯点亮清冽霜夜。',
    trees: ['cedar'],
    propTypes: ['frost_pinecone', 'pinecone'],
    landmarkHint: '覆雪冷杉与木屋暖窗',
    accentColor: '#4A7385',
    badgeBg: '#E2ECF2',
    posterPalette: { top: '#1E2D45', mid: '#3B5674', bottom: '#8CA8C0', ink: '#203247' },
  },
  {
    id: 'yoshino_sakura',
    name: '日本奈良 · 月夜樱谷',
    shortName: '月夜樱谷',
    region: '日本奈良',
    subtitle: '一目千本 · 灯影落英',
    description: '奈良吉野山梯田式樱花山谷沐浴在银白月色里，纸灯笼暖光与萤火点缀飘落夜樱。',
    trees: ['moonlight_sakura'],
    propTypes: ['sakura_twig', 'samara'],
    landmarkHint: '月光樱枝与纸灯笼暖影',
    accentColor: '#C46C8C',
    badgeBg: '#FBE8F0',
    posterPalette: { top: '#1F2344', mid: '#4E416E', bottom: '#9F7492', ink: '#4A2640' },
  },
];

export const BIOMES_BY_ID = Object.create(null);
export const TREE_TO_BIOME = Object.create(null);

for (let i = 0; i < BIOMES.length; i += 1) {
  const b = BIOMES[i];
  BIOMES_BY_ID[b.id] = b;
  for (let j = 0; j < b.trees.length; j += 1) {
    const tid = b.trees[j];
    if (TREE_TO_BIOME[tid] && TREE_TO_BIOME[tid] !== b.id) {
      console.warn('[biomes-data] duplicate treeId mapping:', tid, TREE_TO_BIOME[tid], b.id);
    }
    TREE_TO_BIOME[tid] = b.id;
  }
}

Object.freeze(BIOMES);
Object.freeze(BIOMES_BY_ID);
Object.freeze(TREE_TO_BIOME);

export function getBiomeById(biomeId) {
  if (biomeId && Object.prototype.hasOwnProperty.call(BIOMES_BY_ID, biomeId)) {
    return BIOMES_BY_ID[biomeId];
  }
  return BIOMES[0];
}

export function getBiomeForTree(treeId) {
  const id = treeId && Object.prototype.hasOwnProperty.call(TREE_TO_BIOME, treeId)
    ? TREE_TO_BIOME[treeId]
    : BIOMES[0].id;
  return BIOMES_BY_ID[id] || BIOMES[0];
}
