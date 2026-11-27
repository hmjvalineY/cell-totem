// 物種卡：由特徵產生給學生看的說明，順便帶到對稱與分類的概念。
// 學名都是虛構的，卡片上會標明。

const ZH_NUM = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const LATIN_NUM = ['', '', '', 'tri', 'quadri', 'quinque', 'sex', 'septem', 'octo', 'novem', 'decem', 'undecim', 'duodecim'];

const symmetryLine = (n) => ['對稱', `${ZH_NUM[n]}輻旋轉對稱，另有 ${n} 條鏡像對稱軸`];

// ---- 矽藻 ----
const D_SHAPE = {
  circle: { zh: '圓盤藻', latin: 'Cyclodiscus', desc: () => '圓形' },
  lobed: { zh: '瓣盤藻', latin: 'Lobodiscus', desc: (n) => `${ZH_NUM[n]}瓣波浪緣` },
  polygon: { zh: '角盤藻', latin: 'Gonodiscus', desc: (n) => `${ZH_NUM[n]}角形` },
};
const D_ZONE = {
  hex: '蜂巢狀孔紋', radial: '放射狀孔列', costae: '放射肋紋', sectors: '扇形分區',
  ripple: '波浪紋', chambers: '輻射小室', beads: '珠串環',
};
const D_CENTER = { rosette: '玫瑰紋', star: '星形', dots: '點環', hyaline: '透明中央區' };

function diatomCard(n, f) {
  const shape = D_SHAPE[f.shape];
  return {
    zhName: `${ZH_NUM[n]}輻${shape.zh}`,
    latinName: `${shape.latin} ${LATIN_NUM[n]}radiatus`,
    lines: [
      ['類別', '矽藻（中心目）'],
      symmetryLine(n),
      ['外形', shape.desc(n)],
      ['中央', D_CENTER[f.center]],
      ['環帶（由內而外）', f.zones.map((z) => D_ZONE[z]).join('、')],
      ['邊緣', `${n} 個唇形突${f.spines ? `、${f.spines} 根細刺` : ''}`],
    ],
  };
}

// ---- 放射蟲 ----
const R_SHAPE = {
  circle: { zh: '球放射蟲', latin: 'Totemosphaera', desc: () => '球形外殼' },
  polygon: { zh: '角放射蟲', latin: 'Totemogonia', desc: (n) => `${ZH_NUM[n]}角形外殼` },
};
const R_SHELL = { hex: '六角格孔殼', round: '圓孔格殼', beams: '放射梁（殼間空腔）', chambers: '同心小室' };
const R_CENTER = { nucleus: '中央囊', medulla: '髓殼（小格孔球）', star: '星形中央囊' };
const R_SPINE = { needle: '針狀', bladed: '三稜', barbed: '帶倒鉤', forked: '末端分叉' };

function radiolarianCard(n, f) {
  const shape = R_SHAPE[f.shape];
  const spines = [`${n} 根${R_SPINE[f.spineStyle]}主棘`];
  if (f.secondary) spines.push(`${f.secondary} 根副棘`);
  if (f.bySpines) spines.push('表面細刺');
  return {
    zhName: `${ZH_NUM[n]}棘${shape.zh}`,
    latinName: `${shape.latin} ${LATIN_NUM[n]}spinosa`,
    lines: [
      ['類別', '放射蟲（泡沫蟲目）'],
      symmetryLine(n),
      ['外形', shape.desc(n)],
      ['中央', R_CENTER[f.center]],
      ['殼層（由內而外）', f.shells.map((s) => R_SHELL[s]).join('、')],
      ['棘刺', spines.join('、')],
    ],
  };
}

// ---- 花粉 ----
const P_SHAPE = {
  circle: () => '圓形',
  lobed: (n) => `${ZH_NUM[n]}瓣（萌發溝處凹入）`,
  polygon: (n) => `${ZH_NUM[n]}角形`,
};
const P_APERTURE = {
  pores: { zh: '孔', latin: 'porata', desc: (n, f) => `${n} 個萌發孔，有孔環${f.operculum ? '與孔蓋' : ''}` },
  colpi: { zh: '溝', latin: 'colpata', desc: (n) => `${n} 條萌發溝` },
  colporate: { zh: '孔溝', latin: 'colporata', desc: (n) => `${n} 條萌發溝，溝中各有一個內孔` },
};
const P_SCULPTURE = {
  reticulate: { zh: '網紋', desc: '網紋（網眼與網脊）' },
  echinate: { zh: '刺狀', desc: '刺狀（外壁刺）' },
  verrucate: { zh: '瘤狀', desc: '瘤狀（圓瘤突起）' },
  striate: { zh: '條紋', desc: '條紋（平行細脊）' },
  foveolate: { zh: '穴狀', desc: '穴狀（平滑表面上的小穴）' },
};

function pollenCard(n, f) {
  const ap = P_APERTURE[f.aperture];
  const sc = P_SCULPTURE[f.sculpture];
  const lines = [
    ['類別', '花粉粒（極面觀）'],
    symmetryLine(n),
    ['外形', P_SHAPE[f.shape](n)],
    ['萌發器官', ap.desc(n, f)],
    ['外壁紋飾', sc.desc],
    ['外壁', `外壁層與柱狀層${f.spines ? `，邊緣 ${f.spines} 根外壁刺` : ''}`],
  ];
  return {
    zhName: `${ZH_NUM[n]}${ap.zh}${sc.zh}花粉`,
    latinName: `Totemopollis ${LATIN_NUM[n]}${ap.latin}`,
    lines,
  };
}

const CARDS = { diatom: diatomCard, radiolarian: radiolarianCard, pollen: pollenCard };

export function describe(traits, features, palette) {
  const card = CARDS[traits.family](traits.symmetry, features);
  card.lines.push(['配色', palette.name]);
  return card;
}
