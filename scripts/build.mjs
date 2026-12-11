import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  compactAdultSpamRules, compactI18nEntries, compactPanelTemplate, compactStyleTemplate,
  compactStaticBlocks, stripStandaloneSourceComments,
} from './strip-comments.mjs';

const BASE_VERSION = '4.4.1';
const root = resolve(import.meta.dirname, '..');
const outputPath = resolve(root, `更好的X（BetterX）v${BASE_VERSION}.js`);

function parseBuildArgs(argv) {
  let releaseDir = '';
  let buildNumber = '';
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--release-dir' && argv[i + 1]) releaseDir = argv[++i];
    else if (argv[i] === '--build-number' && argv[i + 1]) buildNumber = argv[++i];
  }
  if (buildNumber && !/^\d+$/.test(buildNumber)) {
    throw new Error(`Build aborted: invalid --build-number "${buildNumber}".`);
  }
  return { releaseDir, buildNumber };
}
const { releaseDir, buildNumber } = parseBuildArgs(process.argv.slice(2));
const parts = [
  'src/00-bootstrap-i18n.part.js',
  'src/01-i18n-settings.part.js',
  'src/02-i18n-runtime.part.js',
  'src/core/config-state.part.js',
  'src/core/utilities-filtering.part.js',
  'src/core/keyword-matching.part.js',
  'src/core/notification-accounts.part.js',
  'src/core/storage-db.part.js',
  'src/core/storage-render.part.js',
  'src/core/storage-posts.part.js',
  'src/core/network-registry.part.js',
  'src/core/network-notifications.part.js',
  'src/core/network-harvest.part.js',
  'src/download/download-naming-media.part.js',
  'src/download/download-encoders.part.js',
  'src/download/download.part.js',
  'src/download/media-picker.part.js',
  'src/features/author-links.part.js',
  'src/features/post-short-links.part.js',
  'src/features/post-links-markdown.part.js',
  'src/features/notification-reconcile.part.js',
  'src/features/screenshot-render.part.js',
  'src/features/screenshot-menu.part.js',
  'src/features/media-age-dialogs.part.js',
  'src/features/compact-media-layout.part.js',
  'src/features/ads-filter.part.js',
  'src/features/ads-layout.part.js',
  'src/features/layout-feed-modes.part.js',
  'src/features/dismiss-widgets.part.js',
  'src/features/adult-spam.part.js',
  'src/posts/capture.part.js',
  'src/ui/image-preview-interactions.part.js',
  'src/ui/panel-nav-io.part.js',
  'src/ui/panel-state.part.js',
  'src/ui/panel-actions.part.js',
  'src/ui/tag-editors.part.js',
  'src/ui/panel-events.part.js',
  'src/ui/panel.part.js',
  'src/ui/styles-base.part.js',
  'src/ui/styles-panel.part.js',
  'src/ui/styles.part.js',
  'src/core/observers-lifecycle.part.js',
  'src/features/navigation.part.js',
  'src/main.part.js',
];

