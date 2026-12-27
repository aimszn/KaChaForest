/**
 * 《咔嚓森林：树叶捏压解压馆》v2.0
 * 14 种树木元数据、稀有度配置、每日森林气候、拟声词与治愈文案。
 */

export const SCHEMA_VERSION = '2.0.0';

export const RARITY_CONFIG = {
  N: {
    label: '常见林木',
    weight: 55,
    drynessMultiplier: 1.0,
    duplicateDewDrops: 10,
    glowColor: '#8BA888',
  },
  R: {
    label: '特色乔木',
    weight: 30,
    drynessMultiplier: 1.15,
    duplicateDewDrops: 20,
    glowColor: '#6B9AC4',
  },
  SR: {
    label: '季节限定',
    weight: 12,
    drynessMultiplier: 1.3,
    duplicateDewDrops: 40,
    glowColor: '#A579A6',
  },
  SSR: {
    label: '传说古木',
    weight: 3,
    drynessMultiplier: 1.5,
    duplicateDewDrops: 100,
    glowColor: '#E6B85C',
  },
};

export const TREES = [
  {
    id: 'sycamore',
    name: '法国梧桐',
    alias: '二球悬铃木',
    rarity: 'N',
    drynessMultiplier: 1.0,
    leafShape: {
      category: '掌状浅裂',
      fracturePattern: 'palmate_split',
      defaultTaps: 2,
      baseScale: 1.25,
    },
    visual: {
      leafColors: ['#B87A3D', '#9E5E2A', '#C99352'],
      bgTheme: 'autumn_avenue',
      atmosphere: 'gentle_breeze',
    },
    copy: {
      tag: '厚实酥脆',
      trivia: '城市行道树之王，叶片背面的细密星状绒毛能有效吸附空气粉尘。',
      healingQuote: '把沉重的烦恼像梧桐大叶一样，干脆利落地捏成碎渣。',
    },
    audio: {
      sampleGroup: 'crunch_thick_dry',
      sampleCount: 5,
      pitchRange: [0.92, 1.06],
      volumeRange: [0.85, 1.0],
      ambientTrack: 'wind_city_park',
      synthFallback: {
        bandpassFreq: 1400,
        qFactor: 1.2,
        decayMs: 110,
      },
    },
  },
  {
    id: 'weeping_willow',
    name: '垂柳',
    alias: '水柳',
    rarity: 'N',
    drynessMultiplier: 1.0,
    leafShape: {
      category: '狭长披针形',
      fracturePattern: 'linear_shred',
      defaultTaps: 1,
      baseScale: 0.9,
    },
    visual: {
      leafColors: ['#C2B874', '#A89E54', '#D4CC8E'],
      bgTheme: 'riverside_mist',
      atmosphere: 'gentle_breeze',
    },
    copy: {
      tag: '轻盈沙沙',
      trivia: '柳叶细长能减少水分蒸发，早春最早发芽，深秋却最晚落叶。',
      healingQuote: '像河畔轻拂的柳枝一样，允许自己偶尔随风摇摆。',
    },
    audio: {
      sampleGroup: 'crunch_light_rustle',
      sampleCount: 5,
      pitchRange: [1.02, 1.15],
      volumeRange: [0.75, 0.92],
      ambientTrack: 'stream_soft',
      synthFallback: {
        bandpassFreq: 3200,
        qFactor: 2.0,
        decayMs: 65,
      },
    },
  },
  {
    id: 'poplar',
    name: '白杨',
    alias: '毛白杨',
    rarity: 'N',
    drynessMultiplier: 1.0,
    leafShape: {
      category: '宽卵形波状齿',
      fracturePattern: 'radial_crumble',
      defaultTaps: 1,
      baseScale: 1.0,
    },
    visual: {
      leafColors: ['#D1A84B', '#B88C32', '#DEC071'],
      bgTheme: 'northern_woods',
      atmosphere: 'dry_wind',
    },
    copy: {
      tag: '干爽清脆',
      trivia: '白杨叶柄扁平，微风吹过便会剧烈拍打，发出阵阵如雨声的哗啦响。',
      healingQuote: '听见风穿过白杨林的声音，心里的杂音也跟着安静了。',
    },
    audio: {
      sampleGroup: 'crunch_standard_crisp',
      sampleCount: 5,
      pitchRange: [0.95, 1.1],
      volumeRange: [0.8, 0.98],
      ambientTrack: 'wind_leaves_clap',
      synthFallback: {
        bandpassFreq: 2200,
        qFactor: 1.6,
        decayMs: 80,
      },
    },
  },
  {
    id: 'camphor',
    name: '樟树',
    alias: '香樟',
    rarity: 'N',
    drynessMultiplier: 1.0,
    leafShape: {
      category: '卵状椭圆形',
      fracturePattern: 'vein_snap',
      defaultTaps: 1,
      baseScale: 0.95,
    },
    visual: {
      leafColors: ['#A85B3B', '#8F472B', '#C47552'],
      bgTheme: 'southern_courtyard',
      atmosphere: 'warm_sun',
    },
    copy: {
      tag: '革质脆折',
      trivia: '樟叶富含樟脑芳香油，揉碎后会散发天然清香，自古用于防虫驱蚊。',
      healingQuote: '隔着屏幕，仿佛也能闻到一缕清冽安神的香樟气息。',
    },
    audio: {
      sampleGroup: 'crunch_leathery_snap',
      sampleCount: 4,
      pitchRange: [0.94, 1.08],
      volumeRange: [0.82, 0.96],
      ambientTrack: 'birds_morning',
      synthFallback: {
        bandpassFreq: 2600,
        qFactor: 2.4,
        decayMs: 70,
      },
    },
  },
  {
    id: 'pagoda_tree',
    name: '槐树',
    alias: '国槐',
    rarity: 'N',
    drynessMultiplier: 1.0,
    leafShape: {
      category: '羽状复叶',
      fracturePattern: 'multi_leaflet_scatter',
      defaultTaps: 1,
      baseScale: 1.1,
    },
    visual: {
      leafColors: ['#B59F4E', '#998338', '#CCB86A'],
      bgTheme: 'old_alley_shade',
      atmosphere: 'gentle_breeze',
    },
    copy: {
      tag: '细碎连响',
      trivia: '槐树叶片由十余枚小叶对称排成羽毛状，落叶时会像细雨般散落。',
      healingQuote: '把细碎的焦虑拆成一片片小叶，轻轻一碰就烟消云散。',
    },
    audio: {
      sampleGroup: 'crunch_fine_scatter',
      sampleCount: 5,
      pitchRange: [1.0, 1.14],
      volumeRange: [0.78, 0.95],
      ambientTrack: 'cicada_distant',
      synthFallback: {
        bandpassFreq: 2900,
        qFactor: 1.8,
        decayMs: 75,
      },
    },
  },
  {
    id: 'ginkgo',
    name: '银杏',
    alias: '白果树',
    rarity: 'R',
    drynessMultiplier: 1.15,
    leafShape: {
      category: '经典扇形',
      fracturePattern: 'fan_dichotomous_split',
      defaultTaps: 1,
      baseScale: 1.0,
    },
    visual: {
      leafColors: ['#E8C245', '#D4A82A', '#F2D672'],
      bgTheme: 'golden_ginkgo_road',
      atmosphere: 'warm_sun',
    },
    copy: {
      tag: '极脆干爽',
      trivia: '银杏是恐龙时代的植物活化石，叶片上呈罕见的二分叉平行叶脉。',
      healingQuote: '踩碎一整条秋日银杏大道，今天的好运正在加载中。',
    },
    audio: {
      sampleGroup: 'crunch_ginkgo_crisp',
      sampleCount: 6,
      pitchRange: [0.96, 1.1],
      volumeRange: [0.85, 1.0],
      ambientTrack: 'autumn_breeze_warm',
      synthFallback: {
        bandpassFreq: 2500,
        qFactor: 2.2,
        decayMs: 85,
      },
    },
  },
  {
    id: 'red_maple',
    name: '鸡爪槭',
    alias: '红枫',
    rarity: 'R',
    drynessMultiplier: 1.15,
    leafShape: {
      category: '掌状深裂（5-7裂）',
      fracturePattern: 'star_lobe_snap',
      defaultTaps: 1,
      baseScale: 1.05,
    },
    visual: {
      leafColors: ['#C94A38', '#A83324', '#E06D53'],
      bgTheme: 'maple_sunset',
      atmosphere: 'autumn_gust',
    },
    copy: {
      tag: '尖锐清亮',
      trivia: '秋季昼夜温差拉大时，叶片内花青素飙升，将绿叶染成炽热火焰红。',
      healingQuote: '听见红枫清亮的一声咔嚓，所有的不痛快都翻篇了。',
    },
    audio: {
      sampleGroup: 'crunch_maple_sharp',
      sampleCount: 6,
      pitchRange: [1.0, 1.15],
      volumeRange: [0.85, 1.0],
      ambientTrack: 'mountain_wind',
      synthFallback: {
        bandpassFreq: 3400,
        qFactor: 2.6,
        decayMs: 60,
      },
    },
  },
  {
    id: 'tulip_tree',
    name: '鹅掌楸',
    alias: '马褂木',
    rarity: 'R',
    drynessMultiplier: 1.15,
    leafShape: {
      category: '马褂形（截头四裂）',
      fracturePattern: 'quad_fold_crack',
      defaultTaps: 2,
      baseScale: 1.15,
    },
    visual: {
      leafColors: ['#D99B38', '#BF7F24', '#E8B761'],
      bgTheme: 'botanical_valley',
      atmosphere: 'gentle_breeze',
    },
    copy: {
      tag: '饱满脆裂',
      trivia: '叶片形似中国古代的马褂而得名，是极其珍贵的第三纪孑遗植物。',
      healingQuote: '脱下紧绷的日常铠甲，此刻只需要听叶子碎裂的声音。',
    },
    audio: {
      sampleGroup: 'crunch_hollow_crisp',
      sampleCount: 5,
      pitchRange: [0.92, 1.06],
      volumeRange: [0.85, 1.0],
      ambientTrack: 'valley_birds',
      synthFallback: {
        bandpassFreq: 1900,
        qFactor: 1.7,
        decayMs: 95,
      },
    },
  },
  {
    id: 'magnolia',
    name: '玉兰',
    alias: '白玉兰',
    rarity: 'R',
    drynessMultiplier: 1.15,
    leafShape: {
      category: '倒卵状宽叶',
      fracturePattern: 'thick_midrib_break',
      defaultTaps: 2,
      baseScale: 1.2,
    },
    visual: {
      leafColors: ['#9E7246', '#805630', '#B88C5E'],
      bgTheme: 'zen_garden',
      atmosphere: 'warm_sun',
    },
    copy: {
      tag: '厚重醇脆',
      trivia: '玉兰先开花后长叶，宽大的叶片在秋季干枯后卷曲，捏起来格外厚实。',
      healingQuote: '慢一点也没关系，每一片厚实的叶子都值得细细捏碎。',
    },
    audio: {
      sampleGroup: 'crunch_deep_crack',
      sampleCount: 5,
      pitchRange: [0.88, 1.02],
      volumeRange: [0.88, 1.0],
      ambientTrack: 'zen_wind_chime',
      synthFallback: {
        bandpassFreq: 1550,
        qFactor: 1.4,
        decayMs: 120,
      },
    },
  },
  {
    id: 'cedar',
    name: '雪松',
    alias: '香柏',
    rarity: 'SR',
    drynessMultiplier: 1.3,
    leafShape: {
      category: '簇生针形',
      fracturePattern: 'frost_needle_shatter',
      defaultTaps: 1,
      baseScale: 1.0,
    },
    visual: {
      leafColors: ['#5C7A72', '#47635B', '#88A8A0'],
      bgTheme: 'snowy_pine_night',
      atmosphere: 'light_snow',
    },
    copy: {
      tag: '冰晶针脆',
      trivia: '针状叶表面覆盖天然蜡质层，能在零下严寒中锁住水分保持四季常青。',
      healingQuote: '雪夜里的松针伴着微霜碎裂，世界瞬间安静了下来。',
    },
    audio: {
      sampleGroup: 'crunch_frost_needle',
      sampleCount: 6,
      pitchRange: [1.05, 1.18],
      volumeRange: [0.82, 0.98],
      ambientTrack: 'snow_night_hush',
      synthFallback: {
        bandpassFreq: 4200,
        qFactor: 3.0,
        decayMs: 55,
      },
    },
  },
  {
    id: 'monstera',
    name: '龟背竹',
    alias: '蓬莱蕉',
    rarity: 'SR',
    drynessMultiplier: 1.3,
    leafShape: {
      category: '羽状孔裂大叶',
      fracturePattern: 'fenestrated_tear',
      defaultTaps: 3,
      baseScale: 1.35,
    },
    visual: {
      leafColors: ['#7D8A52', '#626E3C', '#9CA86E'],
      bgTheme: 'tropical_mist_house',
      atmosphere: 'light_rain',
    },
    copy: {
      tag: '韧性撕裂',
      trivia: '叶片天然长出孔洞是为了让热带暴雨与狂风穿过，避免叶面被撕毁。',
      healingQuote: '三段连击撕开厚重叶脉，把积压已久的郁结一口气释放。',
    },
    audio: {
      sampleGroup: 'crunch_fibrous_tear',
      sampleCount: 6,
      pitchRange: [0.86, 1.0],
      volumeRange: [0.88, 1.0],
      ambientTrack: 'rain_greenhouse',
      synthFallback: {
        bandpassFreq: 1250,
        qFactor: 1.1,
        decayMs: 140,
      },
    },
  },
  {
    id: 'redwood',
    name: '红杉',
    alias: '水杉',
    rarity: 'SR',
    drynessMultiplier: 1.3,
    leafShape: {
      category: '条形羽状小枝',
      fracturePattern: 'feather_twig_snap',
      defaultTaps: 1,
      baseScale: 1.1,
    },
    visual: {
      leafColors: ['#B85332', '#963E22', '#D1714F'],
      bgTheme: 'redwood_sunset_lake',
      atmosphere: 'golden_mist',
    },
    copy: {
      tag: '干枝细脆',
      trivia: '红杉在深秋会连同整条细小羽枝一起脱落，林间铺满柔软的红褐色地毯。',
      healingQuote: '暮色照进红杉林，深吸一口气，今天你已经做得很好了。',
    },
    audio: {
      sampleGroup: 'crunch_twig_crisp',
      sampleCount: 6,
      pitchRange: [0.96, 1.12],
      volumeRange: [0.85, 1.0],
      ambientTrack: 'lake_evening_wind',
      synthFallback: {
        bandpassFreq: 2800,
        qFactor: 2.1,
        decayMs: 75,
      },
    },
  },
  {
    id: 'ancient_ginkgo',
    name: '千年古银杏',
    alias: '黄金古树',
    rarity: 'SSR',
    drynessMultiplier: 1.5,
    leafShape: {
      category: '鎏金巨型扇形',
      fracturePattern: 'golden_vein_burst',
      defaultTaps: 1,
      baseScale: 1.25,
    },
    visual: {
      leafColors: ['#FFD54F', '#F5B82E', '#FFE885'],
      bgTheme: 'ancient_temple_gold',
      atmosphere: 'tyndall_gold_dust',
    },
    copy: {
      tag: '交响金脆',
      trivia: '现存最古老的银杏树已逾三千年，深秋落叶时宛如铺开一片鎏金海洋。',
      healingQuote: '穿越千年的金色脆响，愿你此刻心无杂念，轻盈如风。',
    },
    audio: {
      sampleGroup: 'crunch_ssr_gold_symphony',
      sampleCount: 6,
      pitchRange: [0.98, 1.08],
      volumeRange: [0.9, 1.0],
      ambientTrack: 'temple_bell_breeze',
      synthFallback: {
        bandpassFreq: 2650,
        qFactor: 2.5,
        decayMs: 100,
      },
    },
  },
  {
    id: 'moonlight_sakura',
    name: '月光夜樱',
    alias: '染井吉野',
    rarity: 'SSR',
    drynessMultiplier: 1.5,
    leafShape: {
      category: '重锯齿卵形叶伴花瓣',
      fracturePattern: 'petal_leaf_swirl',
      defaultTaps: 1,
      baseScale: 1.05,
    },
    visual: {
      leafColors: ['#E8A7B8', '#D4859A', '#F5CAD6'],
      bgTheme: 'moonlit_sakura_night',
      atmosphere: 'sakura_starlight',
    },
    copy: {
      tag: '清脆风铃',
      trivia: '樱叶边缘呈细密重锯齿状，散发淡雅香豆素气息，常被用来制作樱饼。',
      healingQuote: '在月光与落樱里捏碎疲惫，今晚请安心睡个好觉。',
    },
    audio: {
      sampleGroup: 'crunch_ssr_sakura_chime',
      sampleCount: 6,
      pitchRange: [1.02, 1.14],
      volumeRange: [0.85, 1.0],
      ambientTrack: 'night_chime_breeze',
      synthFallback: {
        bandpassFreq: 3600,
        qFactor: 2.8,
        decayMs: 90,
      },
    },
  },
];

