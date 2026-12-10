import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { compactI18nEntries } from '../scripts/strip-comments.mjs';

const i18nParts = [
  ['../src/00-bootstrap-i18n.part.js', 'const UI_TEXT_ENTRIES_CORE = ['],
  ['../src/01-i18n-settings.part.js', 'const UI_TEXT_ENTRIES_SETTINGS = ['],
  ['../src/02-i18n-runtime.part.js', 'const UI_TEXT_ENTRIES_FEATURES = ['],
];
const release = await readFile(new URL('../更好的X（BetterX）v4.4.1.js', import.meta.url), 'utf8');
const extractBlock = (text, opening) => {
  const start = text.indexOf(opening);
  assert.ok(start >= 0, `找不到翻译表 ${opening}`);
  const after = start + opening.length;
  const nextPart = text.indexOf('\n  const UI_TEXT_ENTRIES', after);
  const nextReleasePart = text.indexOf('\nconst UI_TEXT_ENTRIES', after);
  const boundaryCandidates = [nextPart, nextReleasePart].filter((idx) => idx > after);
  const boundary = boundaryCandidates.length ? Math.min(...boundaryCandidates) : text.length;
  const end = text.lastIndexOf('];', boundary) + 2;
  assert.ok(end > start + 1, `找不到翻译表结束标记 ${opening}`);
  return text.slice(start, end);
};

let totalSourceLines = 0;
const sourceBlocks = [];
const builtBlocks = [];
for (const [path, opening] of i18nParts) {
  const source = await readFile(new URL(path, import.meta.url), 'utf8');
  const sourceBlock = extractBlock(source, opening);
  const builtBlock = extractBlock(release, opening);
  totalSourceLines += sourceBlock.split(/\r?\n/).length;
  assert.doesNotMatch(builtBlock, /[\r\n]/, `发布物中的翻译表 ${opening} 应压缩为一行`);
  assert.equal(builtBlock, extractBlock(compactI18nEntries(source), opening));
  sourceBlocks.push(sourceBlock);
  builtBlocks.push(builtBlock);
}
assert.ok(totalSourceLines > 200, '源码翻译表应继续保留可读排版');
const combine = 'const UI_TEXT_ENTRIES = [...UI_TEXT_ENTRIES_CORE, ...UI_TEXT_ENTRIES_SETTINGS, ...UI_TEXT_ENTRIES_FEATURES];';
assert.ok(release.includes(combine), '发布物中应合并全部翻译表分区');
const evaluateEntries = (blocks) => vm.runInNewContext(`(() => { ${blocks.join('\n')}\n${combine}\nreturn UI_TEXT_ENTRIES; })()`);
assert.deepEqual(
  JSON.parse(JSON.stringify(evaluateEntries(builtBlocks))),
  JSON.parse(JSON.stringify(evaluateEntries(sourceBlocks))),
  '压缩前后的四语言翻译数据必须逐项一致'
);

console.log('Build compacts i18n data while preserving every translation entry.');
