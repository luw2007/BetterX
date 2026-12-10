import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { compactCss, compactStyleTemplate } from '../scripts/strip-comments.mjs';

const fixture = `
  /* removable */
  .parent .child {
    width: calc(100% - 16px);
    content: "keep  two spaces /* and comment text */";
  }
`;
const compactedFixture = compactCss(fixture);
assert.equal(
  compactedFixture,
  '.parent .child { width: calc(100% - 16px); content: "keep  two spaces /* and comment text */"; }'
);

const styleParts = [
  ['../src/ui/styles-base.part.js', 'const BETTERX_STYLE_BASE = `'],
  ['../src/ui/styles-panel.part.js', 'const BETTERX_STYLE_PANEL = `'],
  ['../src/ui/styles.part.js', 'const BETTERX_STYLE_SETTINGS = `'],
];
const release = await readFile(new URL('../更好的X（BetterX）v4.4.1.js', import.meta.url), 'utf8');
const closing = '`;';
const extractCss = (text, opening) => {
  const start = text.indexOf(opening);
  assert.ok(start >= 0, `找不到样式块 ${opening}`);
  const cssStart = start + opening.length;
  const end = text.indexOf(closing, cssStart);
  assert.ok(end > cssStart, `找不到样式结束标记 ${opening}`);
  return text.slice(cssStart, end);
};

let totalLines = 0;
const styleSources = [];
const builtChunks = [];
for (const [path, opening] of styleParts) {
  const source = await readFile(new URL(path, import.meta.url), 'utf8');
  const compactedSource = compactStyleTemplate(source);
  const builtChunk = extractCss(release, opening);
  totalLines += source.split(/\r?\n/).length;
  assert.equal(builtChunk, extractCss(compactedSource, opening));
  assert.doesNotMatch(builtChunk, /[\r\n]/, `发布物中的静态 CSS (${opening}) 应压缩为一行`);
  assert.doesNotMatch(builtChunk, /\/\*/, `发布物中的 CSS 注释 (${opening}) 应移除`);
  styleSources.push(source);
  builtChunks.push(builtChunk);
}
const styleSource = styleSources.join('\n');
const builtCss = builtChunks.join(' ');

assert.ok(totalLines > 700, '源码 CSS 应继续保留可读排版');
assert.match(builtCss, /calc\(100vw - 16px\)/, 'calc 运算符所需空白必须保留');
assert.match(builtCss, /content: '‹'/, 'CSS 字符串内容必须保留');
assert.match(styleSource,
  /#BetterX-root\.BetterX-mobile\.BetterX-mobile-badge-collapsed #BetterX-badge \{[^}]*position: relative; z-index: 2;/,
  '半透明小蓝条应覆盖打开的移动端面板，以便再次点击');
assert.match(styleSource,
  /#BetterX-root\.BetterX-mobile\.is-open:not\(\.BetterX-mobile-badge-collapsed\) #BetterX-badge/,
  '面板打开时只应禁止普通移动端徽标点击');

console.log('Build compacts static CSS while preserving source formatting and significant whitespace.');
