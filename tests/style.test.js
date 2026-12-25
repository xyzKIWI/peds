'use strict';

// 樣式檢查（不需瀏覽器）：顏色對比 ≥ 4.5:1（WCAG 2.1 AA 一般文字），淺色與深色模式都要過。
// 規則：--accent、--warn 本色只當邊框與圖示；文字用 --accent-text、--warn-text；
//       實心底配白字用 --accent-fill、--warn-fill；淺藍底上的灰字用 --muted-on-soft。

const { describe, test } = require('node:test');
const { assert, html } = require('./helpers.js');

const css = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
function tokens(block) {
  const out = {};
  for (const m of block.matchAll(/--([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) out[m[1]] = m[2].toLowerCase();
  return out;
}
const light = tokens(css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {'))));
const darkStart = css.indexOf('@media (prefers-color-scheme: dark)');
const dark = { ...light, ...tokens(css.slice(darkStart, css.indexOf('}', css.indexOf(':root {', darkStart)))) };

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

const PAIRS = [
  ['accent-text', 'card'], ['accent-text', 'bg'], ['accent-text', 'accent-soft'],
  ['warn-text', 'card'], ['warn-text', 'warn-soft'],
  ['muted', 'card'], ['muted', 'bg'], ['muted-on-soft', 'accent-soft'],
  ['text', 'card'], ['text', 'bg']
];

for (const [mode, t] of [['淺色', light], ['深色', dark]]) {
  describe(`${mode}模式顏色對比 ≥ 4.5:1`, () => {
    for (const [fg, bg] of PAIRS) {
      test(`--${fg} 在 --${bg} 上`, () => {
        assert.ok(t[fg] && t[bg], `缺少 token --${fg} 或 --${bg}`);
        const r = contrast(t[fg], t[bg]);
        assert.ok(r >= 4.5, `${t[fg]} on ${t[bg]} = ${r.toFixed(2)}`);
      });
    }
    for (const fill of ['accent-fill', 'warn-fill']) {
      test(`白字在 --${fill} 上`, () => {
        const r = contrast('#ffffff', t[fill]);
        assert.ok(r >= 4.5, `#ffffff on ${t[fill]} = ${r.toFixed(2)}`);
      });
    }
  });
}

describe('文字不使用只當邊框的顏色', () => {
  test('沒有 color: var(--accent) 或 color: var(--warn)（含 JS 產生的 inline style）', () => {
    assert.deepEqual(html.match(/(?<![-\w])color: ?var\(--accent\)/g), null);
    assert.deepEqual(html.match(/(?<![-\w])color: ?var\(--warn\)/g), null);
  });
  test('選取中的分頁與禁用橫幅用 -fill 色當底', () => {
    assert.match(css, /\.tab\.active \{ background: var\(--accent-fill\)/);
    assert.match(css, /\.contra-banner\.severe \{ background: var\(--warn-fill\)/);
  });
});
