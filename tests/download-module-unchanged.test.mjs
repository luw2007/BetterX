import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const downloadParts = [
  '../src/download/download-naming-media.part.js',
  '../src/download/download-encoders.part.js',
  '../src/download/download.part.js',
];
const downloadModule = (await Promise.all(
  downloadParts.map((part) => readFile(new URL(part, import.meta.url), 'utf8'))
)).join('').replace(/\r\n/g, '\n');
const actual = createHash('sha256').update(downloadModule).digest('hex').toUpperCase();
const expected = '5F3080CDE97ABD02C6B43CCAF2817914476508947FCE51CB4C34112024900CCB';
assert.equal(actual, expected, '下载模块已变更；若是有意修改，请在完成回归后更新基准哈希');

console.log('Download module matches the reviewed media selection, quiet indicator, multilingual naming and GIF baseline.');
