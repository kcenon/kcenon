/**
 * Portfolio Components - Dynamic Rendering Functions
 * Renders portfolio sections from JSON data
 *
 * Dependencies: utils/i18n.js (getLang, getText, getArray, calculateDuration, t)
 */

// Use shared utilities from utils/i18n.js (access via window to avoid redeclaration)
const _getLang = () => window.getLang?.() || window.i18nUtils?.getLang?.() || 'ko';
const _getText = (obj) => window.getText?.(obj) ?? window.i18nUtils?.getText?.(obj) ?? (typeof obj === 'string' ? obj : obj?.ko || obj?.en || '');
const _getArray = (obj) => window.getArray?.(obj) ?? window.i18nUtils?.getArray?.(obj) ?? (Array.isArray(obj) ? obj : obj?.ko || obj?.en || []);
const _t = (key) => window.i18nUtils?.t?.(key) ?? window.translations?.[_getLang()]?.[key] ?? key;
// HTML-escape data-derived values before template interpolation (shared impl in utils/i18n.js).
// Intentional-markup exceptions rendered without _esc (fields authored with <strong> in JSON):
// projects[].description, testimonials featured.quote / testimonials[].text,
// career timeline[].note, expertise categories[].items.
const _esc = (v) => (window.escapeHtml ?? window.i18nUtils?.escapeHtml)?.(v)
    ?? String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
// Guard for URLs interpolated into href/src: allow only http(s), neutralize anything else.
const _safeUrl = (url) => {
    const s = String(url ?? '').trim();
    return /^https?:\/\//i.test(s) ? _esc(s) : '#';
};