export const TREES_BY_ID = Object.create(null);
for (let i = 0; i < TREES.length; i++) {
  TREES_BY_ID[TREES[i].id] = TREES[i];
}

export const DAILY_CLIMATES = [
  {
    id: 'autumn_clear',
    label: '秋高气爽',
    bgmTrack: 'bgm_breeze',
    particleType: 'dust',
    bonusDesc: '落叶格外干爽 · 微风舒缓伴奏',
    shortDesc: '清风 · 脆度常驻',
    drynessBonus: 1.05,
    goldenChanceBonus: 0,
    wetChanceBonus: 0,
    palette: {
      skyTop: '#8FB2B8',
      skyMid: '#DCE0CC',
      skyBottom: '#F5DFBE',
      orbType: 'sun',
      orbColor: '#FFF3CC',
      orbGlow: 'rgba(255, 232, 168, 0.42)',
      mistColor: 'rgba(246, 236, 214, 0.34)',
      hillFar: '#9AA89B',
      hillMid: '#7A8E7A',
      hillNear: '#5B6F57',
      trunkDark: '#4D3B2F',
      trunkLight: '#7D6048',
      canopyDark: '#6B5E33',
      canopyMid: '#A67C3E',
      canopyLight: '#D4A553',
      groundTop: '#8B9A62',
      groundBottom: '#5D6C3E',
      stumpTop: '#DFBE8C',
      stumpRing: '#B68C58',
      stumpSide: '#785336',
      rayColor: 'rgba(255, 240, 195, 0.14)',
      ambientColor: 'rgba(255, 244, 214, 0.68)',
    },
  },
  {
    id: 'misty_rain',
    label: '林间微雨',
    bgmTrack: 'bgm_rain',
    particleType: 'rain',
    bonusDesc: '露水叶增多 · 抖干水珠脆响翻倍',
    shortDesc: '微雨 · 露水增多',
    drynessBonus: 1.0,
    goldenChanceBonus: 0,
    wetChanceBonus: 0.16,
    palette: {
      skyTop: '#647D84',
      skyMid: '#9EB3B3',
      skyBottom: '#D3DED8',
      orbType: 'sun',
      orbColor: '#EDF4F0',
      orbGlow: 'rgba(220, 238, 232, 0.34)',
      mistColor: 'rgba(225, 236, 232, 0.42)',
      hillFar: '#708A85',
      hillMid: '#557069',
      hillNear: '#3E574F',
      trunkDark: '#36322F',
      trunkLight: '#5C544B',
      canopyDark: '#364F45',
      canopyMid: '#4E6E5F',
      canopyLight: '#769581',
      groundTop: '#5E7C64',
      groundBottom: '#3B5441',
      stumpTop: '#C5AA86',
      stumpRing: '#9A7D5C',
      stumpSide: '#5B4534',
      rayColor: 'rgba(218, 238, 235, 0.08)',
      ambientColor: 'rgba(216, 242, 248, 0.56)',
    },
  },
  {
    id: 'golden_sun',
    label: '金色暖阳',
    bgmTrack: 'bgm_sun',
    particleType: 'sunbeam_dust',
    bonusDesc: '黄金脆叶更易出现 · 温暖丁达尔光',
    shortDesc: '暖阳 · 金叶概率↑',
    drynessBonus: 1.08,
    goldenChanceBonus: 0.15,
    wetChanceBonus: -0.05,
    palette: {
      skyTop: '#C8925A',
      skyMid: '#EFC98E',
      skyBottom: '#FCEAC6',
      orbType: 'sun',
      orbColor: '#FFF7D6',
      orbGlow: 'rgba(255, 224, 130, 0.54)',
      mistColor: 'rgba(255, 236, 194, 0.36)',
      hillFar: '#B59062',
      hillMid: '#947449',
      hillNear: '#6F5A34',
      trunkDark: '#4D3220',
      trunkLight: '#8C5E39',
      canopyDark: '#7C5123',
      canopyMid: '#BF7F2E',
      canopyLight: '#E8B84E',
      groundTop: '#A4924A',
      groundBottom: '#6E612E',
      stumpTop: '#E9C98E',
      stumpRing: '#BC8C4F',
      stumpSide: '#7F512D',
      rayColor: 'rgba(255, 232, 160, 0.22)',
      ambientColor: 'rgba(255, 236, 168, 0.78)',
    },
  },
  {
    id: 'quiet_snow',
    label: '静谧初雪',
    bgmTrack: 'bgm_snow',
    particleType: 'snow',
    bonusDesc: '霜雪轻落 · 万籁俱寂的纯净脆响',
    shortDesc: '初雪 · 霜脆清音',
    drynessBonus: 1.05,
    goldenChanceBonus: 0.04,
    wetChanceBonus: 0,
    palette: {
      skyTop: '#5E728E',
      skyMid: '#9BAEC2',
      skyBottom: '#DCE5EE',
      orbType: 'moon',
      orbColor: '#F7FAFF',
      orbGlow: 'rgba(232, 244, 255, 0.44)',
      mistColor: 'rgba(236, 243, 250, 0.42)',
      hillFar: '#869BB0',
      hillMid: '#6E859A',
      hillNear: '#536A7D',
      trunkDark: '#3A3A44',
      trunkLight: '#666775',
      canopyDark: '#445C61',
      canopyMid: '#6B858A',
      canopyLight: '#C8DCE4',
      groundTop: '#D8E3EC',
      groundBottom: '#9FB1C2',
      stumpTop: '#D6C4AB',
      stumpRing: '#A68E72',
      stumpSide: '#5E5046',
      rayColor: 'rgba(232, 244, 255, 0.12)',
      ambientColor: 'rgba(255, 255, 255, 0.85)',
    },
  },
];

