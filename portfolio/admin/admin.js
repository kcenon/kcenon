/**
 * Portfolio Admin - Main Application
 */

class AdminApp {
  constructor() {
    this.data = {
      projects: null,
      manager: null,
      career: null,
      expertise: null,
      testimonials: null,
      education: null,
      profile: null
    };
    this.coverLetterData = { templates: [] };
    this.currentTab = 'projects';
    this.currentSubTab = 'featured';
    this.selectedItem = null;

    // Current edit language
    this.currentLang = localStorage.getItem('adminEditLang') || 'ko';

    // Export custom overrides state
    this.customOverrides = {
      colors: {},
      typography: {},
      spacing: {}
    };

    this.init();
  }

  async init() {
    this.bindEvents();
    this.initTheme();
    this.initLang();
    await this.loadData();
    this.render();
    this.updateStatusBar();
  }

  /**
   * Initialize theme from localStorage
   */
  initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    this.updateThemeIcon(savedTheme);
  }

  /**
   * Toggle theme
   */
  toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    this.updateThemeIcon(next);
  }

  /**
   * Update theme toggle icon
   */
  updateThemeIcon(theme) {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;

    btn.innerHTML = theme === 'dark'
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  }

  /**
   * Initialize language from localStorage
   */
  initLang() {
    this.updateLangButton();
    // Set global language for FormFields
    window.adminCurrentLang = this.currentLang;
  }

  /**
   * Toggle edit language (ko/en)
   */
  toggleLang() {
    // Find currently selected item before language change
    let currentItem = null;
    if (this.selectedItem) {
      currentItem = this.findItem(this.selectedItem);
    }

    // Change language
    this.currentLang = this.currentLang === 'ko' ? 'en' : 'ko';
    localStorage.setItem('adminEditLang', this.currentLang);
    window.adminCurrentLang = this.currentLang;
    this.updateLangButton();

    // Update selectedItem to new language's ID
    if (currentItem) {
      const rawId = currentItem.id || currentItem.title || currentItem.author;
      this.selectedItem = FormFields.getText(rawId);
    }

    // Re-render to apply language change
    this.render();
    if (this.selectedItem) {
      this.renderEditor();
    }
  }

  /**
   * Update language toggle button text
   */
  updateLangButton() {
    const btn = document.getElementById('lang-toggle');
    if (!btn) return;
    const langText = btn.querySelector('.lang-text');
    if (langText) {
      // Show the OTHER language as the toggle option
      langText.textContent = this.currentLang === 'ko' ? 'EN' : 'KO';
    }
    // Add visual indicator for current language
    btn.title = `Current: ${this.currentLang.toUpperCase()} - Click to switch`;
  }

  /**
   * Load all data
   */
  async loadData() {
    // Try to load from PortfolioData first (inline data from data.js)
    if (window.PortfolioData) {
      this.data.projects = window.PortfolioData.projects || null;
      this.data.manager = window.PortfolioData.manager || null;
      this.data.career = window.PortfolioData.career || null;
      this.data.expertise = window.PortfolioData.expertise || null;
      this.data.testimonials = window.PortfolioData.testimonials || null;
      this.data.education = window.PortfolioData.education || null;
      this.data.profile = window.PortfolioData.profile || null;
    }

    // Load cover letter templates from window.PortfolioData
    try {
      if (window.PortfolioData && window.PortfolioData.coverLetter) {
        this.coverLetterData = window.PortfolioData.coverLetter;
      } else {
        console.warn('window.PortfolioData.coverLetter not found');
        this.coverLetterData = { templates: [] };
      }
    } catch (error) {
      console.error('Failed to load cover letter data:', error);
      this.coverLetterData = { templates: [] };
    }
  }

  /**
   * Bind all event listeners
   */
  bindEvents() {
    // Theme toggle
    document.getElementById('theme-toggle')?.addEventListener('click', () => this.toggleTheme());

    // Language toggle
    document.getElementById('lang-toggle')?.addEventListener('click', () => this.toggleLang());

    // Export dropdown
    this.bindExportEvents();

    // Tab navigation
    document.querySelector('.tab-nav')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.tab-btn');
      if (btn) {
        this.switchTab(btn.dataset.tab);
      }
    });

    // Sub-tab navigation
    document.getElementById('sub-tabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.sub-tab-btn');
      if (btn) {
        this.switchSubTab(btn.dataset.subtab);
      }
    });

    // List panel events (delegated) - simplified for preview only
    document.getElementById('list-panel')?.addEventListener('click', (e) => {
      // Item click - show preview
      const item = e.target.closest('.item-list-item');
      if (item) {
        this.selectItem(item.dataset.id);
      }
    });

    // Search
    document.getElementById('list-panel')?.addEventListener('input', (e) => {
      if (e.target.classList.contains('search-input')) {
        this.filterItems(e.target.value);
      }
    });

    // Preview panel events (delegated) - simplified for preview only
    document.getElementById('preview-panel-main')?.addEventListener('click', (e) => {
      // Export PDF button
      if (e.target.closest('#export-pdf')) {
        this.exportPDF();
        return;
      }

      // Export Word button
      if (e.target.closest('#export-docx')) {
        this.exportDOCX();
        return;
      }

      // Set default cover letter template button
      if (e.target.closest('#btn-set-default-template')) {
        this.setDefaultCoverLetterTemplate();
        return;
      }
    });

    // Status bar - removed for preview-only mode

    // Keyboard shortcuts - removed for preview-only mode
  }

  /**
   * Switch main tab
   */
  switchTab(tab) {
    this.currentTab = tab;
    this.selectedItem = null;

    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });

    // Update sub-tabs visibility
    const subTabsContainer = document.getElementById('sub-tabs');
    if (tab === 'projects') {
      subTabsContainer.style.display = 'flex';
      this.currentSubTab = 'featured';
    } else if (tab === 'manager') {
      subTabsContainer.style.display = 'flex';
      this.currentSubTab = 'pmCapabilities';
    } else if (tab === 'expertise') {
      subTabsContainer.style.display = 'flex';
      this.currentSubTab = 'categories';
    } else if (tab === 'testimonials') {
      subTabsContainer.style.display = 'flex';
      this.currentSubTab = 'featured';
    } else if (tab === 'cover-letter') {
      subTabsContainer.style.display = 'none';
      this.currentSubTab = null;
      // Auto-select first template or saved template
      const savedTemplateId = localStorage.getItem('cover-letter-template-id');
      const templates = this.coverLetterData?.templates || [];
      if (savedTemplateId && templates.find(t => t.id === savedTemplateId)) {
        this.selectedItem = savedTemplateId;
      } else if (templates.length > 0) {
        this.selectedItem = templates[0].id;
      }
    } else {
      subTabsContainer.style.display = 'none';
      this.currentSubTab = null;
    }

    this.renderSubTabs();
    this.renderList();
    this.renderEditor();
  }

  /**
   * Switch sub-tab
   */
  switchSubTab(subTab) {
    this.currentSubTab = subTab;
    this.selectedItem = null;

    document.querySelectorAll('.sub-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.subtab === subTab);
    });

    this.renderList();
    this.renderEditor();
  }

  /**
   * Render sub-tabs based on current tab
   */
  renderSubTabs() {
    const container = document.getElementById('sub-tabs');
    let tabs = [];

    if (this.currentTab === 'projects') {
      tabs = [
        { id: 'featured', label: 'Featured' },
        { id: 'medicalImaging', label: 'Medical Imaging' },
        { id: 'orthodontic', label: 'Orthodontic' },
        { id: 'equipmentControl', label: 'Equipment' },
        { id: 'enterprise', label: 'Enterprise' },
        { id: 'openSource', label: 'Open Source' }
      ];
    } else if (this.currentTab === 'manager') {
      tabs = [
        { id: 'pmCapabilities', label: 'PM Capabilities' },
        { id: 'leadershipStyle', label: 'Leadership Style' },
        { id: 'businessImpact', label: 'Business Impact' },
        { id: 'softSkills', label: 'Soft Skills' },
        { id: 'managementProjects', label: 'Projects' }
      ];
    } else if (this.currentTab === 'expertise') {
      tabs = [
        { id: 'categories', label: 'Categories' },
        { id: 'certifications', label: 'Certifications' },
        { id: 'heroCapabilities', label: 'Hero Capabilities' },
        { id: 'lifecycleDetails', label: 'Lifecycle Details' }
      ];
    } else if (this.currentTab === 'testimonials') {
      tabs = [
        { id: 'featured', label: 'Featured' },
        { id: 'all', label: 'All Testimonials' }
      ];
    }

    container.innerHTML = tabs.map(t => `
      <button class="sub-tab-btn ${t.id === this.currentSubTab ? 'active' : ''}" data-subtab="${t.id}">
        ${t.label}
      </button>
    `).join('');
  }

  /**
   * Get current items based on tab/subtab
   */
  getCurrentItems() {
    switch (this.currentTab) {
      case 'projects':
        return this.data.projects?.[this.currentSubTab] || [];
      case 'manager':
        if (this.currentSubTab === 'leadershipStyle') {
          return this.data.manager?.leadershipStyle ? [this.data.manager.leadershipStyle] : [];
        } else if (this.currentSubTab === 'businessImpact') {
          return this.data.manager?.businessImpact ? [this.data.manager.businessImpact] : [];
        }
        return this.data.manager?.[this.currentSubTab] || [];
      case 'career':
        return this.data.career?.timeline || [];
      case 'expertise':
        return this.data.expertise?.[this.currentSubTab] || [];
      case 'testimonials':
        if (this.currentSubTab === 'featured') {
          return this.data.testimonials?.featured ? [this.data.testimonials.featured] : [];
        }
        return this.data.testimonials?.testimonials || [];
      case 'cover-letter':
        return this.coverLetterData?.templates || [];
      default:
        return [];
    }
  }

  /**
   * Render the list panel
   */
  renderList() {
    const container = document.getElementById('list-panel');
    const items = this.getCurrentItems();

    if (this.currentTab === 'cover-letter') {
      container.innerHTML = this.renderCoverLetterList(items);
    } else {
      container.innerHTML = AdminComponents.renderItemList(items, this.currentTab, this.selectedItem);
    }
  }

  /**
   * Render the preview panel (read-only)
   */
  renderEditor() {
    const container = document.getElementById('preview-panel-main');

    if (!this.selectedItem) {
      container.innerHTML = AdminComponents.renderEmptyEditor();
      return;
    }

    let previewHtml = '';
    let item = null;

    // Special handling for cover-letter tab
    if (this.currentTab === 'cover-letter') {
      const templates = this.coverLetterData?.templates || [];
      item = templates.find(t => t.id === this.selectedItem);

      if (!item) {
        console.error('Cover letter template not found:', this.selectedItem);
        container.innerHTML = '<div class="empty-state"><p>Template not found</p></div>';
        return;
      }

      previewHtml = this.renderCoverLetterPreview(item);
      container.innerHTML = previewHtml;
    } else {
      item = this.findItem(this.selectedItem);

      if (!item) {
        container.innerHTML = AdminComponents.renderEmptyEditor();
        return;
      }

      switch (this.currentTab) {
        case 'projects':
          previewHtml = AdminComponents.renderProjectPreview(item, this.currentSubTab);
          break;
        case 'career':
          previewHtml = AdminComponents.renderCareerPreview(item);
          break;
        case 'expertise':
          previewHtml = AdminComponents.renderExpertisePreview(item, this.currentSubTab);
          break;
        case 'testimonials':
          previewHtml = AdminComponents.renderTestimonialPreview(item, this.currentSubTab === 'featured');
          break;
        default:
          previewHtml = AdminComponents.renderPreviewEmpty();
      }

      container.innerHTML = AdminComponents.renderPreviewOnlyPanel(previewHtml);
    }
  }

  /**
   * Find item by ID
   */
  findItem(id) {
    const items = this.getCurrentItems();
    // Use loose equality to handle number vs string comparison
    // Handle multilingual objects for id, title, author
    return items.find(item => {
      const rawItemId = item.id || item.title || item.author;
      const itemId = FormFields.getText(rawItemId);
      return itemId == id || String(itemId) === String(id);
    });
  }

  /**
   * Select an item to preview
   */
  selectItem(id) {
    this.selectedItem = id;
    this.renderList();
    this.renderEditor();
  }

  /**
   * Filter items in list
   */
  filterItems(query) {
    const items = document.querySelectorAll('.item-list-item');
    const lowerQuery = query.toLowerCase();

    items.forEach(item => {
      const title = item.querySelector('.item-title')?.textContent.toLowerCase() || '';
      const subtitle = item.querySelector('.item-subtitle')?.textContent.toLowerCase() || '';
      const matches = title.includes(lowerQuery) || subtitle.includes(lowerQuery);
      item.style.display = matches ? '' : 'none';
    });
  }

  /**
   * Update status bar (preview mode)
   */
  updateStatusBar() {
    const container = document.querySelector('.status-bar');
    if (container) {
      container.innerHTML = AdminComponents.renderStatusBar(0, {});
    }
  }

  /**
   * Show toast notification
   */
  showToast(message, type = 'info') {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  /**
   * Render cover letter template list
   */
  renderCoverLetterList(templates) {
    const selectedTemplateId = localStorage.getItem('cover-letter-template-id') || 'distributed-systems';
    const currentLang = this.currentLang;

    const listHtml = templates.map(template => {
      const id = template.id;
      const title = FormFields.getText(template.targetRole);
      const isSelected = id === selectedTemplateId;
      const isActive = this.selectedItem === id;

      return `
        <div class="item-list-item ${isActive ? 'active' : ''}" data-id="${id}">
          <div class="item-content">
            <div class="item-title">
              ${FormFields.escapeHtml(title)}
              ${isSelected ? '<span class="badge badge-primary" style="margin-left: 8px; font-size: 0.75rem;">Selected for Export</span>' : ''}
            </div>
            <div class="item-subtitle">${id}</div>
          </div>
          <div class="item-actions">
            <button class="btn-icon btn-edit" data-id="${id}" title="View/Edit">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
            </button>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="list-header">
        <h3>Cover Letter Templates</h3>
        <p class="list-description">Select a template to preview and set as default for export</p>
      </div>
      <div class="item-list">
        ${listHtml}
      </div>
    `;
  }

  /**
   * Render cover letter preview/editor
   */
  renderCoverLetterPreview(template) {
    if (!template) {
      console.error('renderCoverLetterPreview: template is null or undefined');
      return '<div class="empty-state"><p>No template selected</p></div>';
    }

    const currentLang = this.currentLang;
    const selectedTemplateId = localStorage.getItem('cover-letter-template-id') || 'distributed-systems';
    const isSelectedForExport = template.id === selectedTemplateId;

    // Extract text values based on current language
    const targetRole = FormFields.getText(template.targetRole);
    const greeting = FormFields.getText(template.greeting);
    const opening = FormFields.getText(template.opening);
    const keyPoints = template.keyPoints ? template.keyPoints.map(kp => FormFields.getText(kp)) : [];
    const closing = FormFields.getText(template.closing);
    const signature = FormFields.getText(template.signature);

    // Convert markdown **bold** to HTML
    const formatText = (text) => {
      if (!text) return '';
      return FormFields.escapeHtml(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    };

    return `
      <div class="cover-letter-preview">
        <div class="preview-header">
          <h2>${FormFields.escapeHtml(targetRole)}</h2>
          <div class="preview-actions">
            ${!isSelectedForExport ? `
              <button type="button" class="btn btn-primary" id="btn-set-default-template">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                Set as Default for Export
              </button>
            ` : `
              <div class="badge badge-success" style="font-size: 0.875rem; padding: 8px 16px;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display: inline; margin-right: 4px;">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                Default Template for Export
              </div>
            `}
          </div>
        </div>

        <div class="cover-letter-content">
          <div class="letter-section">
            <div class="letter-greeting">${formatText(greeting)}</div>
          </div>

          <div class="letter-section">
            <div class="letter-opening">${formatText(opening)}</div>
          </div>

          <div class="letter-section">
            <div class="letter-subtitle">Key Qualifications & Achievements</div>
            <ul class="key-points">
              ${keyPoints.map(point => `<li>${formatText(point)}</li>`).join('')}
            </ul>
          </div>

          <div class="letter-section">
            <div class="letter-closing">${formatText(closing)}</div>
          </div>

          <div class="letter-section">
            <div class="letter-signature">${formatText(signature)}</div>
          </div>
        </div>

        <div class="preview-footer">
          <div class="info-box">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="16" x2="12" y2="12"/>
              <line x1="12" y1="8" x2="12.01" y2="8"/>
            </svg>
            <div>
              <strong>Note:</strong> This template will be included as the first page when you export the portfolio with "Include cover letter" option enabled.
              <br>
              Template editing functionality will be added in a future update.
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Set default cover letter template for export
   */
  setDefaultCoverLetterTemplate() {
    if (this.currentTab !== 'cover-letter' || !this.selectedItem) {
      return;
    }

    // Save selected template ID to localStorage
    localStorage.setItem('cover-letter-template-id', this.selectedItem);

    // Re-render list and editor to update UI
    this.renderList();
    this.renderEditor();

    this.showToast('Cover letter template set as default for export', 'success');
  }

  /**
   * Main render function
   */
  render() {
    this.renderSubTabs();
    this.renderList();
    this.renderEditor();
  }

  /**
   * Bind export dropdown events
   */
  bindExportEvents() {
    const dropdown = document.getElementById('export-dropdown');
    const toggle = document.getElementById('export-toggle');
    const menu = document.getElementById('export-menu');

    if (!dropdown || !toggle) return;

    // Toggle dropdown
    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.toggle('active');
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target)) {
        dropdown.classList.remove('active');
      }
    });

    // Export PDF
    document.getElementById('export-pdf')?.addEventListener('click', () => {
      dropdown.classList.remove('active');
      this.exportPDF();
    });

    // Export DOCX
    document.getElementById('export-docx')?.addEventListener('click', () => {
      dropdown.classList.remove('active');
      this.exportDOCX();
    });

    // Export Options
    document.getElementById('export-options')?.addEventListener('click', () => {
      dropdown.classList.remove('active');
      this.showExportOptionsModal();
    });
  }

  /**
   * Export portfolio as PDF. Without options (the quick export buttons) the
   * saved export preferences apply; see getSavedExportOptions().
   */
  async exportPDF(options = {}) {
    if (!window.PDFExporter?.isAvailable()) {
      this.showToast('PDF export library not loaded', 'error');
      return;
    }

    this.showExportProgress('Generating PDF...');

    try {
      const result = await window.PDFExporter.generatePDF(this.data, {
        ...this.getSavedExportOptions('pdf'),
        ...options
      });

      this.hideExportProgress();
      if (result.fontWarning) {
        this.showToast(result.fontWarning, 'warning');
      }
      this.showToast(`PDF exported: ${result.filename}`, 'success');
    } catch (error) {
      this.hideExportProgress();
      console.error('PDF export failed:', error);
      this.showToast('PDF export failed: ' + error.message, 'error');
    }
  }

  /**
   * Export portfolio as DOCX. Without options (the quick export buttons) the
   * saved export preferences apply; see getSavedExportOptions().
   */
  async exportDOCX(options = {}) {
    if (!window.DOCXExporter?.isAvailable()) {
      this.showToast('Word export library not loaded', 'error');
      return;
    }

    this.showExportProgress('Generating Word document...');

    try {
      const result = await window.DOCXExporter.generateDOCX(this.data, {
        ...this.getSavedExportOptions('docx'),
        ...options
      });

      this.hideExportProgress();
      this.showToast(`Word document exported: ${result.filename}`, 'success');
    } catch (error) {
      this.hideExportProgress();
      console.error('DOCX export failed:', error);
      this.showToast('Word export failed: ' + error.message, 'error');
    }
  }

  /**
   * Show export progress overlay
   */
  showExportProgress(message) {
    const overlay = document.createElement('div');
    overlay.id = 'export-progress-overlay';
    overlay.className = 'export-progress-overlay';
    overlay.innerHTML = `
      <div class="export-progress-modal">
        <div class="export-progress-spinner"></div>
        <div class="export-progress-text">${message}</div>
        <div class="export-progress-subtext">Please wait...</div>
      </div>
    `;
    document.body.appendChild(overlay);
    setTimeout(() => overlay.classList.add('active'), 10);
  }

  /**
   * Hide export progress overlay
   */
  hideExportProgress() {
    const overlay = document.getElementById('export-progress-overlay');
    if (overlay) {
      overlay.classList.remove('active');
      setTimeout(() => overlay.remove(), 200);
    }
  }

  /**
   * Get available themes for export
   * @returns {Array} Array of theme objects with id, name, description, colors
   */
  getAvailableThemes() {
    const styleManager = window.StyleManager;
    if (styleManager && styleManager.getAllThemes) {
      return styleManager.getAllThemes().map(theme => ({
        id: theme.id,
        name: theme.name,
        description: theme.description,
        colors: theme.colors
      }));
    }
    // Fallback themes
    return [
      { id: 'professional', name: 'Professional', description: 'Clean blue and gray palette', colors: { primary: '#3B82F6', secondary: '#6B7280', accent: '#22C55E', text: { primary: '#1F2937' }, background: { page: '#FFFFFF' } } },
      { id: 'modern-dark', name: 'Modern', description: 'Blue and violet accents on a white page, matching the website', colors: { primary: '#2563EB', secondary: '#7C3AED', accent: '#047857', text: { primary: '#111827' }, background: { page: '#FFFFFF' } } },
      { id: 'minimal', name: 'Minimal', description: 'Clean black and white', colors: { primary: '#111827', secondary: '#374151', accent: '#111827', text: { primary: '#111827' }, background: { page: '#FFFFFF' } } },
      { id: 'creative', name: 'Creative', description: 'Vibrant colors', colors: { primary: '#8B5CF6', secondary: '#EC4899', accent: '#F59E0B', text: { primary: '#1F2937' }, background: { page: '#FFFFFF' } } },
      { id: 'executive', name: 'Executive', description: 'Navy and gold', colors: { primary: '#1E3A5F', secondary: '#B8860B', accent: '#B8860B', text: { primary: '#1E293B' }, background: { page: '#FFFFFF' } } }
    ];
  }

  /**
   * Get saved export theme preference from localStorage
   * @returns {string} Theme ID
   */
  getSavedExportTheme() {
    return localStorage.getItem('portfolioExportTheme') || 'executive';
  }

  /**
   * Save export theme preference to localStorage
   * @param {string} themeId - Theme ID to save
   */
  saveExportTheme(themeId) {
    localStorage.setItem('portfolioExportTheme', themeId);
  }

  /**
   * Get saved export language preference from localStorage
   * @returns {string} Language code ('ko' or 'en')
   */
  getSavedExportLanguage() {
    return localStorage.getItem('portfolioExportLanguage') || 'ko';
  }

  /**
   * Save export language preference to localStorage
   * @param {string} lang - Language code to save
   */
  saveExportLanguage(lang) {
    localStorage.setItem('portfolioExportLanguage', lang);
  }

  /**
   * Exporter options for the quick export buttons: what the export options
   * dialog exports when it is opened and confirmed without a change. Every
   * value comes from the preferences the dialog saves, or from the dialog's
   * default when nothing is saved yet.
   * @param {string} format - 'pdf' or 'docx'
   * @returns {Object} Exporter options
   */
  getSavedExportOptions(format) {
    // The dialog falls back to the first theme when the saved one is gone.
    const themes = this.getAvailableThemes();
    const theme = themes.find(t => t.id === this.getSavedExportTheme()) || themes[0];
    // The dialog only offers the fields of profile.json, in that order.
    const savedFields = new Set(this.getSavedPersonalInfoFields());
    const profileFields = Array.isArray(this.data?.profile?.fields) ? this.data.profile.fields : [];

    return this.buildExportOptions(format, {
      language: this.getSavedExportLanguage(),
      theme: theme.id,
      // Custom colors and sizes are not saved; the dialog resets them too.
      themeOverrides: null,
      sections: window.SectionOrderManager
        ? window.SectionOrderManager.savedOrderedSections()
        : ['expertise', 'manager', 'projects', 'career', 'education', 'testimonials'],
      filename: 'portfolio',
      includeCoverLetter: this.getSavedCoverLetterOption(),
      includeCompensation: this.getSavedCompensationOption() && this.hasCompensationData(),
      personalInfoFields: profileFields.filter(f => savedFields.has(f.id)).map(f => f.id),
      pageBreakBetweenSections: this.getSavedPageBreakOption()
    });
  }

  /**
   * Turn the choices of the export options dialog into exporter options.
   * The dialog and the quick export share this, so both name the file and
   * the author alike and add the compensation section the same way.
   * @param {string} format - 'pdf' or 'docx'
   * @param {Object} choices - language, theme, themeOverrides, sections,
   *   filename (without suffix), includeCoverLetter, includeCompensation,
   *   personalInfoFields, pageBreakBetweenSections
   * @returns {Object} Exporter options
   */
  buildExportOptions(format, choices) {
    const { language, sections, filename, includeCompensation } = choices;

    // When compensation is requested, append it to the section list so the
    // existing forEach dispatch in the exporters handles it like any other.
    const finalSections = includeCompensation ? [...sections, 'compensation'] : sections;

    // Get localized filename and author based on language
    const fileInfo = language === 'ko'
      ? { filename: `${filename}_ko.${format}`, author: '신동철' }
      : { filename: `${filename}_en.${format}`, author: 'Dongcheol Shin' };

    return {
      sections: finalSections,
      filename: fileInfo.filename,
      author: fileInfo.author,
      theme: choices.theme,
      themeOverrides: choices.themeOverrides,
      includeCoverLetter: choices.includeCoverLetter,
      includeCompensation,
      personalInfoFields: choices.personalInfoFields,
      pageBreakBetweenSections: choices.pageBreakBetweenSections,
      language
    };
  }

  /**
   * Build the per-field checkboxes for the "Personal information" group.
   * Reads the canonical field list from data/profile.json (this.data.profile)
   * so adding/removing fields requires no UI change.
   * @returns {string} HTML
   */
  buildPersonalInfoFieldOptions() {
    const profile = this.data?.profile;
    const fields = (profile && Array.isArray(profile.fields)) ? profile.fields : [];
    if (fields.length === 0) {
      return '<p class="form-hint">No personal info fields defined in profile.json.</p>';
    }
    const enabled = new Set(this.getSavedPersonalInfoFields());
    const lang = this.currentLang || 'ko';
    const tx = (v) => (v && typeof v === 'object') ? (v[lang] ?? v.ko ?? v.en ?? '') : (v ?? '');
    return `
      <div class="personal-info-fields">
        ${fields.map(f => {
          const label = tx(f.label) || f.id;
          const value = tx(f.value);
          return `
            <label class="checkbox-label personal-info-field">
              <input type="checkbox" class="personal-info-field-input"
                     data-field-id="${f.id}"
                     ${enabled.has(f.id) ? 'checked' : ''}>
              <span class="checkbox-custom"></span>
              <span class="checkbox-text">
                <span class="personal-info-field-label">${label}</span>
                <span class="personal-info-field-value">${value}</span>
              </span>
            </label>
          `;
        }).join('')}
      </div>
    `;
  }

  /**
   * Build theme preview card HTML
   * @param {Object} theme - Theme object with colors
   * @returns {string} HTML string for preview card
   */
  buildThemePreviewCard(theme) {
    if (!theme || !theme.colors) return '';

    const { colors } = theme;
    const bgColor = colors.background?.page || '#FFFFFF';
    const textColor = colors.text?.primary || '#1F2937';

    return `
      <div class="theme-preview-card">
        <div class="theme-preview-swatch" style="background: ${bgColor};">
          <div class="swatch-header" style="background: ${colors.primary};"></div>
          <div class="swatch-body">
            <div class="swatch-line" style="background: ${textColor}; width: 80%;"></div>
            <div class="swatch-line" style="background: ${colors.secondary || textColor}; width: 60%; opacity: 0.7;"></div>
            <div class="swatch-line" style="background: ${textColor}; width: 70%; opacity: 0.5;"></div>
          </div>
          <div class="swatch-accent" style="background: ${colors.accent || colors.primary};"></div>
        </div>
        <div class="theme-preview-info">
          <h4 class="theme-name">${theme.name}</h4>
          <p class="theme-description">${theme.description}</p>
          <div class="theme-colors">
            <span class="color-dot" style="background: ${colors.primary};" title="Primary"></span>
            <span class="color-dot" style="background: ${colors.secondary || colors.primary};" title="Secondary"></span>
            <span class="color-dot" style="background: ${colors.accent || colors.primary};" title="Accent"></span>
            <span class="color-dot" style="background: ${textColor};" title="Text"></span>
            <span class="color-dot" style="background: ${bgColor}; border: 1px solid #E5E7EB;" title="Background"></span>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Update theme preview in export modal
   * @param {string} themeId - Selected theme ID
   */
  updateExportThemePreview(themeId) {
    const themes = this.getAvailableThemes();
    const theme = themes.find(t => t.id === themeId);
    const previewContainer = document.getElementById('theme-preview-container');

    if (previewContainer && theme) {
      previewContainer.innerHTML = this.buildThemePreviewCard(theme);
    }
  }

  /**
   * Show export options modal with preview panel
   */
  showExportOptionsModal() {
    const themes = this.getAvailableThemes();
    const savedTheme = this.getSavedExportTheme();
    const selectedTheme = themes.find(t => t.id === savedTheme) || themes[0];

    // Reset custom overrides
    this.customOverrides = {
      colors: {},
      typography: {},
      spacing: {}
    };

    // Store preview renderer reference
    this.previewRenderer = null;

    // Store section order manager reference
    this.sectionOrderManager = null;

    const themeOptions = themes.map(t =>
      `<option value="${t.id}" ${t.id === savedTheme ? 'selected' : ''}>${t.name}</option>`
    ).join('');

    const modal = `
      <div class="modal-overlay" id="export-options-modal">
        <div class="modal export-modal export-modal-with-preview">
          <div class="modal-header">
            <h3>Export Portfolio</h3>
            <button class="modal-close">&times;</button>
          </div>
          <div class="modal-body">
            <!-- Left Panel: Export Options -->
            <div class="export-options-panel">
              <div class="export-options-group">
                <div class="export-options-group-title">Document</div>
                <div class="form-group form-group-inline">
                  <div class="form-group">
                    <label for="export-format">Format</label>
                    <select id="export-format" class="form-select">
                      <option value="pdf">PDF (.pdf)</option>
                      <option value="docx">Word (.docx)</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label for="export-language">Language</label>
                    <select id="export-language" class="form-select">
                      <option value="ko" ${this.getSavedExportLanguage() === 'ko' ? 'selected' : ''}>한국어 (Korean)</option>
                      <option value="en" ${this.getSavedExportLanguage() === 'en' ? 'selected' : ''}>English</option>
                    </select>
                  </div>
                </div>

                <div class="form-group">
                  <label for="export-theme">Theme</label>
                  <select id="export-theme" class="form-select">
                    ${themeOptions}
                  </select>
                </div>

                <div class="theme-preview-container" id="theme-preview-container">
                  ${this.buildThemePreviewCard(selectedTheme)}
                </div>
              </div>

              <!-- Advanced Options Section -->
              <div class="advanced-options-section">
                <button type="button" class="advanced-toggle" id="advanced-toggle">
                  <span class="toggle-icon">&#9654;</span>
                  <span>Advanced Options</span>
                </button>

                <div class="advanced-content" id="advanced-content" style="display: none;">
                  <!-- Color Customization -->
                  <div class="option-group">
                    <h4 class="option-group-title">Colors</h4>
                    <div class="color-options-grid">
                      ${this.buildColorPicker('primary', 'Primary', selectedTheme.colors?.primary || '#3B82F6')}
                      ${this.buildColorPicker('accent', 'Accent', selectedTheme.colors?.accent || '#22C55E')}
                      ${this.buildColorPicker('text', 'Text', selectedTheme.colors?.text?.primary || '#1F2937')}
                      ${this.buildColorPicker('background', 'Background', selectedTheme.colors?.background?.section || '#F9FAFB')}
                    </div>
                  </div>

                  <!-- Typography -->
                  <div class="option-group">
                    <h4 class="option-group-title">Typography</h4>
                    <div class="button-group" id="font-size-group">
                      <button type="button" class="size-btn" data-size="small">Small</button>
                      <button type="button" class="size-btn active" data-size="medium">Medium</button>
                      <button type="button" class="size-btn" data-size="large">Large</button>
                    </div>
                  </div>

                  <!-- Page Margins -->
                  <div class="option-group">
                    <h4 class="option-group-title">Page Margins</h4>
                    <div class="button-group" id="margin-group">
                      <button type="button" class="size-btn" data-margin="compact">Compact</button>
                      <button type="button" class="size-btn active" data-margin="normal">Normal</button>
                      <button type="button" class="size-btn" data-margin="wide">Wide</button>
                    </div>
                  </div>

                  <!-- Reset Button -->
                  <button type="button" class="btn-reset-defaults" id="btn-reset-defaults">
                    &#8634; Reset to Theme Defaults
                  </button>
                </div>
              </div>

              <div class="export-options-group">
                <div class="export-options-group-title">Sections</div>
                <div class="form-group">
                  <label>Sections to Include</label>
                  <div id="section-order-container"></div>
                </div>
              </div>

              <div class="export-options-group">
                <div class="export-options-group-title">Content Options</div>
                <div class="form-group cover-letter-option">
                  <label class="checkbox-label">
                    <input type="checkbox" id="include-cover-letter" ${this.getSavedCoverLetterOption() ? 'checked' : ''}>
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-text">Include cover letter as first page</span>
                  </label>
                  <p class="form-hint">Add selected cover letter template as the first page of the exported document</p>
                </div>

                <div class="form-group personal-info-option">
                  <div class="personal-info-header">
                    <span class="checkbox-text">Personal information</span>
                    <p class="form-hint">Pick which contact fields appear on the cover page (all off by default for blind submissions)</p>
                  </div>
                  ${this.buildPersonalInfoFieldOptions()}
                </div>

                <div class="form-group page-break-option">
                  <label class="checkbox-label">
                    <input type="checkbox" id="page-break-sections" ${this.getSavedPageBreakOption() ? 'checked' : ''}>
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-text">Page break between sections</span>
                  </label>
                  <p class="form-hint">Insert a page break before each section (except the first)</p>
                </div>

                <div class="form-group compensation-option">
                  <label class="checkbox-label${this.hasCompensationData() ? '' : ' is-disabled'}">
                    <input type="checkbox" id="include-compensation"
                           ${this.getSavedCompensationOption() && this.hasCompensationData() ? 'checked' : ''}
                           ${this.hasCompensationData() ? '' : 'disabled'}>
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-text">Include compensation expectations <span class="badge badge-private">PRIVATE</span></span>
                  </label>
                  <p class="form-hint">${this.hasCompensationData()
                    ? 'Append the private compensation section. Use only for personal review or trusted negotiation drafts — never include in public submissions.'
                    : `Compensation data not loaded. <a href="?private=on" class="enable-private-link">Click here to enable private access on this admin page</a> (page will reload). Disable later via <code>?private=off</code>.`}</p>
                </div>
              </div>

              <div class="export-options-group">
                <div class="export-options-group-title">Output</div>
                <div class="form-group">
                  <label for="export-filename">Filename</label>
                  <input type="text" class="form-input" id="export-filename" value="portfolio" placeholder="Filename (without extension)">
                </div>
              </div>
            </div>

            <!-- Right Panel: Document Preview -->
            <div class="preview-panel">
              <div class="preview-panel-header">
                <span>Document Preview</span>
              </div>
              <div id="document-preview"></div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary modal-cancel">Cancel</button>
            <button class="btn btn-primary modal-export">Export</button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modal);

    const modalEl = document.getElementById('export-options-modal');
    setTimeout(() => modalEl.classList.add('active'), 10);

    // Initialize section order manager
    this.initializeSectionOrderManager(modalEl);

    // Initialize preview renderer
    this.initializePreviewRenderer(modalEl, selectedTheme);

    // Bind advanced options events
    this.bindAdvancedOptionsEvents(modalEl, selectedTheme);

    // Theme selection change handler
    const themeSelect = modalEl.querySelector('#export-theme');
    themeSelect.addEventListener('change', (e) => {
      this.updateExportThemePreview(e.target.value);
      this.updateAdvancedOptionsForTheme(modalEl, e.target.value);
      this.updateDocumentPreview();
    });

    // Page break checkbox change handler
    const pageBreakCheckbox = modalEl.querySelector('#page-break-sections');
    if (pageBreakCheckbox) {
      pageBreakCheckbox.addEventListener('change', () => {
        this.updateDocumentPreview();
      });
    }

    // Personal info per-field checkbox handlers (refresh preview)
    modalEl.querySelectorAll('.personal-info-field-input').forEach(el => {
      el.addEventListener('change', () => this.updateDocumentPreview());
    });

    // Cover letter checkbox change handler (refresh preview)
    const coverLetterCheckbox = modalEl.querySelector('#include-cover-letter');
    if (coverLetterCheckbox) {
      coverLetterCheckbox.addEventListener('change', () => {
        this.updateDocumentPreview();
      });
    }

    // Compensation checkbox change handler (refresh preview)
    const compensationCheckbox = modalEl.querySelector('#include-compensation');
    if (compensationCheckbox) {
      compensationCheckbox.addEventListener('change', () => {
        this.updateDocumentPreview();
      });
    }

    const closeModal = () => {
      // Cleanup section order manager
      if (this.sectionOrderManager) {
        this.sectionOrderManager.destroy();
        this.sectionOrderManager = null;
      }
      // Cleanup preview renderer
      if (this.previewRenderer) {
        this.previewRenderer.destroy();
        this.previewRenderer = null;
      }
      modalEl.classList.remove('active');
      setTimeout(() => modalEl.remove(), 200);
    };

    modalEl.querySelector('.modal-close').addEventListener('click', closeModal);
    modalEl.querySelector('.modal-cancel').addEventListener('click', closeModal);
    modalEl.querySelector('.modal-export').addEventListener('click', () => {
      const format = modalEl.querySelector('#export-format').value;
      const language = modalEl.querySelector('#export-language').value;
      const theme = modalEl.querySelector('#export-theme').value;
      const sections = this.sectionOrderManager
        ? this.sectionOrderManager.getOrderedSections()
        : ['expertise', 'manager', 'projects', 'career', 'education', 'testimonials'];
      const filename = modalEl.querySelector('#export-filename').value || 'portfolio';
      const includeCoverLetter = modalEl.querySelector('#include-cover-letter')?.checked || false;
      const pageBreakBetweenSections = modalEl.querySelector('#page-break-sections')?.checked || false;
      const includeCompensation = (modalEl.querySelector('#include-compensation')?.checked || false) && this.hasCompensationData();
      const personalInfoFields = Array.from(
        modalEl.querySelectorAll('.personal-info-field-input:checked')
      ).map(el => el.dataset.fieldId);

      // Save preferences
      this.saveExportTheme(theme);
      this.saveExportLanguage(language);
      this.saveCoverLetterOption(includeCoverLetter);
      this.savePageBreakOption(pageBreakBetweenSections);
      this.saveCompensationOption(includeCompensation);
      this.savePersonalInfoFields(personalInfoFields);

      closeModal();

      const options = this.buildExportOptions(format, {
        language,
        theme,
        themeOverrides: this.buildExportOverrides(),
        sections,
        filename,
        includeCoverLetter,
        includeCompensation,
        personalInfoFields,
        pageBreakBetweenSections
      });

      if (format === 'pdf') {
        this.exportPDF(options);
      } else {
        this.exportDOCX(options);
      }
    });
  }

  /**
   * Initialize section order manager
   * @param {HTMLElement} modalEl - Modal element
   */
  initializeSectionOrderManager(modalEl) {
    const container = modalEl.querySelector('#section-order-container');
    if (!container || !window.SectionOrderManager) {
      return;
    }

    this.sectionOrderManager = new window.SectionOrderManager(container, (orderedSections) => {
      this.updateDocumentPreview();
    });
  }

  /**
   * Initialize document preview renderer
   * @param {HTMLElement} modalEl - Modal element
   * @param {Object} theme - Initial theme object
   */
  initializePreviewRenderer(modalEl, theme) {
    const previewContainer = modalEl.querySelector('#document-preview');
    if (!previewContainer || !window.DocumentPreviewRenderer) {
      return;
    }

    this.previewRenderer = new window.DocumentPreviewRenderer(previewContainer);
    this.updateDocumentPreview();
  }

  /**
   * Update document preview with current settings
   */
  updateDocumentPreview() {
    if (!this.previewRenderer) return;

    const modalEl = document.getElementById('export-options-modal');
    if (!modalEl) return;

    const themeId = modalEl.querySelector('#export-theme').value;
    const baseTheme = window.StyleManager ? window.StyleManager.getTheme(themeId) : null;

    if (!baseTheme) return;

    const mergedTheme = this.getMergedThemeForPreview(baseTheme);
    const sections = this.sectionOrderManager
      ? this.sectionOrderManager.getOrderedSections()
      : ['expertise', 'projects', 'manager', 'career', 'testimonials'];
    const pageBreakBetweenSections = modalEl.querySelector('#page-break-sections')?.checked || false;
    const includeCompensation = (modalEl.querySelector('#include-compensation')?.checked || false) && this.hasCompensationData();
    const previewSections = includeCompensation ? [...sections, 'compensation'] : sections;

    this.previewRenderer.update(this.data, mergedTheme, previewSections, { pageBreakBetweenSections });
  }

  /**
   * Get merged theme with current overrides for preview
   * @param {Object} baseTheme - Base theme object
   * @returns {Object} Merged theme object
   */
  getMergedThemeForPreview(baseTheme) {
    const overrides = this.buildExportOverrides();

    if (!overrides || Object.keys(overrides).length === 0) {
      return baseTheme;
    }

    // Deep merge baseTheme with overrides
    return this.mergeDeep({}, baseTheme, overrides);
  }

  /**
   * Deep merge helper for themes
   * @param {Object} target - Target object
   * @param  {...Object} sources - Source objects
   * @returns {Object} Merged object
   */
  mergeDeep(target, ...sources) {
    if (!sources.length) return target;
    const source = sources.shift();

    if (this.isObject(target) && this.isObject(source)) {
      for (const key in source) {
        if (this.isObject(source[key])) {
          if (!target[key]) Object.assign(target, { [key]: {} });
          this.mergeDeep(target[key], source[key]);
        } else {
          Object.assign(target, { [key]: source[key] });
        }
      }
    }

    return this.mergeDeep(target, ...sources);
  }

  /**
   * Check if value is a plain object
   * @param {*} item - Value to check
   * @returns {boolean} True if plain object
   */
  isObject(item) {
    return item && typeof item === 'object' && !Array.isArray(item);
  }

  /**
   * Build color picker HTML
   * @param {string} id - Color picker ID
   * @param {string} label - Display label
   * @param {string} defaultValue - Default hex color
   * @returns {string} HTML string
   */
  buildColorPicker(id, label, defaultValue) {
    return `
      <div class="color-picker-group">
        <label class="color-label">${label}</label>
        <div class="color-input-wrapper">
          <input type="color"
                 id="color-${id}"
                 class="color-input"
                 value="${defaultValue}"
                 data-default="${defaultValue}">
          <input type="text"
                 id="color-${id}-hex"
                 class="hex-input"
                 value="${defaultValue}"
                 pattern="^#[0-9A-Fa-f]{6}$">
        </div>
        <button type="button" class="btn-reset-color" data-color-id="${id}" title="Reset to theme default">
          &#8634;
        </button>
      </div>
    `;
  }

  /**
   * Bind advanced options event handlers
   * @param {HTMLElement} modalEl - Modal element
   * @param {Object} theme - Current theme object
   */
  bindAdvancedOptionsEvents(modalEl, theme) {
    // Toggle advanced options
    const toggleBtn = modalEl.querySelector('#advanced-toggle');
    const content = modalEl.querySelector('#advanced-content');

    toggleBtn.addEventListener('click', () => {
      const isExpanded = content.style.display !== 'none';
      content.style.display = isExpanded ? 'none' : 'block';
      toggleBtn.classList.toggle('expanded', !isExpanded);
      toggleBtn.querySelector('.toggle-icon').innerHTML = isExpanded ? '&#9654;' : '&#9660;';
    });

    // Color picker handlers
    ['primary', 'accent', 'text', 'background'].forEach(colorId => {
      const colorInput = modalEl.querySelector(`#color-${colorId}`);
      const hexInput = modalEl.querySelector(`#color-${colorId}-hex`);
      const resetBtn = modalEl.querySelector(`.btn-reset-color[data-color-id="${colorId}"]`);

      colorInput.addEventListener('input', (e) => {
        hexInput.value = e.target.value;
        this.setColorOverride(colorId, e.target.value);
        this.updateThemePreviewWithOverrides(modalEl);
      });

      hexInput.addEventListener('change', (e) => {
        const value = e.target.value;
        if (/^#[0-9A-Fa-f]{6}$/i.test(value)) {
          colorInput.value = value;
          this.setColorOverride(colorId, value);
          this.updateThemePreviewWithOverrides(modalEl);
        } else {
          e.target.value = colorInput.value;
        }
      });

      resetBtn.addEventListener('click', () => {
        const defaultValue = colorInput.dataset.default;
        colorInput.value = defaultValue;
        hexInput.value = defaultValue;
        this.removeColorOverride(colorId);
        this.updateThemePreviewWithOverrides(modalEl);
      });
    });

    // Font size handlers
    const fontSizeBtns = modalEl.querySelectorAll('#font-size-group .size-btn');
    fontSizeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        fontSizeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.setFontSizeOverride(btn.dataset.size);
        this.updateThemePreviewWithOverrides(modalEl);
      });
    });

    // Margin handlers
    const marginBtns = modalEl.querySelectorAll('#margin-group .size-btn');
    marginBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        marginBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.setMarginOverride(btn.dataset.margin);
        this.updateThemePreviewWithOverrides(modalEl);
      });
    });

    // Reset to defaults handler
    modalEl.querySelector('#btn-reset-defaults').addEventListener('click', () => {
      this.resetToThemeDefaults(modalEl);
    });
  }

  /**
   * Set color override
   * @param {string} colorId - Color identifier
   * @param {string} value - Hex color value
   */
  setColorOverride(colorId, value) {
    const colorMapping = {
      'primary': { path: 'primary' },
      'accent': { path: 'accent' },
      'text': { path: 'text', nested: 'primary' },
      'background': { path: 'background', nested: 'section' }
    };

    const mapping = colorMapping[colorId];
    if (!mapping) return;

    if (mapping.nested) {
      if (!this.customOverrides.colors[mapping.path]) {
        this.customOverrides.colors[mapping.path] = {};
      }
      this.customOverrides.colors[mapping.path][mapping.nested] = value;
    } else {
      this.customOverrides.colors[mapping.path] = value;
    }
  }

  /**
   * Remove color override
   * @param {string} colorId - Color identifier
   */
  removeColorOverride(colorId) {
    const colorMapping = {
      'primary': { path: 'primary' },
      'accent': { path: 'accent' },
      'text': { path: 'text', nested: 'primary' },
      'background': { path: 'background', nested: 'section' }
    };

    const mapping = colorMapping[colorId];
    if (!mapping) return;

    if (mapping.nested) {
      if (this.customOverrides.colors[mapping.path]) {
        delete this.customOverrides.colors[mapping.path][mapping.nested];
        if (Object.keys(this.customOverrides.colors[mapping.path]).length === 0) {
          delete this.customOverrides.colors[mapping.path];
        }
      }
    } else {
      delete this.customOverrides.colors[mapping.path];
    }
  }

  /**
   * Set font size override
   * @param {string} size - Size preset (small, medium, large)
   */
  setFontSizeOverride(size) {
    const multipliers = {
      small: 0.85,
      medium: 1.0,
      large: 1.15
    };

    if (size === 'medium') {
      delete this.customOverrides.typography.sizeMultiplier;
    } else {
      this.customOverrides.typography.sizeMultiplier = multipliers[size];
    }
  }

  /**
   * Set margin override
   * @param {string} preset - Margin preset (compact, normal, wide)
   */
  setMarginOverride(preset) {
    const presets = {
      compact: {
        marginTop: 40,
        marginRight: 30,
        marginBottom: 40,
        marginLeft: 30
      },
      normal: null, // Use theme defaults
      wide: {
        marginTop: 80,
        marginRight: 60,
        marginBottom: 80,
        marginLeft: 60
      }
    };

    if (preset === 'normal') {
      delete this.customOverrides.spacing.page;
    } else {
      this.customOverrides.spacing.page = presets[preset];
    }
  }

  /**
   * Reset all overrides to theme defaults
   * @param {HTMLElement} modalEl - Modal element
   */
  resetToThemeDefaults(modalEl) {
    const themeId = modalEl.querySelector('#export-theme').value;
    const themes = this.getAvailableThemes();
    const theme = themes.find(t => t.id === themeId);

    // Reset overrides
    this.customOverrides = {
      colors: {},
      typography: {},
      spacing: {}
    };

    // Reset color inputs
    ['primary', 'accent', 'text', 'background'].forEach(colorId => {
      const colorInput = modalEl.querySelector(`#color-${colorId}`);
      const hexInput = modalEl.querySelector(`#color-${colorId}-hex`);
      const defaultValue = colorInput.dataset.default;
      colorInput.value = defaultValue;
      hexInput.value = defaultValue;
    });

    // Reset font size to medium
    modalEl.querySelectorAll('#font-size-group .size-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.size === 'medium');
    });

    // Reset margins to normal
    modalEl.querySelectorAll('#margin-group .size-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.margin === 'normal');
    });

    // Update preview
    this.updateThemePreviewWithOverrides(modalEl);
  }

  /**
   * Update advanced options when theme changes
   * @param {HTMLElement} modalEl - Modal element
   * @param {string} themeId - New theme ID
   */
  updateAdvancedOptionsForTheme(modalEl, themeId) {
    const themes = this.getAvailableThemes();
    const theme = themes.find(t => t.id === themeId);
    if (!theme) return;

    // Reset overrides
    this.customOverrides = {
      colors: {},
      typography: {},
      spacing: {}
    };

    // Update color picker defaults
    const colorDefaults = {
      primary: theme.colors?.primary || '#3B82F6',
      accent: theme.colors?.accent || '#22C55E',
      text: theme.colors?.text?.primary || '#1F2937',
      background: theme.colors?.background?.section || '#F9FAFB'
    };

    Object.entries(colorDefaults).forEach(([colorId, value]) => {
      const colorInput = modalEl.querySelector(`#color-${colorId}`);
      const hexInput = modalEl.querySelector(`#color-${colorId}-hex`);
      if (colorInput && hexInput) {
        colorInput.value = value;
        colorInput.dataset.default = value;
        hexInput.value = value;
      }
    });

    // Reset buttons to defaults
    modalEl.querySelectorAll('#font-size-group .size-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.size === 'medium');
    });
    modalEl.querySelectorAll('#margin-group .size-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.margin === 'normal');
    });
  }

  /**
   * Update theme preview with current overrides
   * @param {HTMLElement} modalEl - Modal element
   */
  updateThemePreviewWithOverrides(modalEl) {
    const themeId = modalEl.querySelector('#export-theme').value;
    const themes = this.getAvailableThemes();
    const baseTheme = themes.find(t => t.id === themeId);
    if (!baseTheme) return;

    const previewContainer = modalEl.querySelector('#theme-preview-container');
    const themeName = previewContainer.querySelector('.theme-name');

    // Check if customized
    const hasOverrides = Object.keys(this.customOverrides.colors).length > 0 ||
                         Object.keys(this.customOverrides.typography).length > 0 ||
                         Object.keys(this.customOverrides.spacing).length > 0;

    // Update customized indicator
    let indicator = themeName.querySelector('.customized-indicator');
    if (hasOverrides && !indicator) {
      indicator = document.createElement('span');
      indicator.className = 'customized-indicator';
      indicator.textContent = ' (Customized)';
      themeName.appendChild(indicator);
    } else if (!hasOverrides && indicator) {
      indicator.remove();
    }

    // Update color dots with overridden values
    const colorDots = previewContainer.querySelectorAll('.color-dot');
    const colors = [
      this.customOverrides.colors.primary || baseTheme.colors?.primary,
      this.customOverrides.colors.secondary || baseTheme.colors?.secondary,
      this.customOverrides.colors.accent || baseTheme.colors?.accent,
      this.customOverrides.colors.text?.primary || baseTheme.colors?.text?.primary,
      this.customOverrides.colors.background?.section || baseTheme.colors?.background?.page
    ];

    colorDots.forEach((dot, i) => {
      if (colors[i]) dot.style.background = colors[i];
    });

    // Update swatch header
    const swatchHeader = previewContainer.querySelector('.swatch-header');
    if (swatchHeader && (this.customOverrides.colors.primary || baseTheme.colors?.primary)) {
      swatchHeader.style.background = this.customOverrides.colors.primary || baseTheme.colors?.primary;
    }

    // Update document preview
    this.updateDocumentPreview();
  }

  /**
   * Build export overrides object
   * @returns {Object|null} Theme overrides or null if none
   */
  buildExportOverrides() {
    const hasOverrides = Object.keys(this.customOverrides.colors).length > 0 ||
                         Object.keys(this.customOverrides.typography).length > 0 ||
                         Object.keys(this.customOverrides.spacing).length > 0;

    if (!hasOverrides) return null;

    return JSON.parse(JSON.stringify(this.customOverrides));
  }

  /**
   * Get saved cover letter option from localStorage
   * @returns {boolean} Whether cover letter is included
   */
  getSavedCoverLetterOption() {
    return localStorage.getItem('export-include-cover-letter') === 'true';
  }

  /**
   * Save cover letter option to localStorage
   * @param {boolean} enabled - Whether cover letter is included
   */
  saveCoverLetterOption(enabled) {
    localStorage.setItem('export-include-cover-letter', enabled.toString());
  }

  /**
   * Whether compensation data is available in the current session.
   * Compensation lives in data/private/ and is only loaded when the
   * portfolio's private access token is set.
   * @returns {boolean}
   */
  hasCompensationData() {
    return !!(window.PortfolioData && window.PortfolioData.compensation);
  }

  /**
   * Get saved compensation option from localStorage. Defaults to false so
   * that the private section is never accidentally included.
   * @returns {boolean}
   */
  getSavedCompensationOption() {
    return localStorage.getItem('export-include-compensation') === 'true';
  }

  /**
   * Save compensation option to localStorage.
   * @param {boolean} enabled
   */
  saveCompensationOption(enabled) {
    localStorage.setItem('export-include-compensation', enabled ? 'true' : 'false');
  }

  /**
   * Get saved page break option from localStorage
   * @returns {boolean} Whether page breaks are enabled
   */
  getSavedPageBreakOption() {
    return localStorage.getItem('export-page-break-sections') === 'true';
  }

  /**
   * Save page break option to localStorage
   * @param {boolean} enabled - Whether page breaks are enabled
   */
  savePageBreakOption(enabled) {
    localStorage.setItem('export-page-break-sections', enabled ? 'true' : 'false');
  }

  /**
   * Get the list of personal-info field IDs the user has chosen to include
   * on the export cover page. Returns [] when none are enabled (default).
   * @returns {string[]}
   */
  getSavedPersonalInfoFields() {
    try {
      const raw = localStorage.getItem('export-personal-info-fields');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  /**
   * Save the list of personal-info field IDs to localStorage.
   * @param {string[]} fieldIds
   */
  savePersonalInfoFields(fieldIds) {
    localStorage.setItem('export-personal-info-fields', JSON.stringify(fieldIds || []));
  }
}

/**
 * Render a full-panel error state. Used when the app cannot start, so the
 * user sees the reason instead of a blank admin page.
 * @param {string} title - Short headline
 * @param {string} detail - Explanation shown below the headline
 */
function renderAdminErrorState(title, detail) {
  const preview = document.getElementById('preview-panel-main');
  if (preview) {
    // Built with DOM nodes rather than innerHTML: `detail` can carry an
    // arbitrary error message that must never be parsed as markup.
    const box = document.createElement('div');
    box.className = 'editor-empty admin-error-state';

    const heading = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = title;
    heading.appendChild(strong);

    const body = document.createElement('p');
    body.textContent = detail;

    box.appendChild(heading);
    box.appendChild(body);

    preview.innerHTML = '';
    preview.appendChild(box);
  }

  const list = document.getElementById('list-panel');
  if (list) list.innerHTML = '<div class="item-list-empty"><p>No data</p></div>';
}

// Global error handler. Reuses the app's toast UI instead of alert() so a
// cascading failure cannot lock the page behind a stack of modal dialogs.
// Repeats of the same message are suppressed for a short window.
const recentErrorMessages = new Map();
const ERROR_REPEAT_WINDOW_MS = 5000;

window.onerror = function(msg, url, lineNo, columnNo, error) {
  console.error('Global error:', msg, 'at', url, lineNo, columnNo);

  const key = String(msg);
  const now = Date.now();
  const lastShown = recentErrorMessages.get(key);
  if (lastShown === undefined || now - lastShown > ERROR_REPEAT_WINDOW_MS) {
    recentErrorMessages.set(key, now);
    if (window.adminApp && typeof window.adminApp.showToast === 'function') {
      window.adminApp.showToast('JavaScript error: ' + key, 'error');
    }
  }
  return false;
};

// Initialize when DOM is ready AND portfolio data has finished loading.
// data.js is an async IIFE that fetches JSON files and dispatches
// 'portfolioDataReady' once Promise.all settles (including its catch path).
// The gate below only checks that window.PortfolioData exists: individual
// fields may be null when a fetch failed, and treating that as "not ready
// yet" would wait forever for an event that already fired.
document.addEventListener('DOMContentLoaded', () => {
  function startApp() {
    try {
      window.adminApp = new AdminApp();
    } catch (err) {
      console.error('Failed to initialize AdminApp:', err);
      renderAdminErrorState('Failed to initialize admin', err.message);
      return;
    }

    // Data files are fetched independently; a failed fetch yields null.
    // Surface that instead of rendering an empty, silent page.
    const data = window.PortfolioData || {};
    const missing = ['projects', 'career', 'expertise', 'testimonials', 'manager']
      .filter(key => !data[key]);
    if (missing.length > 0) {
      renderAdminErrorState(
        'Data load failed',
        `Could not load: ${missing.join(', ')}. Serve the site over HTTP and reload.`
      );
    }
  }

  if (window.PortfolioData) {
    startApp();
  } else {
    window.addEventListener('portfolioDataReady', startApp, { once: true });
  }
});
