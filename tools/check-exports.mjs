/** Semantic checks for project content shared by PDF, DOCX, and canvas preview, plus theme, pagination, style, and quick export checks. */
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
// Lay out real pages with pdfmake: what ends up together on a page cannot be
// seen in the document definition.
globalThis.window = globalThis;
for (const file of ['pdfmake.min.js', 'vfs_fonts.js']) {
  vm.runInThisContext(fs.readFileSync(path.join(root, 'portfolio/admin/vendor', file), 'utf8'));
}
const MARGIN = 72, BODY_HEIGHT = 841.89 - 2 * MARGIN;
/** Body lines per page (no footer): text, and bottom edge as a share of the body height. */
const layout = doc => new Promise(resolve => globalThis.pdfMake.createPdf(doc)._createDoc({}, result =>
  resolve(result._pdfMakePages.map(page => page.items.filter(item => item.type === 'line')
    .map(({ item }) => ({
      text: item.inlines.map(inline => inline.text).join('').trim(),
      bottom: (item.y + item.getHeight() - MARGIN) / BODY_HEIGHT
    })).filter(line => line.bottom <= 1.001)))));
/** Check the page breaks of a document that renders the given IR nodes. */
const checkBreaks = (pages, nodes, where) => {
  const titles = new Set(nodes.filter(node => node.type === 'heading' || node.role === 'blockLabel')
    .flatMap(node => [node.text, node.text.toUpperCase(), `[ ${node.text} ]`])
    .concat(nodes.flatMap(node => (node.cells || []).map(cell => `◆  ${cell.title}`))));
  for (const lines of pages) {
    assert(!titles.has(lines.at(-1)?.text), `A page ends with a heading, label, or table cell title: ${lines.at(-1)?.text} (${where})`);
  }
  const itemPages = pages.flatMap((lines, page) => lines.filter(line => line.text.startsWith('·')).map(() => page));
  const lists = nodes.filter(node => node.type === 'bulletList');
  assert.equal(itemPages.length, lists.reduce((sum, list) => sum + list.items.length, 0),
    `List items are cut off at a page end (${where})`);
  for (const { items } of lists) {
    const counts = Object.values(Object.groupBy(itemPages.splice(0, items.length), page => page)).map(group => group.length);
    assert(items.length === 1 || !counts.includes(1),
      `A page break leaves a single list item behind: ${items[0].text} (${where})`);
  }
};

// Every position of the page end relative to a heading and what follows it.
const listOf = (role, count) => ({
  type: 'bulletList', role, items: Array.from({ length: count }, (_, i) => ({ text: `item ${i + 1}` }))
});
const headings = [
  { type: 'heading', role: 'section', text: 'Section' }, { type: 'heading', role: 'subsection', text: 'Subsection' }
];
const cells = Array.from({ length: 4 }, (_, i) => ({ title: `Skill ${i}`, description: 'description' }));
const samples = {
  table: [{ type: 'table', role: 'softSkillsGrid', cells }],
  'short list': [listOf('managerImpact', 3)],
  'long list': [listOf('managerImpact', 6)],
  project: [{ type: 'group', role: 'project', children: [
    { type: 'paragraph', role: 'projectTitle', text: 'Project' },
    { type: 'paragraph', role: 'blockLabel', text: '[ Roles ]' }, listOf('projectDetail', 4)
  ] }]
};
for (const [name, nodes] of Object.entries(samples)) {
  for (let filler = 20; filler <= 42; filler++) {
    const section = { children: [...headings, ...nodes] };
    const doc = pdf.buildDocument({}, [], { title: 'T', author: 'A', includeCoverPage: false });
    doc.content = [
      ...Array.from({ length: filler }, () => ({ text: 'filler', fontSize: 11, lineHeight: 1.4 })),
      ...pdf.renderSection(section)
    ];
    checkBreaks(await layout(doc), flatten(section), `${name}, ${filler} lines above`);
  }
}

// The whole portfolio. Only English, because the bundled Roboto has no Hangul.
const sections = ['expertise', 'manager', 'projects', 'career', 'education', 'testimonials'];
const allData = Object.fromEntries([...sections, 'profile'].map(name =>
  [name, JSON.parse(fs.readFileSync(path.join(root, `portfolio/data/${name}.json`), 'utf8'))]));
