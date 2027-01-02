/** Semantic checks for project content shared by PDF, DOCX, and canvas preview, plus theme, pagination, and style checks. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const context = vm.createContext({ window: {} });
for (const file of ['export-content.js', 'export-ir.js', 'preview-renderer.js', 'theme-config.js', 'style-manager.js',
  'pdf-exporter.js', 'docx-exporter.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, 'portfolio/admin/utils', file), 'utf8'), context);
}
const data = Object.fromEntries(['projects', 'profile', 'expertise', 'manager'].map(name =>
  [name, JSON.parse(fs.readFileSync(path.join(root, `portfolio/data/${name}.json`), 'utf8'))]));
const flatten = node => [node, ...(node.children || []).flatMap(flatten)];
for (const lang of ['ko', 'en']) {
  const ir = context.window.ExportIR.build(data, { sections: ['projects'] }, lang);
  const nodes = flatten(ir);
  const preview = Object.create(context.window.DocumentPreviewRenderer.prototype);
  preview.currentLang = lang;
  preview.theme = { spacing: { page: { marginLeft: 72, marginRight: 72 } } };
  const elements = [];
  preview.buildProjectsElements(elements, data.projects, { fontSize: { h3: 16, body: 11 } });
  for (const project of Object.values(data.projects).flat()) {
    const title = typeof project.title === 'string' ? project.title : project.title[lang];
    assert(nodes.some(node => node.role === 'projectTitle' && node.text === title), `IR missing ${title}`);
    assert(elements.some(node => node.type === 'projectTitle' && node.text === title), `Preview missing ${title}`);
  }
  for (const project of data.projects.openSource) {
    const group = nodes.find(node => node.role === 'project' && node.children.some(child =>
      child.role === 'projectTitle' && child.text === project.title));
    const details = group.children.find(node => node.role === 'projectDetail' && node.variant === 'features');
    assert.deepEqual(Array.from(details?.items || [], item => item.text), project.expanded.features[lang],
      `IR missing detail summary: ${project.id}`);
    for (const feature of project.expanded.features[lang]) {
      assert(elements.some(node => node.text === `• ${feature}`), `Preview missing detail: ${project.id}`);
    }
    assert(nodes.some(node => node.text === project.status[lang]), `IR missing status: ${project.id}`);
    assert(elements.some(node => node.text === project.status[lang]), `Preview missing status: ${project.id}`);
    for (const source of project.sources) {
      assert(nodes.some(node => node.role === 'projectLink' && node.url === source.url && node.text === source.label[lang]));
      assert(elements.some(node => node.text.includes(source.url) && node.text.includes(source.label[lang])));
    }
  }
  const coverStats = nodes.find(node => node.type === 'statsRow').items;
  assert.equal(JSON.stringify(coverStats), JSON.stringify(preview.buildCoverStats(data)));
  assert.equal(coverStats.length, data.profile.careerMetrics.length);
  assert(coverStats.every(stat => !/Certifications|글로벌 인증/.test(stat.label)));
  const unsafe = context.window.ExportContent.getProjectContext({ sources: [
    { label: { ko: 'unsafe', en: 'unsafe' }, url: 'javascript:alert(1)' }
  ] }, lang);
  assert.equal(unsafe.length, 0, 'Unsafe document links must be excluded');
  console.log(`PASS: ${lang} project content, detail summaries, support notes, evidence links, complete preview, and career stats`);
}

// ── Themes ────────────────────────────────────────────────────────────────
// The exporters never paint a page background, so text lands on white paper.
const luminance = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrastOnWhite = hex => 1.05 / (luminance(hex) + 0.05);
for (const theme of Object.values(context.window.ThemeConfig.defaultThemes)) {
  const { background, text } = theme.colors;
  assert(contrastOnWhite(background.page) < 1.1,
    `Theme ${theme.id} assumes a dark page that the exporters never paint`);
  for (const key of ['primary', 'secondary']) {
    assert(contrastOnWhite(text[key]) >= 4.5, `Theme ${theme.id}: text.${key} is unreadable on white paper`);
  }
}
console.log('PASS: every theme is readable on white paper');

// ── Page breaks between sections ──────────────────────────────────────────
const sectionBreaks = (sections, options) => {
  const ir = context.window.ExportIR.build(data, { sections, ...options }, 'en');
  return Array.from(ir.children).filter(node => sections.includes(node.id)).map(node => {
    assert.equal(!!node.children[0].pageBreakBefore, node.pageBreakBefore, `Heading and section disagree: ${node.id}`);
    return node.pageBreakBefore;
  });
};
const three = ['expertise', 'manager', 'projects'];
assert.deepEqual(sectionBreaks(three, { pageBreakBetweenSections: true }), [true, true, true],
  'Cover, option on: a section does not start on a new page');
assert.deepEqual(sectionBreaks(three, { pageBreakBetweenSections: false }), [true, false, false],
  'Cover, option off: the option is ignored, or the first section runs into the cover');
assert.deepEqual(sectionBreaks(['career', 'expertise', 'manager'], { pageBreakBetweenSections: false }), [true, false],
  'Cover, option off: a leading section without data uses up the break after the cover');
assert.deepEqual(sectionBreaks(three, { includeCoverPage: false, pageBreakBetweenSections: true }), [false, true, true],
  'No cover: the first section must stay below the inline header');
console.log('PASS: page breaks follow the option, and the first section leaves the cover');

// ── PDF pagination ────────────────────────────────────────────────────────
const pdf = context.window.PDFExporter;
pdf.currentLang = 'en';
pdf.initializeTheme('executive');
const definition = () => pdf.buildDocument({}, [], { title: 'T', author: 'A', includeCoverPage: false });

const title = { text: 'H', headlineLevel: 1 }, rule = { canvas: [], headlineLevel: 2 };
const body = { text: 'body' }, container = { stack: true };
const footer = definition().footer(2, 3).stack.map(({ stack, ...node }) => node);
const movesHeading = (following, next, previous) =>
  definition().pageBreakBefore(title, following, next, previous);
assert.equal(movesHeading([rule, container, ...footer], [body], [container, body]), true,
  'A heading alone at the page end stays behind');
assert.equal(movesHeading([rule, body, ...footer], [body], [container, body]), false,
  'A heading with content below it is moved for no reason');
assert.equal(movesHeading([rule, ...footer], [container, ...footer], [container, body]), false,
  'A heading without any following content is moved');
assert.equal(movesHeading([rule, ...footer], [body], [container, title, rule]), false,
  'A heading at the page top is moved, which leaves a blank page');

for (const group of flatten(context.window.ExportIR.build(data, { sections: ['projects'] }, 'en'))
  .filter(node => node.role === 'project')) {
  const name = group.children[0].text;
  const lists = group.children.filter(node => node.role === 'projectDetail');
  const chunks = pdf.renderNode(group, {});
  assert.equal(chunks.length, Math.max(1, lists.length), `Project is not split by detail block: ${name}`);
  lists.forEach((list, i) => {
    const [label, items] = chunks[i].stack.slice(-2);
    assert(chunks[i].unbreakable && /^\[ .* \]$/.test(label.text) && items.stack?.length === list.items.length,
      `Detail label can be separated from its list: ${name}`);
  });
}

// Lay out real pages with pdfmake. Synthetic node lists cannot show that
// pdfmake passes empty lists to a callback without declared parameters, or
// that it reports a moved unbreakable block on its old page, or that it
// lists the footer as following content.
globalThis.window = globalThis;
for (const file of ['pdfmake.min.js', 'vfs_fonts.js']) {
  vm.runInThisContext(fs.readFileSync(path.join(root, 'portfolio/admin/vendor', file), 'utf8'));
}
const layout = doc => new Promise(resolve => globalThis.pdfMake.createPdf(doc)._createDoc({}, result =>
  resolve(result._pdfMakePages.map(page => page.items.filter(item => item.type === 'line')
    .map(item => item.item.inlines.map(inline => inline.text).join('').trim())))));
const headings = [
  { type: 'heading', role: 'section', text: 'SECTION' }, { type: 'heading', role: 'subsection', text: 'Subsection' }
];
const items = ['one', 'two', 'three'].map(text => ({ text }));
const followers = {
  list: [{ type: 'bulletList', role: 'managerImpact', items }],
  project: [{ type: 'group', role: 'project', children: [
    { type: 'paragraph', role: 'projectTitle', text: 'Project' },
    { type: 'paragraph', role: 'blockLabel', text: '[ Roles ]' }, { type: 'bulletList', role: 'projectDetail', items }
  ] }]
};
for (const [kind, nodes] of Object.entries(followers)) {
  for (let filler = 20; filler <= 42; filler++) {
    const doc = definition();
    // Start on page 2, because page 1 has no footer.
    doc.content = [
      { text: 'page 1', pageBreak: 'after' },
      ...Array.from({ length: filler }, () => ({ text: 'filler', fontSize: 11, lineHeight: 1.4 })),
      ...pdf.renderSection({ children: [...headings, ...nodes] })
    ];
    const pages = (await layout(doc)).map(lines => lines.filter(line => line !== 'A' && !/^\d+ \/ \d+$/.test(line)));
    for (const lines of pages) {
      assert(!['SECTION', 'Subsection'].includes(lines.at(-1)), `Heading stranded before a ${kind} (${filler} lines above)`);
    }
    assert(pages.flat().some(line => line.endsWith('three')), `Content before a ${kind} is cut off (${filler} lines above)`);
  }
}
console.log('PASS: PDF headings stay with their content and projects split between detail blocks');

// ── Korean font retry ─────────────────────────────────────────────────────
Object.assign(context, { btoa, pdfMake: {}, console: { ...console, warn() {}, log() {} } });
context.fetch = async () => { throw new Error('offline'); };
assert.equal((await pdf.loadKoreanFont()).regular, false);
context.fetch = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) });
assert.equal((await pdf.loadKoreanFont()).regular, true, 'A failed font download blocks every later export');
console.log('PASS: a failed font download is retried');

// ── DOCX styles ───────────────────────────────────────────────────────────
vm.runInContext(fs.readFileSync(path.join(root, 'portfolio/admin/vendor/docx.umd.js'), 'utf8'), context);
const docxExporter = context.window.DOCXExporter;
for (const [lang, locale] of [['ko', 'ko-KR'], ['en', 'en-US']]) {
  docxExporter.currentLang = lang;
  docxExporter.initializeTheme('executive');
  const styles = JSON.stringify(docxExporter.buildDocument({}, [], { title: 'T', author: 'A' }).Styles);
  assert.match(styles, /"w:rPrDefault".*"eastAsia":"Malgun Gothic"/, 'DOCX has no default font for Hangul');
  assert(styles.includes(`"${locale}"`), `DOCX proofing language is not ${locale}`);
}
for (const [role, style] of [['section', 'Heading1'], ['subsection', 'Heading2'], ['expertiseCategory', 'Heading2']]) {
  assert(JSON.stringify(docxExporter.renderHeading({ role, text: 'H' })).includes(`"${style}"`),
    `DOCX ${role} heading is missing from the navigation pane`);
}
console.log('PASS: DOCX declares fonts, language, and heading styles');
