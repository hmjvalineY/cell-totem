// 學生輸入頁。所有計算都在瀏覽器內完成，不送出任何資料、不寫入 localStorage。

import { renderTotem } from './render.js';
import { escapeXml } from './svg.js';

const $ = (id) => document.getElementById(id);
const hash = new URLSearchParams(location.hash.slice(1));

const codeInput = $('class-code');
const secretInput = $('class-secret');
codeInput.value = hash.get('c') || '';
secretInput.value = hash.get('k') || '';

function updateClassInfo() {
  const info = $('class-info');
  if (codeInput.value.trim()) {
    info.textContent = `班級：${codeInput.value.trim()}`;
    info.classList.remove('warn');
  } else {
    info.textContent = '請先掃描老師的 QR code 進入';
    info.classList.add('warn');
    $('class-manual').open = true;
  }
}
codeInput.addEventListener('input', updateClassInfo);
updateClassInfo();

let current = null; // { fields, result }

function fields() {
  return {
    classCode: codeInput.value,
    secret: secretInput.value,
    name: $('name').value,
    birthday: $('birthday').value,
    seat: $('seat').value,
  };
}

function showArt(result, animate) {
  const art = $('art');
  art.innerHTML = result.svg;
  art.classList.toggle('labeled', $('label-toggle').checked);
  art.querySelectorAll('g[data-step]').forEach((g) => g.style.setProperty('--i', g.dataset.step));
  art.classList.remove('growing');
  if (animate) {
    void art.offsetWidth; // 重新觸發動畫
    art.classList.add('growing');
  }
}

function showCard(card) {
  $('card').innerHTML =
    `<h2>${escapeXml(card.zhName)}</h2>` +
    `<p class="latin">${escapeXml(card.latinName)} <small>（虛構學名）</small></p>` +
    '<dl>' + card.lines.map(([k, v]) => `<dt>${escapeXml(k)}</dt><dd>${escapeXml(v)}</dd>`).join('') + '</dl>';
}

function generate(animate = true) {
  const f = fields();
  const result = renderTotem(f, { label: $('label-toggle').checked });
  if (!result.ok) {
    $('errors').textContent = result.errors.join('、');
    if (result.errors.includes('缺少班級代碼')) $('class-manual').open = true;
    return;
  }
  $('errors').textContent = '';
  current = { fields: f, result };
  $('form-view').hidden = true;
  $('result-view').hidden = false;
  showArt(result, animate);
  showCard(result.card);
  window.scrollTo(0, 0);
}

$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  generate(true);
});

$('art').addEventListener('click', () => $('art').classList.remove('growing'));

$('label-toggle').addEventListener('change', () => {
  if (current) generate(false);
});

$('again').addEventListener('click', () => {
  $('result-view').hidden = true;
  $('form-view').hidden = false;
});

// ---- 下載 ----

function svgBlob(svg) {
  return new Blob([svg], { type: 'image/svg+xml' });
}

async function pngBlob(svg, width = 2048) {
  const [, w, h] = svg.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
  const url = URL.createObjectURL(svgBlob(svg));
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = Math.round((width * h) / w);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}

function download(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

$('dl-png').addEventListener('click', async () => {
  if (!current) return;
  download(await pngBlob(current.result.svg), `${current.result.fileBase}.png`);
});

$('dl-svg').addEventListener('click', () => {
  if (!current) return;
  download(svgBlob(current.result.svg), `${current.result.fileBase}.svg`);
});

// 「存到手機」：支援分享檔案的手機（需 https）才顯示，可以直接存進相簿
const probe = typeof File === 'function' ? new File([''], 'x.png', { type: 'image/png' }) : null;
if (probe && navigator.canShare && navigator.canShare({ files: [probe] })) {
  $('share').hidden = false;
  $('share').addEventListener('click', async () => {
    if (!current) return;
    const file = new File([await pngBlob(current.result.svg)], `${current.result.fileBase}.png`, { type: 'image/png' });
    try {
      await navigator.share({ files: [file], title: '我的細胞圖騰' });
    } catch {
      /* 使用者取消分享 */
    }
  });
}

// 開發用：網址加 #demo=1 會自動填入假資料並產生（無頭瀏覽器截圖測試用）
if (hash.get('demo') === '1') {
  if (!codeInput.value) codeInput.value = 'DEMO';
  updateClassInfo();
  $('name').value = '王小明';
  $('birthday').value = '2008-05-12';
  $('seat').value = '7';
  if (hash.get('label') === '1') $('label-toggle').checked = true;
  generate(hash.get('anim') === '1');
}