const chunks = await Promise.all(parts.map((part) => readFile(resolve(root, part), 'utf8')));
const releaseTransforms = new Map([
  ['src/00-bootstrap-i18n.part.js', compactI18nEntries],
  ['src/01-i18n-settings.part.js', compactI18nEntries],
  ['src/02-i18n-runtime.part.js', (source) => compactStaticBlocks(compactI18nEntries(source), [
    ['const UI_LANGUAGE = detectUiLanguage();', 'function uiText'],
  ])],
  ['src/core/config-state.part.js', (source) => compactStaticBlocks(source, [
    ['const FILTERS = [', 'const PROFILE_DEFAULT_VIEW_OPTIONS ='],
    ['const POST_SHOW_MORE_LABELS = new Set([', 'const PROFILE_DEFAULT_VIEW_REDIRECT_GUARD_KEY ='],
    ['const SETTINGS_SCHEMA = Object.freeze({', 'const DEFAULT_SETTINGS ='],
  ])],
  ['src/core/utilities-filtering.part.js', (source) => compactStaticBlocks(source, [
    ['const TIME_FORMATTER = new Intl.DateTimeFormat(UI_LANGUAGE, {', 'function formatTime'],
    ['const RESERVED_TOP_PATHS = new Set([', 'function getActiveTabText'],
    ['const VIDEO_CONTAINER_SELECTORS = [', 'const MEDIA_ASSET_RE ='],
  ])],
  ['src/core/storage-posts.part.js', (source) => compactStaticBlocks(source, [
    ['const SETTINGS_EFFECT_ORDER = [', 'function runSettingsEffects'],
  ])],
  ['src/core/network-registry.part.js', (source) => compactStaticBlocks(source, [
    ['const TWEET_DETAIL_FEATURES = {', 'function setBoundedRegistryEntry'],
  ])],
  ['src/features/adult-spam.part.js', compactAdultSpamRules],
  ['src/features/media-age-dialogs.part.js', (source) => compactStaticBlocks(source, [
    ['const CARD_CONTENT_SEL = [', 'function revealCardUnderMask'],
  ])],
  ['src/features/ads-filter.part.js', (source) => compactStaticBlocks(source, [
    ['const PREMIUM_UPSELL_LABELS = new Set([', 'const PREMIUM_UPSELL_ACTION_LABELS = new Set(['],
  ])],
  ['src/features/ads-layout.part.js', (source) => compactStaticBlocks(source, [
    ['const LAYOUT_NAV_LABELS = new Set([', 'function layoutEnhancementsActive'],
  ])],
  ['src/ui/panel-actions.part.js', (source) => compactStaticBlocks(source, [
    ['const SETTING_REMOVE_ACTIONS = Object.freeze({', 'function dispatchSettingRemoveAction'],
    ['const PANEL_ACTION_HANDLERS = Object.freeze({', 'function dispatchPanelAction'],
    ['const PANEL_ELEMENT_IDS = Object.freeze({', 'function bindPanelElements'],
  ])],
  ['src/ui/panel.part.js', compactPanelTemplate],
  ['src/ui/styles-base.part.js', compactStyleTemplate],
  ['src/ui/styles-panel.part.js', compactStyleTemplate],
  ['src/ui/styles.part.js', compactStyleTemplate],
]);
const output = chunks.map((chunk, index) => {
  const transform = releaseTransforms.get(parts[index]);
  return stripStandaloneSourceComments(transform ? transform(chunk) : chunk);
}).join('');

if (!output.startsWith('// ==UserScript==')) {
  throw new Error('Build aborted: userscript metadata header is missing.');
}
if (!output.includes(`// @version      ${BASE_VERSION}`)) {
  throw new Error(`Build aborted: expected version ${BASE_VERSION}.`);
}
if (!output.trimEnd().endsWith('})();')) {
  throw new Error('Build aborted: userscript wrapper is incomplete.');
}

await writeFile(outputPath, output, 'utf8');
console.log(`Built ${parts.length} modules -> ${outputPath}`);

if (releaseDir) {
  const releaseVersion = buildNumber ? `${BASE_VERSION}.${buildNumber}` : BASE_VERSION;
  const releaseOutput = buildNumber
    ? output.replace(`// @version      ${BASE_VERSION}`, `// @version      ${releaseVersion}`)
    : output;
  const metaMarker = '// ==/UserScript==';
  const metaEnd = releaseOutput.indexOf(metaMarker);
  if (metaEnd < 0) throw new Error('Build aborted: metadata closing tag is missing.');
  const metaOutput = `${releaseOutput.slice(0, metaEnd + metaMarker.length)}\n`;
  const targetDir = resolve(root, releaseDir);
  await mkdir(targetDir, { recursive: true });
  const userPath = resolve(targetDir, 'betterx.user.js');
  const metaPath = resolve(targetDir, 'betterx.meta.js');
  await Promise.all([
    writeFile(userPath, releaseOutput, 'utf8'),
    writeFile(metaPath, metaOutput, 'utf8'),
  ]);
  console.log(`Built release v${releaseVersion} -> ${userPath}, ${metaPath}`);
}