// Icon SVG definitions - Consolidated for all sections
const Icons = {
    // Project icons
    hospital: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M9 8h1"/><path d="M9 12h1"/><path d="M9 16h1"/><path d="M14 8h1"/><path d="M14 12h1"/><path d="M14 16h1"/><path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16"/></svg>`,
    microscope: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 18h8"/><path d="M3 22h18"/><path d="M14 22a7 7 0 1 0 0-14h-1"/><path d="M9 14h2"/><path d="M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Z"/><path d="M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3"/></svg>`,
    clipboard: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>`,
    zap: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    tool: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
    github: `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/></svg>`,
    chevronDown: `<svg aria-hidden="true" class="expand-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"></polyline></svg>`,
    // Common icons
    checkCircle: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`,
    fileText: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>`,
    users: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>`,
    checkSquare: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"></path><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>`,
    search: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>`,
    alertTriangle: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`,
    refreshCw: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>`,
    flask: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6v5l4 9H5l4-9V3z"/><path d="M3 21h18"/></svg>`,
    // Manager/Leadership section icons
    handshake: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.42 4.58a5.4 5.4 0 0 0-7.65 0l-.77.78-.77-.78a5.4 5.4 0 0 0-7.65 0C1.46 6.7 1.33 10.28 4 13l8 8 8-8c2.67-2.72 2.54-6.3.42-8.42z"></path></svg>`,
    calendarCheck: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line><path d="M9 16l2 2 4-4"></path></svg>`,
    shield: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>`,
    trendingUp: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>`,
    messageCircle: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>`,
    compass: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon></svg>`,
    bookOpen: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>`,
    unlock: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>`,
    // Expertise section icons
    gitBranch: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="6" y1="3" x2="6" y2="15"></line><circle cx="18" cy="6" r="3"></circle><circle cx="6" cy="18" r="3"></circle><path d="M18 9a9 9 0 0 1-9 9"></path></svg>`,
    cloud: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"></path></svg>`,
    cpu: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2" ry="2"></rect><rect x="9" y="9" width="6" height="6"></rect><line x1="9" y1="1" x2="9" y2="4"></line><line x1="15" y1="1" x2="15" y2="4"></line><line x1="9" y1="20" x2="9" y2="23"></line><line x1="15" y1="20" x2="15" y2="23"></line><line x1="20" y1="9" x2="23" y2="9"></line><line x1="20" y1="14" x2="23" y2="14"></line><line x1="1" y1="9" x2="4" y2="9"></line><line x1="1" y1="14" x2="4" y2="14"></line></svg>`,
    sliders: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line><line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line><line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line><line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line><line x1="17" y1="16" x2="23" y2="16"></line></svg>`
};

// Icon key mapping for data compatibility (maps data icon names to Icons keys)
const IconKeyMap = {
    'calendar-check': 'calendarCheck',
    'trending-up': 'trendingUp',
    'message-circle': 'messageCircle',
    'book-open': 'bookOpen',
    'check-circle': 'checkCircle',
    'alert-triangle': 'alertTriangle',
    'refresh-cw': 'refreshCw',
    'file-text': 'fileText',
    'check-square': 'checkSquare',
    'git-branch': 'gitBranch',
    'ai': 'cpu',
    'hardware': 'sliders'
};

// 카드마다 순환시키는 색조 (styles.css의 tone-* 클래스)
const _tones = ['blue', 'violet', 'emerald', 'amber', 'cyan', 'rose'];
const _toneClass = (index) => `tone-${_tones[index % _tones.length]}`;

// 경력 배지 종류별 색조
// 프로토타입 없는 객체: 데이터 값이 내장 속성 이름과 겹쳐도 조회되지 않는다
const CareerBadgeTones = Object.assign(Object.create(null),
    { MedTech: 'tone-rose', SaaS: 'tone-cyan', IPO: 'tone-amber' });

// Resolve a data icon key to its SVG markup
const _getIcon = (key) => Icons[IconKeyMap[key] || key] || Icons.fileText;

const ProjectIconMap = {
    hospital: Icons.hospital,
    microscope: Icons.microscope,
    clipboard: Icons.clipboard,
    zap: Icons.zap,
    tool: Icons.tool
};

// Use shared calculateDuration from utils/i18n.js
const _calculateDuration = (period) => window.calculateDuration?.(period) ?? window.i18nUtils?.calculateDuration?.(period) ?? null;

// Render period with duration
// periodStr is data-derived (escaped); duration is built internally from parsed numbers (safe)
function renderPeriodWithDuration(period) {
    const periodStr = _esc(_getText(period));
    const duration = _calculateDuration(period);
    if (duration) {
        return `<span class="project-period">${periodStr} <span class="project-duration">(${duration})</span></span>`;
    }
    return `<span class="project-period">${periodStr}</span>`;
}

// Render role badges
function renderRoleBadges(roles) {
    const roleLabels = {
        'architect': 'Architect',
        'lead': 'Lead',
        'core-dev': 'Core Dev',
        'qa-doc': 'QA Doc'
    };
    return roles.map(role =>
        `<span class="role-badge ${_esc(role)}">${_esc(roleLabels[role] || role)}</span>`
    ).join('');
}

// Render tags
function renderTags(tags) {
    return tags.map(tag => `<span class="tag">${_esc(tag)}</span>`).join('');
}

// Render the problem and solution lines that lead into the metrics.
// `summary` is optional: { problem, solution }, each bilingual and each
// optional. `hasResult` adds the label that introduces the metrics below it.
function renderCaseSummary(summary, hasResult) {
    if (!summary) return '';
    const labels = _getLang() === 'ko'
        ? { problem: '문제', solution: '해결', result: '결과' }
        : { problem: 'Problem', solution: 'Solution', result: 'Result' };
    const rows = ['problem', 'solution'].map(key => {
        const text = summary[key] ? _getText(summary[key]) : '';
        return text ? `
            <p class="case-row case-${key}">
                <span class="case-label">${labels[key]}</span>
                <span class="case-text">${_esc(text)}</span>
            </p>` : '';
    }).join('');
    if (!rows) return '';
    const result = hasResult
        ? `<p class="case-row case-result"><span class="case-label">${labels.result}</span></p>`
        : '';
    return `<div class="project-case">${rows}${result}</div>`;
}

// Render metrics. `note` is an optional line below them for the conditions
// the metrics share, such as the test they were measured in.
function renderMetrics(metrics, note) {
    if (!metrics || metrics.length === 0) return '';
    const noteText = note ? _getText(note) : '';
    return `
        <div class="project-metrics">
            ${metrics.map(m => `
                <div class="metric">
                    <span class="metric-value">${_esc(_getText(m.value))}</span>
                    <span class="metric-label">${_esc(_getText(m.label))}</span>
                    ${m.change ? `<span class="metric-change ${m.positive ? 'positive' : ''}">${_esc(_getText(m.change))}</span>` : ''}
                </div>
            `).join('')}
            ${noteText ? `<p class="metrics-note">${_esc(noteText)}</p>` : ''}
        </div>
    `;
}

// Render certifications
function renderCertifications(certs) {
    if (!certs || certs.length === 0) return '';
    const lang = _getLang();
    const label = lang === 'ko' ? '인증' : 'Certifications';
    return `
        <div class="expanded-section">
            <h4>${label}</h4>
            <div class="cert-badges">
                ${certs.map(cert => `<span class="cert-badge">${_esc(cert)}</span>`).join('')}
            </div>
        </div>
    `;
}

// Render expanded section list
// title is an internal label constant (not escaped); items are data-derived (escaped)
function renderExpandedList(title, items) {
    if (!items || items.length === 0) return '';
    return `
        <div class="expanded-section">
            <h4>${title}</h4>
            <ul>
                ${items.map(item => `<li>${_esc(item)}</li>`).join('')}
            </ul>
        </div>
    `;
}

// Render a featured project card
function renderFeaturedProject(project, index) {
    const iconSvg = ProjectIconMap[project.icon] || Icons.hospital;
    const lang = _getLang();
    const labels = lang === 'ko'
        ? { roles: '담당 역할', challenges: '기술적 도전', solutions: '해결 방법', achievements: '성과' }
        : { roles: 'Roles', challenges: 'Challenges', solutions: 'Solutions', achievements: 'Achievements' };

    return `
        <article class="project-card featured expandable ${_toneClass(index)}" id="project-${_esc(project.id)}">
            <div class="project-header">
                <div class="project-icon">${iconSvg}</div>
                <div class="project-meta">
                    <span class="project-badge">Featured</span>
                    <span class="project-company">${_esc(_getText(project.company))}</span>
                </div>
            </div>
            <h3 class="project-title">${_esc(_getText(project.title))}</h3>
            ${renderPeriodWithDuration(project.period)}
            <div class="role-badges">${renderRoleBadges(project.roles)}</div>
            <p class="project-description">${_getText(project.description)}</p>
            ${renderCaseSummary(project.caseSummary, project.metrics?.length > 0)}
            ${renderMetrics(project.metrics, project.metricsNote)}
            <div class="project-tags">${renderTags(project.tags)}</div>
            <button class="expand-btn" aria-expanded="false">
                <span>${_t('expand')}</span>
                ${Icons.chevronDown}
            </button>
            <div class="project-expanded">
                ${renderExpandedList(labels.roles, _getArray(project.expanded?.roles))}
                ${renderExpandedList(labels.challenges, _getArray(project.expanded?.challenges))}
                ${renderExpandedList(labels.solutions, _getArray(project.expanded?.solutions))}
                ${renderExpandedList(labels.achievements, _getArray(project.expanded?.achievements))}
                ${renderCertifications(project.expanded?.certifications)}
            </div>
        </article>
    `;
}

// Render a regular project card
function renderProjectCard(project) {
    const lang = _getLang();
    const labels = lang === 'ko'
        ? { roles: '담당 역할', challenges: '기술적 도전', solutions: '해결 방법', achievements: '성과' }
        : { roles: 'Roles', challenges: 'Challenges', solutions: 'Solutions', achievements: 'Achievements' };

    return `
        <article class="project-card expandable" id="project-${_esc(project.id)}">
            <div class="project-header">
                <span class="project-company-small">${_esc(_getText(project.company))}</span>
            </div>
            <h3 class="project-title">${_esc(_getText(project.title))}</h3>
            ${renderPeriodWithDuration(project.period)}
            <div class="role-badges">${renderRoleBadges(project.roles)}</div>
            <p class="project-description">${_getText(project.description)}</p>
            ${renderCaseSummary(project.caseSummary, project.metrics?.length > 0)}
            ${renderMetrics(project.metrics, project.metricsNote)}
            <div class="project-tags">${renderTags(project.tags)}</div>
            <button class="expand-btn" aria-expanded="false">
                <span>${_t('expand')}</span>
                <svg aria-hidden="true" class="expand-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
            </button>
            <div class="project-expanded">
                ${renderExpandedList(labels.roles, _getArray(project.expanded?.roles))}
                ${renderExpandedList(labels.challenges, _getArray(project.expanded?.challenges))}
                ${renderExpandedList(labels.solutions, _getArray(project.expanded?.solutions))}
                ${renderExpandedList(labels.achievements, _getArray(project.expanded?.achievements))}
                ${renderCertifications(project.expanded?.certifications)}
            </div>
        </article>
    `;
}

// Render an open source project card
function renderOpenSourceCard(project) {
    const lang = _getLang();
    const labels = lang === 'ko'
        ? { features: '주요 기능', performance: '성능 특징', documentation: '관련 문서', viewOnGithub: 'GitHub에서 보기' }
        : { features: 'Key Features', performance: 'Performance', documentation: 'Documentation', viewOnGithub: 'View on GitHub' };

    return `
        <article class="project-card opensource expandable" id="project-${_esc(project.id)}">
            <div class="project-header">
                <span class="project-company-small">${_esc(_getText(project.group) || 'Open Source')}</span>
                <a href="${_safeUrl(project.github)}" target="_blank" rel="noopener noreferrer" class="github-link" title="${labels.viewOnGithub}">
                    ${Icons.github}
                </a>
            </div>
            <h3 class="project-title">${_esc(_getText(project.title))}</h3>
            ${project.period ? `<span class="project-period">${_esc(_getText(project.period))}</span>` : ''}
            ${project.status ? `<p class="project-status">${_esc(_getText(project.status))}</p>` : ''}
            <p class="project-description">${_getText(project.description)}</p>
            <div class="project-tags">${renderTags(project.tags)}</div>
            <button class="expand-btn" aria-expanded="false">
                <span>${_t('expand')}</span>
                <svg aria-hidden="true" class="expand-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
            </button>
            <div class="project-expanded">
                ${renderExpandedList(labels.features, _getArray(project.expanded?.features))}
                ${renderExpandedList(labels.performance, _getArray(project.expanded?.performance))}
                ${project.sources?.length ? `<div class="expanded-section">
                    <h4>${labels.documentation}</h4>
                    <ul class="project-sources" aria-label="${labels.documentation}">
                        ${project.sources.map(source => `<li><a href="${_safeUrl(source.url)}" target="_blank" rel="noopener noreferrer">${_esc(_getText(source.label))}</a></li>`).join('')}
                    </ul>
                </div>` : ''}
            </div>
        </article>
    `;
}

// Group the catalog by its localized domain labels; data order determines display order.
function groupOpenSource(projects) {
    const groups = new Map();
    projects.forEach(project => {
        const title = _getText(project.group) || 'Open Source';
        if (!groups.has(title)) groups.set(title, []);
        groups.get(title).push(project);
    });
    return Array.from(groups);
}

function renderOpenSourceGroups(projects) {
    return groupOpenSource(projects).map(([title, entries], index) => `
        <div class="opensource-group ${_toneClass(index)}">
            <h4 class="projects-subtitle">${_esc(title)}</h4>
            <div class="projects-grid">${entries.map(renderOpenSourceCard).join('')}</div>
        </div>`).join('');
}

const AllRepositoriesLink = {
    url: 'https://github.com/kcenon?tab=repositories',
    label: { ko: '전체 공개 저장소 보기', en: 'View all public repositories' }
};

// 저장소 지도: 루트 → 그룹 → 저장소. 색조 순서는 renderOpenSourceGroups의 카드와 같다.
function renderRepositoryMap(projects) {
    return `
        <div class="repo-map viz-card">
            <a href="${AllRepositoriesLink.url}" target="_blank" rel="noopener noreferrer" class="repo-map-root">
                ${Icons.github}
                <span>${_getText(AllRepositoriesLink.label)}</span>
            </a>
            <ul class="repo-map-groups">
                ${groupOpenSource(projects).map(([title, entries], index) => `
                    <li class="repo-map-group ${_toneClass(index)}">
                        <span class="repo-map-node">${_esc(title)}</span>
                        <ul class="repo-map-repos">
                            ${entries.map(project => `<li><a href="#project-${_esc(project.id)}" class="repo-map-repo">${_esc(_getText(project.title))}</a></li>`).join('')}
                        </ul>
                    </li>
                `).join('')}
            </ul>
        </div>
    `;
}

// Render all projects with filter tabs
function renderProjects(data, container) {
    const lang = _getLang();
    let html = `
        <h2 class="section-title">${_t('projects.title')}</h2>
        <p class="section-description">${_t('projects.desc')}</p>

        <!-- Filter Tabs -->
        <div class="project-filters">
            <button class="filter-tab active" data-filter="all">All</button>
            <button class="filter-tab" data-filter="featured">Featured</button>
            <button class="filter-tab" data-filter="enterprise">Enterprise</button>
            <button class="filter-tab" data-filter="opensource">Open Source</button>
            <button class="filter-tab" data-filter="medical">Medical/Regulated</button>
            <button class="filter-tab" data-filter="orthodontic">Orthodontic</button>
            <button class="filter-tab" data-filter="equipment">Equipment</button>
        </div>

        <!-- Featured Projects -->
        <div class="project-category" data-category="featured">
            <div class="projects-featured">
                ${data.featured.map((project, index) => renderFeaturedProject(project, index)).join('')}
            </div>
        </div>

        <!-- Enterprise Systems -->
        <div class="project-category" data-category="enterprise">
            <h3 class="projects-subtitle">Distributed & Enterprise Systems</h3>
            <div class="projects-grid">
                ${data.enterprise.map(renderProjectCard).join('')}
            </div>
        </div>

        <!-- Open Source Projects -->
        <div class="project-category" data-category="opensource">
            <h3 class="projects-subtitle">${lang === 'ko' ? '공개 프로젝트' : 'Public Projects'}</h3>
            <p class="opensource-description">
                ${lang === 'ko'
                    ? 'AI 개발 자동화, 의료영상과 연동, C++ 시스템 라이브러리. 공통 인터페이스를 기반으로 실행·통신·데이터·관측성을 구성하고 vcpkg 레지스트리로 연결합니다. 프로젝트별 지원 범위는 문서를 확인하세요.'
                    : 'AI-assisted development, medical imaging and integration, and C++ systems libraries. Shared interfaces connect execution, communication, data, and observability through a vcpkg registry. Consult each project’s documentation for its support scope.'}
            </p>
            ${renderRepositoryMap(data.openSource)}
            ${renderOpenSourceGroups(data.openSource)}
            <div class="opensource-cta">
                <a href="${AllRepositoriesLink.url}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">
                    ${Icons.github}
                    ${_getText(AllRepositoriesLink.label)}
                </a>
            </div>
        </div>

        <!-- Medical Imaging Platform -->
        <div class="project-category" data-category="medical">
            <h3 class="projects-subtitle">Medical & Regulated Systems</h3>
            <div class="projects-grid">
                ${data.medicalImaging.map(renderProjectCard).join('')}
            </div>
        </div>

        <!-- Orthodontic Simulation -->
        <div class="project-category" data-category="orthodontic">
            <h3 class="projects-subtitle">Orthodontic Simulation (교정 시뮬레이션)</h3>
            <div class="projects-grid">
                ${data.orthodontic.map(renderProjectCard).join('')}
            </div>
        </div>

        <!-- Equipment Control & 3D -->
        <div class="project-category" data-category="equipment">
            <h3 class="projects-subtitle">Equipment Control & 3D Printing</h3>
            <div class="projects-grid">
                ${data.equipmentControl.map(renderProjectCard).join('')}
            </div>
        </div>
    `;
    container.innerHTML = html;
    initializeCardLinks(container, '.repo-map-repo');

    // Initialize filter tabs
    initializeProjectFilters(container);
}

// Initialize project filter tabs
function initializeProjectFilters(container) {
    const filterTabs = container.querySelectorAll('.filter-tab');
    const categories = container.querySelectorAll('.project-category');

    filterTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const filter = tab.dataset.filter;

            // Update active tab
            filterTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            // Show/hide categories
            if (filter === 'all') {
                categories.forEach(cat => cat.classList.remove('hidden'));
            } else {
                categories.forEach(cat => {
                    if (cat.dataset.category === filter) {
                        cat.classList.remove('hidden');
                    } else {
                        cat.classList.add('hidden');
                    }
                });
            }
        });
    });
}

// Render testimonials
function renderTestimonials(data, container) {
    const renderLabels = (labels) => {
        if (!labels) return '';
        const arr = _getArray(labels);
        return arr.map(l =>
            `<span class="testimonial-label ${_esc(l.type)}">${_esc(_getText(l.text))}</span>`
        ).join('');
    };

    let html = `
        <h2 class="section-title">${_t('testimonials.title')}</h2>
        <p class="section-description">${_t('testimonials.desc')}</p>

        <!-- Leadership Highlight -->
        <div class="testimonial-highlight">
            <blockquote class="testimonial-featured">
                <p class="testimonial-quote">"${_getText(data.featured.quote)}"</p>
                <div class="testimonial-labels">${renderLabels(data.featured.labels)}</div>
                <footer class="testimonial-author">
                    <span class="author-name">${_esc(_getText(data.featured.author))}</span>
                    <span class="author-role">${_esc(_getText(data.featured.role))}</span>
                    <span class="author-relation">${_esc(_getText(data.featured.relation))}</span>
                </footer>
            </blockquote>
        </div>

        <div class="testimonials-grid">
            ${data.testimonials.map(item => `
                <div class="testimonial-card">
                    <div class="testimonial-meta">
                        <span class="testimonial-date">${_esc(item.date)}</span>
                        <span class="testimonial-context">${_esc(_getText(item.context))}</span>
                    </div>
                    <p class="testimonial-text">"${_getText(item.text)}"</p>
                    <div class="testimonial-labels">${renderLabels(item.labels)}</div>
                    <footer class="testimonial-author">
                        <span class="author-name">${_esc(_getText(item.author))}</span>
                        <span class="author-role">${_esc(_getText(item.role))}</span>
                        <span class="author-relation">${_esc(_getText(item.relation))}</span>
                    </footer>
                </div>
            `).join('')}
        </div>
    `;
    container.innerHTML = html;
}

// =============================================
// Charts
// =============================================

// 카드로 이동하는 내부 링크의 공통 동작: 가려진 카드를 드러내고 가운데로 스크롤한 뒤 잠깐 강조한다.
function initializeCardLinks(container, selector) {
    container.querySelectorAll(selector).forEach(link => {
        link.addEventListener('click', (e) => {
            const card = document.getElementById(link.getAttribute('href').slice(1));
            if (!card) return;
            e.preventDefault();
            // 필터로 숨겨진 분류의 카드면 전체 보기로 되돌린다
            if (card.closest('.project-category.hidden')) {
                document.querySelector('.filter-tab[data-filter="all"]')?.click();
            }
            const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            card.scrollIntoView({ behavior: reduceMotion ? 'instant' : 'smooth', block: 'center' });
            card.classList.add('highlight-flash');
            setTimeout(() => card.classList.remove('highlight-flash'), 2000);
        });
    });
}

// 기간을 월 단위 구간 [from, to)로 바꾼다. 끝 달은 구간에 포함한다.
function toMonthSpan(period) {
    const parsed = window.i18nUtils?.parsePeriod?.(period);
    if (!parsed) return null;
    const month = (date) => date.getFullYear() * 12 + date.getMonth();
    return { from: month(parsed.start), to: month(parsed.end) + 1, ongoing: parsed.ongoing };
}

const _periodLabel = (period) => window.i18nUtils?.formatPeriodWithDuration?.(period) ?? _getText(period);

// 막대 하나의 위치와 툴팁·접근 가능한 이름. 이웃한 막대와는 2px 띄운다.
function chartMarkAttributes(title, period, from, to, scale) {
    const percent = (months) => (months / (scale.to - scale.from) * 100).toFixed(3);
    const label = _periodLabel(period);
    return `style="left: ${percent(from - scale.from)}%; width: calc(${percent(to - from)}% - 2px)"`
        + ` data-viz-title="${_esc(title)}" data-viz-detail="${_esc(label)}" aria-label="${_esc(`${title}, ${label}`)}"`;
}

// 겹치는 프로젝트를 줄로 나눈다. 대표 프로젝트는 제목을 붙일 자리가 나도록 첫 줄을 따로 쓴다.
function packLanes(projects) {
    const pack = (items) => {
        const lanes = [];
        [...items].sort((a, b) => a.from - b.from).forEach(item => {
            // 같은 달에 끝나고 시작하면 겹침이 아니라 맞닿음으로 본다
            const lane = lanes.find(l => l[l.length - 1].to - 1 <= item.from);
            if (!lane) {
                lanes.push([item]);
                return;
            }
            const last = lane[lane.length - 1];
            last.to = Math.min(last.to, item.from);
            lane.push(item);
        });
        return lanes;
    };
    return [...pack(projects.filter(p => p.featured)), ...pack(projects.filter(p => !p.featured))];
}

// Career chart: one row per company, its projects below the employment track
function renderCareerChart(timeline) {
    const projectData = window.PortfolioData?.projects || {};
    const featuredIds = new Set((projectData.featured || []).map(p => p.id));
    const allProjects = Object.values(projectData).filter(Array.isArray).flat();

    const rows = timeline.map((item, index) => ({ item, index, span: toMonthSpan(item.period) })).filter(row => row.span);
    if (rows.length === 0) return '';
    rows.forEach(row => {
        const projects = (row.item.relatedProjects || [])
            .map(id => allProjects.find(p => p.id === id))
            .map(project => project && { project, featured: featuredIds.has(project.id), ...toMonthSpan(project.period) })
            .filter(entry => entry && entry.from !== undefined);
        row.projects = projects;
    });

    const firstYear = Math.floor(Math.min(...rows.flatMap(row => [row.span, ...row.projects]).map(s => s.from)) / 12);
    const lastYear = new Date().getFullYear() + 1;
    const scale = { from: firstYear * 12, to: lastYear * 12 };

    const ticks = [];
    for (let year = firstYear; year <= lastYear; year += 2) {
        const left = ((year - firstYear) / (lastYear - firstYear) * 100).toFixed(3);
        // 좁은 화면에서는 4년 간격만 남긴다
        ticks.push(`<span class="chart-tick ${(year - firstYear) % 4 ? 'minor' : ''}" style="left: ${left}%"><span>${year}</span></span>`);
    }

    const renderRow = ({ item, index, span, projects }) => {
        const company = _getText(item.company);
        const lanes = packLanes(projects).map(lane => `
            <div class="chart-lane">
                ${lane.map(({ project, featured, from, to }) => {
                    const title = _getText(project.title);
                    return `<a href="#project-${_esc(project.id)}" class="chart-bar ${featured ? 'strong' : ''}" ${chartMarkAttributes(title, project.period, from, to, scale)}></a>`
                        + (featured ? `<span class="chart-bar-label" aria-hidden="true">${_esc(title)}</span>` : '');
                }).join('')}
            </div>
        `).join('');
        return `
            <li class="chart-row">
                <span class="chart-row-label">${_esc(company)}</span>
                <div class="chart-plot">
                    <div class="chart-lane">
                        <a href="#career-${index}" class="chart-bar track" ${chartMarkAttributes(company, item.period, span.from, span.to, scale)}></a>
                    </div>
                    ${lanes}
                </div>
            </li>
        `;
    };

    return `
        <figure class="career-chart viz-card" aria-label="${_t('nav.career')}">
            <ul class="chart-legend">
                <li><span class="chart-swatch track"></span>${_t('nav.career')}</li>
                <li><span class="chart-swatch"></span>${_t('nav.projects')}</li>
                <li><span class="chart-swatch strong"></span>Featured</li>
            </ul>
            <div class="chart-body">
                <div class="chart-grid" aria-hidden="true">${ticks.join('')}</div>
                <ul class="chart-rows">${rows.map(renderRow).join('')}</ul>
            </div>
        </figure>
    `;
}

// 대표 프로젝트 제목을 막대 오른쪽, 안 되면 왼쪽에 놓고 둘 다 좁으면 숨긴다.
function fitCareerChartLabels(chart) {
    const gap = 6;
    chart.querySelectorAll('.chart-bar-label').forEach(label => {
        label.hidden = false;
        const lane = label.parentElement;
        const laneBox = lane.getBoundingClientRect();
        const bar = label.previousElementSibling.getBoundingClientRect();
        const others = [...lane.querySelectorAll('.chart-bar')].map(el => el.getBoundingClientRect());
        const rightLimit = Math.min(laneBox.right, ...others.filter(b => b.left > bar.left).map(b => b.left - gap));
        const leftLimit = Math.max(laneBox.left, ...others.filter(b => b.left < bar.left).map(b => b.right + gap));
        const width = label.offsetWidth;
        if (bar.right + gap + width <= rightLimit) {
            label.style.left = `${bar.right + gap - laneBox.left}px`;
        } else if (bar.left - gap - width >= leftLimit) {
            label.style.left = `${bar.left - gap - width - laneBox.left}px`;
        } else {
            label.hidden = true;
        }
    });
}

// Hero career band: every company on a single line
function renderCareerBand(data, container) {
    const spans = data.timeline
        .map(item => ({ item, ...toMonthSpan(item.period) }))
        .filter(entry => entry.from !== undefined)
        .sort((a, b) => a.from - b.from);
    if (spans.length === 0) return;
    // 이직한 달이 겹치면 다음 회사가 시작하는 곳에서 끊는다
    spans.forEach((entry, i) => {
        if (spans[i + 1]) entry.to = Math.min(entry.to, spans[i + 1].from);
    });

    const scale = { from: spans[0].from, to: Math.max(...spans.map(s => s.to)) };
    const position = (month) => (month - scale.from) / (scale.to - scale.from) * 100;
    const firstYear = Math.floor(scale.from / 12);
    const lastYear = Math.floor((scale.to - 1) / 12);
    const middle = [];
    for (let year = Math.ceil(firstYear / 5) * 5; year < lastYear; year += 5) {
        // 양 끝 눈금과 글자가 부딪치지 않는 것만 쓴다
        if (position(year * 12) > 12 && position(year * 12) < 88) middle.push(year);
    }

    container.innerHTML = `
        <ul class="band-track" aria-label="${_t('nav.career')}">
            ${spans.map(({ item, from, to, ongoing }) => {
                const company = _getText(item.company);
                return `<li><a href="#career" class="band-segment ${ongoing ? 'strong' : ''}" ${chartMarkAttributes(company, item.period, from, to, scale)}><span class="band-label">${_esc(company)}</span></a></li>`;
            }).join('')}
        </ul>
        <div class="band-axis" aria-hidden="true">
            <span class="band-tick first">${firstYear}</span>
            ${middle.map(year => `<span class="band-tick" style="left: ${position(year * 12).toFixed(3)}%">${year}</span>`).join('')}
            <span class="band-tick last">${lastYear}</span>
        </div>
    `;
    observeChartLabels(container.querySelector('.band-track'), fitCareerBandLabels);
}

// 구간보다 긴 회사명은 숨기고 툴팁에 맡긴다.
function fitCareerBandLabels(track) {
    track.querySelectorAll('.band-label').forEach(label => {
        label.hidden = false;
        label.hidden = label.offsetWidth > label.parentElement.offsetWidth;
    });
}

// 너비가 바뀌거나 웹폰트가 늦게 적용되면 라벨 자리를 다시 잰다.
function observeChartLabels(element, fit) {
    if (!element) return;
    fit(element);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => fit(element)).observe(element);
    document.fonts?.ready.then(() => fit(element));
}

// 모든 차트가 함께 쓰는 툴팁. data-viz-title이 있는 요소에서 hover와 focus에 똑같이 뜬다.
function initializeChartTooltip() {
    const tooltip = document.createElement('div');
    tooltip.className = 'viz-tooltip';
    tooltip.hidden = true;
    // 같은 내용이 링크의 aria-label에 있으므로 중복해서 읽지 않게 한다
    tooltip.setAttribute('aria-hidden', 'true');
    const title = document.createElement('strong');
    const detail = document.createElement('span');
    tooltip.append(title, detail);
    document.body.appendChild(tooltip);

    let target = null;
    const place = () => {
        if (!target) return;
        if (!target.isConnected) {
            hide();
            return;
        }
        const box = target.getBoundingClientRect();
        const navHeight = document.querySelector('.nav')?.offsetHeight ?? 0;
        const left = box.left + box.width / 2 - tooltip.offsetWidth / 2;
        const maxLeft = document.documentElement.clientWidth - tooltip.offsetWidth - 8;
        const above = box.top - tooltip.offsetHeight - 4;
        tooltip.style.left = `${Math.max(8, Math.min(left, maxLeft))}px`;
        tooltip.style.top = `${above > navHeight ? above : box.bottom + 4}px`;
    };
    const show = (event) => {
        const mark = event.target.closest?.('[data-viz-title]');
        if (!mark) return;
        target = mark;
        title.textContent = mark.dataset.vizTitle;
        detail.textContent = mark.dataset.vizDetail;
        tooltip.hidden = false;
        place();
    };
    const hide = () => {
        target = null;
        tooltip.hidden = true;
    };
    const leave = (event) => {
        if (target && !target.contains(event.relatedTarget)) hide();
    };

    document.addEventListener('pointerover', show);
    document.addEventListener('focusin', show);
    document.addEventListener('pointerout', leave);
    document.addEventListener('focusout', leave);
    document.addEventListener('click', hide);
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') hide(); });
    window.addEventListener('scroll', place, { passive: true });
    window.addEventListener('resize', place);
}
initializeChartTooltip();

// Render career timeline
function renderCareer(data, container) {
    const lang = _getLang();
    const labels = lang === 'ko'
        ? {
            responsibilities: '담당 업무',
            companyScale: '회사 규모',
            teamScale: '팀 규모',
            leaveReason: '퇴사 사유',
            relatedProjects: '관련 프로젝트'
          }
        : {
            responsibilities: 'Responsibilities',
            companyScale: 'Company Size',
            teamScale: 'Team Size',
            leaveReason: 'Reason for Leaving',
            relatedProjects: 'Related Projects'
          };

    // Helper to find project title by ID
    const getProjectTitle = (projectId) => {
        const projectData = window.PortfolioData?.projects;
        if (!projectData) return projectId;

        // Search across every project category (any array-valued key)
        const allProjects = Object.values(projectData).filter(Array.isArray).flat();

        const project = allProjects.find(p => p.id === projectId);
        return project ? _getText(project.title) : projectId;
    };

    const renderRelatedProjects = (projectIds) => {
        if (!projectIds || projectIds.length === 0) return '';
        return `
            <div class="timeline-related-projects">
                <strong>${labels.relatedProjects}:</strong>
                <div class="project-links">
                    ${projectIds.map(id => `<a href="#project-${_esc(id)}" class="project-link">${_esc(getProjectTitle(id))}</a>`).join('')}
                </div>
            </div>
        `;
    };

    const renderTimelinePeriod = (period) => {
        let periodStr = _getText(period);
        // Remove any existing duration from the period string
        periodStr = periodStr.replace(/\s*\([^)]*(?:개월|년|months?|yrs?|mo)[^)]*\)/gi, '').trim();
        // periodStr is data-derived (escaped); duration is built internally from parsed numbers (safe)
        periodStr = _esc(periodStr);
        const duration = _calculateDuration(period);
        if (duration) {
            return `${periodStr} <span class="timeline-duration">(${duration})</span>`;
        }
        return periodStr;
    };

    const renderAchievements = (achievements) => {
        if (!achievements) return '';
        const arr = _getArray(achievements);
        if (arr.length === 0) return '';
        return `
            <ul class="timeline-achievements">
                ${arr.map(a => `<li>${_esc(_getText(a))}</li>`).join('')}
            </ul>
        `;
    };

    const renderScale = (scale) => {
        if (!scale) return '';
        return `
            <div class="timeline-scale">
                ${scale.company ? `<span class="scale-item"><strong>${labels.companyScale}:</strong> ${_esc(_getText(scale.company))}</span>` : ''}
                ${scale.team ? `<span class="scale-item"><strong>${labels.teamScale}:</strong> ${_esc(_getText(scale.team))}</span>` : ''}
            </div>
        `;
    };

    let html = `
        <h2 class="section-title">Career</h2>
        ${renderCareerChart(data.timeline)}
        <div class="timeline">
            ${data.timeline.map((item, index) => `
                <div class="timeline-item ${item.highlight ? 'highlight' : ''}">
                    <div class="timeline-marker"></div>
                    <div class="timeline-content" id="career-${index}">
                        <div class="timeline-header">
                            <h3 class="timeline-title">${_esc(_getText(item.company))}</h3>
                            <span class="timeline-period">${renderTimelinePeriod(item.period)}</span>
                            ${item.badge ? `<span class="timeline-badge ${CareerBadgeTones[item.badge] || ''}">${_esc(_getText(item.badge))}</span>` : ''}
                        </div>
                        <p class="timeline-role">${_esc(_getText(item.role))}</p>
                        ${item.companyDescription ? `<p class="timeline-company-desc">${_esc(_getText(item.companyDescription))}</p>` : ''}
                        ${item.description ? `<p class="timeline-description">${_esc(_getText(item.description))}</p>` : ''}
                        ${item.responsibilities ? `<p class="timeline-responsibilities"><strong>${labels.responsibilities}:</strong> ${_esc(_getText(item.responsibilities))}</p>` : ''}
                        ${renderScale(item.scale)}
                        ${renderAchievements(item.achievements)}
                        ${item.note ? `<div class="timeline-note"><p>${_getText(item.note)}</p></div>` : ''}
                        ${item.leaveReason ? `<p class="timeline-leave-reason"><strong>${labels.leaveReason}:</strong> ${_esc(_getText(item.leaveReason))}</p>` : ''}
                        ${renderRelatedProjects(item.relatedProjects)}
                        ${item.tags ? `<div class="timeline-tags">${renderTags(item.tags)}</div>` : ''}
                    </div>
                </div>
            `).join('')}
        </div>
    `;
    container.innerHTML = html;

    initializeCardLinks(container, '.project-link, .chart-bar');
    observeChartLabels(container.querySelector('.career-chart'), fitCareerChartLabels);
}

// Render expertise section
function renderExpertise(data, container) {
    let html = `
        <h2 class="section-title">${_t('nav.expertise')}</h2>
        <p class="section-description">${_t('expertise.desc')}</p>
        ${data.standardsNote ? `<p class="section-description">${_esc(_getText(data.standardsNote))}</p>` : ''}
        <div class="expertise-grid">
            ${data.categories.map((cat, index) => {
                if (cat.tags) {
                    return `
                        <div class="expertise-category ${_toneClass(index)}">
                            <h3 class="expertise-title">
                                <span class="expertise-icon">${_getIcon(cat.icon)}</span>
                                ${_esc(_getText(cat.title))}
                            </h3>
                            <div class="tech-tags">
                                ${cat.tags.map(tag => `<span class="tag">${_esc(tag)}</span>`).join('')}
                            </div>
                        </div>
                    `;
                }
                const items = _getArray(cat.items);
                return `
                    <div class="expertise-category ${_toneClass(index)}">
                        <h3 class="expertise-title">
                            <span class="expertise-icon">${_getIcon(cat.icon)}</span>
                            ${_esc(_getText(cat.title))}
                        </h3>
                        <ul class="expertise-list">
                            ${items.map(item => `<li>${_getText(item)}</li>`).join('')}
                        </ul>
                    </div>
                `;
            }).join('')}
        </div>
    `;
    container.innerHTML = html;
}

// Render lifecycle details
function renderLifecycleDetails(data, container) {
    container.innerHTML = data.lifecycleDetails.map((item, index) => `
        <div class="lifecycle-card ${_toneClass(index)}">
            <h4><span class="lifecycle-icon">${_getIcon(item.icon)}</span>${_esc(_getText(item.title))}</h4>
            <p>${_esc(_getText(item.description))}</p>
        </div>
    `).join('');
}

// Render GMP audit readiness as numbered process steps
function renderGmpReadiness(data, container) {
    const gmp = data.gmpReadiness;
    if (!gmp) return;

    container.innerHTML = `
        <h3 class="gmp-readiness-title">${_esc(_getText(gmp.title))}</h3>
        <p class="gmp-readiness-desc">${_esc(_getText(gmp.description))}</p>
        <ol class="gmp-steps">
            ${gmp.steps.map((step, index) => `
                <li class="gmp-step" style="--step: ${index}">
                    <span class="gmp-step-number" aria-hidden="true">${index + 1}</span>
                    <h4>${_esc(_getText(step.title))}</h4>
                    <p>${_esc(_getText(step.description))}</p>
                </li>
            `).join('')}
        </ol>
    `;
}

// Render manager/leadership section
function renderManager(data, container) {
    const lang = _getLang();

    // Leadership highlight stats (quick proof points)
    const renderLeadershipHighlights = (highlights) => {
        if (!highlights || highlights.length === 0) return '';
        return `
            <div class="manager-highlights-grid">
                ${highlights.map((h, index) => `
                    <div class="manager-highlight-card ${_toneClass(index)}">
                        <div class="highlight-icon">${_getIcon(h.icon)}</div>
                        <div class="manager-highlight-value">${_esc(_getText(h.value))}</div>
                        <div class="manager-highlight-label">${_esc(_getText(h.label))}</div>
                        <div class="manager-highlight-description">${_esc(_getText(h.description))}</div>
                    </div>
                `).join('')}
            </div>
        `;
    };

    // Render PM Capabilities
    const renderCapabilities = (capabilities) => {
        const renderBadges = (items) =>
            (items || []).filter(Boolean).map(text => `<span class="metric-badge">${_esc(text)}</span>`).join('');

        return capabilities.map((cap, index) => {
            const badges = [];

            // Common metrics
            if (cap.metrics?.onTimeDelivery) {
                badges.push(`${cap.metrics.onTimeDelivery} ${lang === 'ko' ? '일정 준수' : 'On-time'}`);
            }
            if (cap.metrics?.certificationSuccess) {
                badges.push(`${lang === 'ko' ? '인증' : 'Certs'} ${cap.metrics.certificationSuccess}`);
            }
            if (cap.metrics?.majorProjects) {
                badges.push(`${cap.metrics.majorProjects}+ ${lang === 'ko' ? '프로젝트' : 'Projects'}`);
            }
            if (cap.metrics?.yearsLeading) {
                badges.push(`${cap.metrics.yearsLeading}+ ${lang === 'ko' ? '년 리딩' : 'Years Leading'}`);
            }
            if (cap.metrics?.projectsLed) {
                badges.push(`${cap.metrics.projectsLed}+ ${lang === 'ko' ? '리딩' : 'Projects Led'}`);
            }
            if (Array.isArray(cap.metrics?.teamSizes) && cap.metrics.teamSizes.length > 0) {
                const minSize = Math.min(...cap.metrics.teamSizes);
                const maxSize = Math.max(...cap.metrics.teamSizes);
                badges.push(lang === 'ko' ? `팀 ${minSize}~${maxSize}명` : `Team ${minSize}-${maxSize}`);
            }

            // Stakeholders / frameworks as proof points
            const stakeholderTypes = _getArray(cap.stakeholderTypes).slice(0, 6);
            stakeholderTypes.forEach(s => badges.push(s));
            const frameworks = (cap.frameworks || []).slice(0, 6);
            frameworks.forEach(f => badges.push(f));

            const highlights = _getArray(cap.highlights);

            return `
                <div class="manager-capability-card ${_toneClass(index)}">
                    <h3 class="capability-title"><span class="capability-icon">${_getIcon(cap.icon)}</span>${_esc(_getText(cap.title))}</h3>
                    <p class="capability-description">${_esc(_getText(cap.description))}</p>
                    ${highlights && highlights.length > 0 ? `
                        <ul class="capability-highlights">
                            ${highlights.map(h => `<li>${_esc(h)}</li>`).join('')}
                        </ul>
                    ` : ''}
                    ${badges.length > 0 ? `<div class="capability-metrics">${renderBadges(badges)}</div>` : ''}
                </div>
            `;
        }).join('');
    };

    // Render Leadership Style
    const renderLeadershipStyle = (style) => {
        if (!style) return '';
        const principles = _getArray(style.principles);
        return `
            <div class="leadership-style-section">
                <h3 class="subsection-title">${_esc(_getText(style.title))}</h3>
                <div class="leadership-principles">
                    ${principles.map(p => `
                        <div class="principle-item">
                            <span class="principle-icon">✓</span>
                            <span>${_esc(p)}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    };

    // Render Business Impact
    const renderBusinessImpact = (impact) => {
        if (!impact) return '';
        const highlights = _getArray(impact.highlights);
        const numbers = impact.keyNumbers;
        return `
            <div class="business-impact-section">
                <h3 class="subsection-title">${lang === 'ko' ? '비즈니스 임팩트' : 'Business Impact'}</h3>
                <div class="impact-numbers">
                    <div class="impact-number">
                        <span class="number">${_esc(numbers.certifications)}</span>
                        <span class="label">${lang === 'ko' ? '제품 인허가 체계' : 'Product Approval Frameworks'}</span>
                    </div>
                    <div class="impact-number">
                        <span class="number">${_esc(numbers.ipos)}</span>
                        <span class="label">${lang === 'ko' ? 'IPO 기여' : 'IPO Contrib'}</span>
                    </div>
                    <div class="impact-number">
                        <span class="number">${_esc(numbers.performanceImprovement)}</span>
                        <span class="label">${lang === 'ko' ? '성능 향상' : 'Performance'}</span>
                    </div>
                    <div class="impact-number">
                        <span class="number">${_esc(numbers.projectsDelivered)}</span>
                        <span class="label">${lang === 'ko' ? '프로젝트 납품' : 'Projects'}</span>
                    </div>
                </div>
                <ul class="impact-highlights">
                    ${highlights.map(h => `<li>${_esc(h)}</li>`).join('')}
                </ul>
            </div>
        `;
    };

    // Render Soft Skills
    const renderSoftSkills = (skills) => {
        if (!skills || skills.length === 0) return '';
        return `
            <div class="soft-skills-section">
                <h3 class="subsection-title">${lang === 'ko' ? '소프트 스킬' : 'Soft Skills'}</h3>
                <div class="soft-skills-grid">
                    ${skills.map((skill, index) => `
                        <div class="soft-skill-item ${_toneClass(index)}">
                            <span class="skill-icon">${_getIcon(skill.icon)}</span>
                            <div>
                                <span class="skill-name">${_esc(_getText(skill.title))}</span>
                                ${skill.description ? `<p class="skill-description">${_esc(_getText(skill.description))}</p>` : ''}
                                ${Number.isFinite(skill.level) ? `<div class="skill-level">
                                    ${Array(5).fill(0).map((_, i) => `<span class="level-dot ${i < skill.level ? 'filled' : ''}"></span>`).join('')}
                                </div>` : ''}
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    };

    let html = `
        <h2 class="section-title">${_t('manager.title')}</h2>
        <p class="section-description">${_t('manager.desc')}</p>

        ${renderLeadershipHighlights(data.leadershipHighlights)}

        <!-- PM Capabilities Grid -->
        <div class="manager-capabilities-grid">
            ${renderCapabilities(data.pmCapabilities)}
        </div>

        <!-- Two Column Layout -->
        <div class="manager-two-column">
            ${renderLeadershipStyle(data.leadershipStyle)}
            ${renderBusinessImpact(data.businessImpact)}
        </div>

        ${renderSoftSkills(data.softSkills)}
    `;

    container.innerHTML = html;
}

function renderEducation(data, container) {
    if (!container) return;
    if (!data || !data.items || data.items.length === 0) {
        container.innerHTML = '';
        return;
    }
    const items = data.items.map(item => `
        <article class="education-item">
            <header class="education-header">
                <h3 class="education-institution">${_esc(_getText(item.institution))}</h3>
                <span class="education-period">${_esc(item.period || '')}</span>
            </header>
            ${item.degree ? `<p class="education-degree">${_esc(_getText(item.degree))}</p>` : ''}
            ${item.location ? `<p class="education-location">${_esc(_getText(item.location))}</p>` : ''}
        </article>
    `).join('');
    container.innerHTML = items;
}

function renderCompensation(data, container) {
    if (!container) return;
    if (!data) {
        container.innerHTML = '';
        return;
    }

    const lang = _getLang();
    const expandLabel = lang === 'ko' ? '펼치기' : 'Show';
    const collapseLabel = lang === 'ko' ? '접기' : 'Hide';
    const sectionLabels = {
        current: lang === 'ko' ? '현재 패키지' : 'Current Package',
        market: lang === 'ko' ? '시장 기준선' : 'Market Baseline',
        tiers: lang === 'ko' ? '협상 시나리오' : 'Negotiation Scenarios',
        nonNegotiables: lang === 'ko' ? '비협상 조건' : 'Non-negotiable Terms',
        stance: lang === 'ko' ? '협상 입장' : 'Negotiation Stance',
        baseTerm: lang === 'ko' ? '기본급' : 'Base',
        signingTerm: lang === 'ko' ? '사이닝 보너스' : 'Signing',
        incentiveTerm: lang === 'ko' ? '성과 인센티브' : 'Incentive',
        optionsTerm: lang === 'ko' ? '스톡옵션 / RSU' : 'Stock Options / RSU',
        totalTerm: lang === 'ko' ? '1년차 총보상' : 'First-Year Total',
        rationaleTerm: lang === 'ko' ? '근거' : 'Rationale',
        evTerm: lang === 'ko' ? '연환산 EV' : 'Annualized EV',
        anchorTerm: lang === 'ko' ? '기준 앵커' : 'Anchor',
        evidenceTerm: lang === 'ko' ? '근거 데이터' : 'Evidence',
        updatedTerm: lang === 'ko' ? '최종 갱신' : 'Last Updated'
    };

    const currentBlock = data.currentPackage ? `
        <div class="compensation-block">
            <h4 class="compensation-block-title">${_esc(_getText(data.currentPackage.label))}</h4>
            <ul class="compensation-component-list">
                ${(data.currentPackage.components || []).map(c => `
                    <li>
                        <span class="compensation-component-label">${_esc(_getText(c.label))}</span>
                        <span class="compensation-component-value">${_esc(c.value || '')}</span>
                    </li>
                `).join('')}
            </ul>
            ${data.currentPackage.estimatedAnnualEv ? `
                <p class="compensation-ev"><strong>${sectionLabels.evTerm}:</strong> ${_esc(_getText(data.currentPackage.estimatedAnnualEv))}</p>
            ` : ''}
        </div>
    ` : '';

    const marketBlock = data.marketBaseline ? `
        <div class="compensation-block">
            <h4 class="compensation-block-title">${_esc(_getText(data.marketBaseline.label))}</h4>
            ${data.marketBaseline.anchor ? `
                <p class="compensation-anchor"><strong>${sectionLabels.anchorTerm}:</strong> ${_esc(_getText(data.marketBaseline.anchor))}</p>
            ` : ''}
            ${Array.isArray(data.marketBaseline.evidence) && data.marketBaseline.evidence.length ? `
                <p class="compensation-evidence-label">${sectionLabels.evidenceTerm}</p>
                <ul class="compensation-evidence-list">
                    ${data.marketBaseline.evidence.map(e => `<li>${_esc(_getText(e))}</li>`).join('')}
                </ul>
            ` : ''}
        </div>
    ` : '';

    const tiersBlock = Array.isArray(data.tiers) && data.tiers.length ? `
        <div class="compensation-block">
            <h4 class="compensation-block-title">${sectionLabels.tiers}</h4>
            <div class="compensation-tier-grid">
                ${data.tiers.map(tier => `
                    <article class="compensation-tier compensation-tier--${_esc(tier.tone || tier.id || 'default')}">
                        <header class="compensation-tier-header">
                            <h5 class="compensation-tier-label">${_esc(_getText(tier.label))}</h5>
                        </header>
                        <dl class="compensation-tier-details">
                            <dt>${sectionLabels.baseTerm}</dt><dd>${_esc(_getText(tier.base))}</dd>
                            <dt>${sectionLabels.signingTerm}</dt><dd>${_esc(_getText(tier.signing))}</dd>
                            <dt>${sectionLabels.incentiveTerm}</dt><dd>${_esc(_getText(tier.incentive))}</dd>
                            <dt>${sectionLabels.optionsTerm}</dt><dd>${_esc(_getText(tier.options))}</dd>
                            <dt>${sectionLabels.totalTerm}</dt><dd class="compensation-tier-total">${_esc(_getText(tier.totalFirstYear))}</dd>
                        </dl>
                        ${tier.rationale ? `
                            <p class="compensation-tier-rationale"><strong>${sectionLabels.rationaleTerm}:</strong> ${_esc(_getText(tier.rationale))}</p>
                        ` : ''}
                    </article>
                `).join('')}
            </div>
        </div>
    ` : '';

    const nonNegotiablesBlock = Array.isArray(data.nonNegotiables) && data.nonNegotiables.length ? `
        <div class="compensation-block">
            <h4 class="compensation-block-title">${sectionLabels.nonNegotiables}</h4>
            <ul class="compensation-non-negotiables">
                ${data.nonNegotiables.map(n => `<li>${_esc(_getText(n))}</li>`).join('')}
            </ul>
        </div>
    ` : '';

    const stanceBlock = data.negotiationStance ? `
        <div class="compensation-block compensation-block--stance">
            <h4 class="compensation-block-title">${sectionLabels.stance}</h4>
            <p>${_esc(_getText(data.negotiationStance))}</p>
        </div>
    ` : '';

    const visibilityNote = data.visibility ? `
        <p class="compensation-visibility-note">${_esc(_getText(data.visibility))}</p>
    ` : '';

    const lastUpdated = data.lastUpdated ? `
        <p class="compensation-meta">${sectionLabels.updatedTerm}: ${_esc(data.lastUpdated)}</p>
    ` : '';

    container.innerHTML = `
        <h2 class="section-title">${_esc(_getText(data.title))}</h2>
        ${data.subtitle ? `<p class="section-subtitle">${_esc(_getText(data.subtitle))}</p>` : ''}
        ${data.intro ? `<p class="compensation-intro">${_esc(_getText(data.intro))}</p>` : ''}
        ${visibilityNote}
        <details class="compensation-details">
            <summary class="compensation-summary">
                <span class="compensation-summary-show">${expandLabel}</span>
                <span class="compensation-summary-hide">${collapseLabel}</span>
            </summary>
            <div class="compensation-body">
                ${currentBlock}
                ${marketBlock}
                ${tiersBlock}
                ${nonNegotiablesBlock}
                ${stanceBlock}
                ${lastUpdated}
            </div>
        </details>
    `;
}

// Export functions
window.PortfolioComponents = {
    renderProjects,
    renderTestimonials,
    renderCareer,
    renderCareerBand,
    renderExpertise,
    renderLifecycleDetails,
    renderGmpReadiness,
    renderManager,
    renderEducation,
    renderCompensation,
    Icons
};