export const DAILY_CLIMATES_BY_ID = Object.create(null);
for (let i = 0; i < DAILY_CLIMATES.length; i++) {
  DAILY_CLIMATES_BY_ID[DAILY_CLIMATES[i].id] = DAILY_CLIMATES[i];
}

/**
 * 获取今日林间气候；传入合法 overrideId 时优先返回指定气候。
 */
export function getTodayClimate(overrideId) {
  if (overrideId && DAILY_CLIMATES_BY_ID[overrideId]) {
    return DAILY_CLIMATES_BY_ID[overrideId];
  }
  const now = new Date();
  const dayKey = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  const idx = Math.abs(dayKey) % DAILY_CLIMATES.length;
  return DAILY_CLIMATES[idx];
}

export const ONOMATOPOEIA = {
  crunch: ['咔嚓', '酥脆', '脆响', '咔吱'],
  dew: ['啵!', '滴答', '清脆'],
  sweep: ['沙沙', '簌簌'],
  burst: ['哗啦!', '爆脆!', '绝美咔嚓!'],
};

/**
 * 去竞技化治愈隐喻文案（v2.0 规范）。
 */
export function formatHealingMetaphor(leavesCount, treeName, score) {
  const count = Math.max(0, Math.round(Number(leavesCount) || 0));
  const safeName = treeName || '秋日落叶';
  const safeScore = Math.max(0, Math.round(Number(score) || 0));

  if (count <= 0) {
    return `在${safeName}下歇一会儿，把紧绷的呼吸慢慢放轻。`;
  }

  const breathMinutes = Math.max(1, Math.round(count * 0.22 + safeScore / 650));
  const drainMinutes = Math.max(2, Math.round(count * 0.34 + safeScore / 520));
  const variant = (count + safeScore) % 3;

  if (variant === 0) {
    return `已捏碎 ${count} 片${safeName}，相当于林间深呼吸 ${breathMinutes} 分钟`;
  }
  if (variant === 1) {
    return `本次捏碎 ${count} 片${safeName}，已为你清空约 ${drainMinutes} 分钟的心绪内耗`;
  }
  return `轻轻放下 ${count} 片${safeName}的脆响，仿佛把肩头疲惫散进了 ${breathMinutes} 分钟的林风里`;
}