const portfolio = { includeCoverPage: true, pageBreakBetweenSections: false };
const pages = await layout(pdf.buildDocument(allData, sections, portfolio));
checkBreaks(pages, flatten(context.window.ExportIR.build(allData, { sections, ...portfolio }, 'en')), 'portfolio');
pages.slice(1, -1).forEach((lines, i) => {
  const fill = Math.max(...lines.map(line => line.bottom));
  assert(fill >= 0.65, `Page ${i + 2} is only ${Math.round(fill * 100)}% full: a block is too large to fill the page end`);
});
console.log(`PASS: PDF pages are well filled (${pages.length} pages) and break only between related lines`);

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

// ── Quick export ──────────────────────────────────────────────────────────
// The quick export buttons must export what the options dialog exports when
// it is opened and confirmed without a change.
const store = new Map();
const admin = vm.createContext({
  window: {}, document: { addEventListener() {} },
  localStorage: { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)) }
});
for (const file of ['utils/theme-config.js', 'utils/style-manager.js', 'utils/section-order-manager.js', 'admin.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, 'portfolio/admin', file), 'utf8'), admin);
}
const app = Object.create(vm.runInContext('AdminApp', admin).prototype);
// The editor language is English, so an export that follows it shows up.
Object.assign(app, { data, currentLang: 'en', showExportProgress() {}, hideExportProgress() {}, showToast() {} });
const exported = async (format, ...args) => {
  let options;
  const exporter = async (_, received) => { options = received; return { filename: received.filename }; };
  admin.window.PDFExporter = { isAvailable: () => true, generatePDF: exporter };
  admin.window.DOCXExporter = { isAvailable: () => true, generateDOCX: exporter };
  await (format === 'pdf' ? app.exportPDF(...args) : app.exportDOCX(...args));
  return JSON.parse(JSON.stringify(options));
};
const allSections = ['expertise', 'manager', 'projects', 'career', 'education', 'testimonials'];

assert.deepEqual(await exported('pdf'), {
  sections: allSections, filename: 'portfolio_ko.pdf', author: '신동철', theme: 'executive', themeOverrides: null,
  includeCoverLetter: false, includeCompensation: false, personalInfoFields: [],
  pageBreakBetweenSections: false, language: 'ko'
}, 'Quick export without saved preferences differs from the unchanged dialog');

const fieldIds = data.profile.fields.map(field => field.id);
assert(fieldIds.length >= 2, 'profile.json needs two fields for the personal info check');
for (const [key, value] of Object.entries({
  portfolioExportTheme: 'minimal', portfolioExportLanguage: 'en', 'export-include-cover-letter': 'true',
  'export-page-break-sections': 'true', 'export-include-compensation': 'true',
  'export-personal-info-fields': JSON.stringify(['removed-field', fieldIds.at(-1), fieldIds[0]]),
  'export-section-order': JSON.stringify([
    { id: 'career', included: true }, { id: 'projects', included: false }, { id: 'removed-section', included: true }
  ])
})) store.set(key, value);
const savedSections = ['career', 'expertise', 'manager', 'education', 'testimonials'];
const savedOptions = {
  sections: savedSections, filename: 'portfolio_en.docx', author: 'Dongcheol Shin', theme: 'minimal', themeOverrides: null,
  includeCoverLetter: true, includeCompensation: false, personalInfoFields: [fieldIds[0], fieldIds.at(-1)],
  pageBreakBetweenSections: true, language: 'en'
};
assert.deepEqual(await exported('docx'), savedOptions, 'Quick export ignores a saved export preference');
admin.window.PortfolioData = { compensation: {} };
assert.deepEqual(await exported('docx'), { ...savedOptions, includeCompensation: true, sections: [...savedSections, 'compensation'] },
  'Quick export leaves out the saved compensation section although its data is loaded');

store.set('portfolioExportTheme', 'removed-theme');
assert.equal((await exported('pdf')).theme, admin.window.StyleManager.getAllThemes()[0].id,
  'Quick export passes on a theme the dialog no longer offers');
assert.deepEqual(await exported('pdf', { theme: 'creative', filename: 'custom_ko.pdf', language: 'ko' }),
  { ...savedOptions, includeCompensation: true, sections: [...savedSections, 'compensation'],
    theme: 'creative', filename: 'custom_ko.pdf', language: 'ko' },
  'Saved preferences override what the dialog passes');
console.log('PASS: quick export follows the saved export preferences');

