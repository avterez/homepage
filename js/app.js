function filterByCategory(cat) {
    currentFilterCategory = cat;
    renderCategoriesSidebar();
    renderLinks();
    const ind = document.getElementById('filter-indicator');
    if (ind) ind.textContent = `• ${cat}`;
}

function clearCategoryFilter() {
    currentFilterCategory = null;
    categorySearchTerm = '';
    linkSearchTerm = '';

    const catSearch = document.getElementById('category-search');
    if (catSearch) catSearch.value = '';

    const linkSearch = document.getElementById('link-search-input');
    if (linkSearch) linkSearch.value = '';

    renderCategoriesSidebar();
    renderLinks();
    const ind = document.getElementById('filter-indicator');
    if (ind) ind.textContent = '';
}

function clearCategorySearch() {
    const input = document.getElementById('category-search');
    if (input) {
        input.value = '';
        categorySearchTerm = '';
        renderCategoriesSidebar();
    }
}

function clearLinkSearch() {
    const input = document.getElementById('link-search-input');
    if (input) {
        input.value = '';
        linkSearchTerm = '';
        renderLinks();
    }
}

function renameCategory(oldName) {
    const newName = prompt(`Rename "${oldName}" to:`, oldName);
    if (!newName || newName.trim() === oldName) return;
    const nn = newName.trim();
    links.forEach(l => {
        if (Array.isArray(l.categories)) {
            l.categories = l.categories.map(c => c === oldName ? nn : c);
        }
    });
    if (currentFilterCategory === oldName) currentFilterCategory = nn;
    saveLinks();
    renderCategoriesSidebar();
    renderLinks();
}

function deleteCategory(name) {
    if (!confirm(`Remove category "${name}" from all links?`)) return;
    links.forEach(l => {
        if (Array.isArray(l.categories)) l.categories = l.categories.filter(c => c !== name);
    });
    if (currentFilterCategory === name) currentFilterCategory = null;
    saveLinks();
    renderCategoriesSidebar();
    renderLinks();
}


function deleteLink(id) {
    const cardsBefore = document.querySelectorAll('#links-grid .link-card');
    let deletedIndex = -1;

    for (let i = 0; i < cardsBefore.length; i++) {
        if (Number(cardsBefore[i].dataset.id) === id) {
            deletedIndex = i;
            break;
        }
    }

    if (!confirm("Delete this link?")) return;

    links = links.filter(link => link.id !== id);
    saveLinks();
    renderLinks();
    renderCategoriesSidebar();

    const remainingCards = document.querySelectorAll('#links-grid .link-card');
    let focusIndex = -1;

    if (remainingCards.length === 0) {
        keyboardFocusedIndex = -1;
    } else {
        focusIndex = deletedIndex;
        if (focusIndex >= remainingCards.length) focusIndex = remainingCards.length - 1;
        if (focusIndex < 0) focusIndex = 0;

        keyboardFocusedIndex = focusIndex;
        applyLinkCardKeyboardFocus();
    }

    const linkSearch = document.getElementById('link-search-input');
    if (linkSearch) {
        linkSearch.focus();
        // focus() can clear highlight; re-apply after a short delay
        if (focusIndex !== -1 && remainingCards.length > 0) {
            setTimeout(() => {
                keyboardFocusedIndex = focusIndex;
                applyLinkCardKeyboardFocus();
            }, 50);
        }
    }
}



function moveCurrentEditLink(toEnd) {
    if (!currentEditId || isManualSortLocked()) return;
    const index = links.findIndex(l => l.id == currentEditId);
    if (index < 0) return;
    if (!toEnd && index === 0) return;
    if (toEnd && index >= links.length - 1) return;
    const [item] = links.splice(index, 1);
    if (toEnd) links.push(item);
    else links.unshift(item);
    saveLinks();
    renderLinks();
}

function moveLinkToTop() {
    moveCurrentEditLink(false);
}

function moveLinkToBottom() {
    moveCurrentEditLink(true);
}

function updateSortModeUI() {
    const sortDefaultBtn = document.getElementById('sort-default');
    const sortTallyBtn = document.getElementById('sort-tally');
    const sortAbcBtn = document.getElementById('sort-abc');
    const sortDateBtn = document.getElementById('sort-date');
    const sortNote = document.getElementById('sort-note');
    const dragReorderText = document.getElementById('drag-reorder-text');

    [sortDefaultBtn, sortTallyBtn, sortAbcBtn, sortDateBtn].forEach(btn => {
        if (btn) btn.classList.remove('is-active');
    });
    if (sortMode === 'tally' && sortTallyBtn) sortTallyBtn.classList.add('is-active');
    else if (sortMode === 'abc' && sortAbcBtn) sortAbcBtn.classList.add('is-active');
    else if (sortMode === 'date' && sortDateBtn) sortDateBtn.classList.add('is-active');
    else if (sortDefaultBtn) sortDefaultBtn.classList.add('is-active');

    if (sortNote) {
        sortNote.classList.add('is-hidden');
        sortNote.textContent = getManualSortLockMessage();
    }

    if (dragReorderText) {
        if (sortMode === 'default') {
            dragReorderText.textContent = 'Drag reorder enabled';
            dragReorderText.classList.remove('is-hidden');
        } else {
            dragReorderText.textContent = '';
            dragReorderText.classList.add('is-hidden');
        }
    }
    updatePerspectiveLabel();
}

function setSortMode(mode) {
    const allowed = ['default', 'tally', 'abc', 'date'];
    sortMode = allowed.includes(mode) ? mode : 'default';
    try {
        localStorage.setItem('startpage_sort_mode', sortMode);
    } catch (e) {
        console.error('Error saving sort mode', e);
    }
    updateSortModeUI();
    renderLinks();
}

/** Syncs Full / Compact toggle button active state to `viewMode`. */
function updateViewModeUI() {
    const viewFullBtn = document.getElementById('view-full');
    const viewCompactBtn = document.getElementById('view-compact');
    if (!viewFullBtn || !viewCompactBtn) return;

    viewFullBtn.classList.remove('is-active');
    viewCompactBtn.classList.remove('is-active');

    if (viewMode === 'compact') {
        viewCompactBtn.classList.add('is-active');
    } else {
        viewFullBtn.classList.add('is-active');
    }
    updatePerspectiveLabel();
}

function getViewModeLabel() {
    return viewMode === 'compact' ? 'Compact' : 'Full';
}

function updatePerspectiveLabel() {
    const el = document.getElementById('perspective-value');
    if (!el) return;
    const buttonId = sortMode === 'tally' ? 'sort-tally'
        : sortMode === 'abc' ? 'sort-abc'
        : sortMode === 'date' ? 'sort-date'
        : 'sort-default';
    const button = document.getElementById(buttonId);
    const fromButton = button && button.textContent.trim();
    const sortLabel = fromButton
        || ((typeof getSortModeLabel === 'function') ? getSortModeLabel() : 'My Order');
    const viewLabel = getViewModeLabel();
    el.textContent = sortLabel + ' / ' + viewLabel;
}

function setViewMode(mode) {
    viewMode = (mode === 'compact') ? 'compact' : 'full';
    try {
        localStorage.setItem('startpage_view_mode', viewMode);
    } catch (e) {
        console.error('Error saving view mode', e);
    }
    updateViewModeUI();
    renderLinks();
}

function reorderLinks(draggedId, targetId) {
    // Drop during derived sort → switch to Default so manual order sticks
    if (isManualSortLocked()) {
        sortMode = 'default';
        try {
            localStorage.setItem('startpage_sort_mode', sortMode);
        } catch (e) {
            console.error('Error saving sort mode', e);
        }
        updateSortModeUI();
    }

    const draggedIndex = links.findIndex(l => l.id === draggedId);
    const targetIndex = links.findIndex(l => l.id === targetId);
    if (draggedIndex === -1 || targetIndex === -1) return;
    
    const [movedItem] = links.splice(draggedIndex, 1);
    links.splice(targetIndex, 0, movedItem);
    
    saveLinks();
    renderLinks();
    renderCategoriesSidebar();
    scrollToLinkCard(movedItem.id);
}

function scrollToLinkCard(linkId) {
    if (linkId == null) return;
    const id = String(linkId);
    requestAnimationFrame(() => {
        const cards = document.querySelectorAll('#links-grid .link-card');
        for (let i = 0; i < cards.length; i++) {
            if (String(cards[i].dataset.id) === id) {
                cards[i].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                return;
            }
        }
    });
}



function isInTextField(el) {
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA';
}

/** Trimmed ticker, uppercased so "aapl" opens AAPL. */
function normalizeFinanceTicker(value) {
    return String(value || '').trim().toUpperCase();
}

function finvizUrl(ticker) {
    var symbol = String(ticker).replace(/\./g, '-');
    return 'https://finviz.com/stock?t=' + encodeURIComponent(symbol);
}

function yahooFinanceUrl(ticker) {
    return 'https://finance.yahoo.com/quote/' + encodeURIComponent(ticker);
}

function googleStockUrl(ticker) {
    var query = 'For stock ticker symbol ' + ticker + ': 12 sections; (1) Provide me with the current Market Summary, including the Market Summary Chart and metrics. (2) Provide me with latest news. (3) When the next earnings report is. (4) what are the earnings expectations. (5) provide me with the Bull outlook. (6) Provide me with the Bear outlook. (7) Falsifiers only: the pre-earnings numbers that kill the bull case and the numbers that kill the bear case, measured against company guidance versus the Street whisper. No restatement of sections 5 or 6. (8) Put in a table the JPMorgan, Goldman, DB, Barclays, and Morgan Stanley Price targets. (9) Provide insight on Institutional Ownership & Sector Positioning, and, the 13F Filing Allocations and the ETF Sector Rebalancing Vectors. (10) Insider Activity & Management Sentiments including the Form 4 Open-Market Transactions and Executive Compensation Triggers. (11) Segment and Industry news and trend. (12) Competitors news';
    return 'https://www.google.com/search?udm=50&q=' + encodeURIComponent(query);
}

/** Enter or the row's button opens urlFor(value) in a new tab and closes Search. */
function bindSearchLaunchForm(formId, inputId, readValue, urlFor) {
    const form = document.getElementById(formId);
    if (!form || form.dataset.launchBound === '1') return;
    form.dataset.launchBound = '1';
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        const input = document.getElementById(inputId);
        const value = readValue(input ? input.value : '');
        if (!value) return;
        openExternalUrl(urlFor(value));
        closeSearchModal();
        if (input) input.value = '';
    });
}

function setupSearchModalForm() {
    bindSearchLaunchForm(
        'search-modal-form',
        'search-modal-input',
        function (value) { return String(value || '').trim(); },
        function (query) { return 'https://www.google.com/search?q=' + encodeURIComponent(query); }
    );
    var tickerForm = document.getElementById('ticker-lookup-form');
    if (!tickerForm || tickerForm.dataset.launchBound === '1') return;
    tickerForm.dataset.launchBound = '1';
    tickerForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = document.getElementById('ticker-lookup-input');
        var ticker = normalizeFinanceTicker(input ? input.value : '');
        if (!ticker) return;
        if (typeof rememberTickerLookup === 'function') rememberTickerLookup(ticker);
        var which = (e.submitter && e.submitter.value) || (typeof readDefaultTickerLookup === 'function' ? readDefaultTickerLookup() : 'yahoo');
        launchTickerLookup(which);
    });
    var tickerInput = document.getElementById('ticker-lookup-input');
    if (tickerInput && tickerInput.dataset.enterBound !== '1') {
        tickerInput.dataset.enterBound = '1';
        tickerInput.addEventListener('keydown', function (e) {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            launchTickerLookup(typeof readDefaultTickerLookup === 'function' ? readDefaultTickerLookup() : 'yahoo');
        });
    }
    if (typeof bindTickerDefaultLookup === 'function') bindTickerDefaultLookup();
}

function launchTickerLookup(which) {
    var input = document.getElementById('ticker-lookup-input');
    var ticker = normalizeFinanceTicker(input ? input.value : '');
    if (!ticker) return;
    if (typeof rememberTickerLookup === 'function') rememberTickerLookup(ticker);
    var choice = which === 'finviz' || which === 'google' ? which : 'yahoo';
    var url = yahooFinanceUrl(ticker);
    if (choice === 'finviz') url = finvizUrl(ticker);
    else if (choice === 'google') url = googleStockUrl(ticker);
    openExternalUrl(url);
}

/** Lazy-load js/debug.js the first time Debug is opened. */
var __debugScriptPromise = null;
var __debugToggleQueued = false;

function ensureDebugLoaded() {
    if (typeof window.__debugModuleLoaded !== 'undefined' && window.__debugModuleLoaded) {
        return Promise.resolve();
    }
    if (typeof toggleDebugPanel === 'function' && toggleDebugPanel !== requestDebugToggle) {
        window.__debugModuleLoaded = true;
        return Promise.resolve();
    }
    if (__debugScriptPromise) return __debugScriptPromise;

    __debugScriptPromise = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = 'js/debug.js?v=pr105-founders-modal';
        s.onload = function () {
            window.__debugModuleLoaded = true;
            resolve();
        };
        s.onerror = function () {
            __debugScriptPromise = null;
            reject(new Error('Failed to load js/debug.js'));
        };
        document.head.appendChild(s);
    });
    return __debugScriptPromise;
}

function requestDebugToggle() {
    if (window.__debugModuleLoaded && typeof toggleDebugPanel === 'function'
        && toggleDebugPanel !== requestDebugToggle) {
        toggleDebugPanel();
        return;
    }
    if (__debugToggleQueued) return;
    __debugToggleQueued = true;
    ensureDebugLoaded().then(function () {
        __debugToggleQueued = false;
        toggleDebugPanel();
    }).catch(function (err) {
        __debugToggleQueued = false;
        console.error(err);
    });
}

function requestDebugSet(open) {
    ensureDebugLoaded().then(function () {
        if (typeof setDebugPanelOpen === 'function') setDebugPanelOpen(!!open);
    }).catch(function (err) {
        console.error(err);
    });
}

function requestDebugUpdate() {
    ensureDebugLoaded().then(function () {
        if (typeof updateDebugInfo === 'function' && updateDebugInfo !== requestDebugUpdate) {
            updateDebugInfo();
        }
    }).catch(function (err) {
        console.error(err);
    });
}

function refreshDebugIfOpen() {
    if (typeof isDebugPanelOpen !== 'function' || !isDebugPanelOpen()) return;
    if (typeof updateDebugInfo === 'function' && updateDebugInfo !== requestDebugUpdate) {
        updateDebugInfo();
    }
}

function closeFoundersModal() {
    closeUiModal('founders-modal');
}

function setupAppKeyboardShortcuts() {
    var uiModalCloseById = {
        'founders-modal': closeFoundersModal,
        'modal': closeModal,
        'settings-modal': closeSettingsModal,
        'color-theme-modal': closeColorThemeModal,
        'attribution-modal': closeAttributionModal,
        'about-modal': closeAboutModal,
        'hemisphere-modal': closeHemisphereModal,
        'other-options-modal': closeOtherOptionsModal,
        'ticker-notes-modal': closeTickerNotesModal,
        'ticker-default-modal': closeTickerDefaultModal,
        'reset-confirm-modal': cancelResetConfirm,
        'sync-modal': closeSyncModal,
        'sync-instructions-modal': closeSyncInstructionsModal,
        'github-credentials-modal': closeGitHubCredentialsModal,
        'gists-list-modal': closeGistsListModal,
        'search-modal': closeSearchModal,
        'url-suggest-modal': closeUrlSuggestModal,
        'category-info-modal': closeCategoryInfoModal,
        'position-info-modal': closePositionInfoModal,
        'tally-info-modal': closeTallyInfoModal
    };

    Object.keys(uiModalCloseById).forEach(function (id) {
        if (!isUiModalId(id)) console.warn('[Esc] close handler for unknown modal id:', id);
    });
    UI_MODAL_IDS.forEach(function (id) {
        if (typeof uiModalCloseById[id] !== 'function') {
            console.warn('[Esc] missing close handler for UI_MODAL_IDS entry:', id);
        }
    });

    function closeTopUiModal() {
        for (var i = 0; i < UI_MODAL_IDS.length; i++) {
            var id = UI_MODAL_IDS[i];
            if (!isUiModalOpen(id)) continue;
            var closeFn = uiModalCloseById[id];
            if (typeof closeFn === 'function') closeFn();
            return true;
        }
        return false;
    }

    document.addEventListener('keydown', e => {
        const modalOpen = isAnyUiModalOpen();
        const activeEl = document.activeElement;
        const targetEl = e.target;
        const inLinkSearch = !!(targetEl && targetEl.id === 'link-search-input');
        const linkCards = () => document.querySelectorAll('#links-grid .link-card');

        if (e.key === 'Escape') {
            closeTopUiModal();
            return;
        }

        // "/" → Google Search (page or link search; not other text fields)
        if (e.key === '/' && !e.ctrlKey && !e.metaKey) {
            if (!isInTextField(targetEl)) {
                e.preventDefault();
                openSearchModal();
                return;
            }
            if (inLinkSearch && linkCards().length > 0) {
                e.preventDefault();
                openSearchModal();
                return;
            }
        }

        if (modalOpen) return;

        if (e.key === '+') {
            if (activeEl && activeEl.tagName === 'BODY') {
                e.preventDefault();
                openAddModal();
                return;
            }
            if (inLinkSearch && keyboardFocusedIndex !== -1) {
                e.preventDefault();
                openAddModal();
                return;
            }
        }

        if (e.key === '*') {
            if (activeEl && activeEl.tagName === 'BODY') {
                e.preventDefault();
                if (keyboardFocusedIndex !== -1) {
                    keyboardFocusedIndex = -1;
                    clearLinkCardKeyboardFocus();
                }
                const linkSearch = document.getElementById('link-search-input');
                if (linkSearch) {
                    linkSearch.focus();
                    linkSearch.select();
                    linkSearch.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
                return;
            }
            if (inLinkSearch && keyboardFocusedIndex !== -1) {
                e.preventDefault();
                avt_ScrollToTop();
                return;
            }
        }

        if (e.key === '-') {
            if (keyboardFocusedIndex !== -1 || !inLinkSearch) {
                e.preventDefault();
                avt_ScrollToTop();
                clearCategoryFilter();
                keyboardFocusedIndex = -1;
                const linkSearch = document.getElementById('link-search-input');
                if (linkSearch) linkSearch.focus();
            }
        }
    });
}



function getDevicePixelRatio() {
    const dpr = Number(window.devicePixelRatio);
    return (isFinite(dpr) && dpr > 0) ? dpr : 1;
}

/** Viewport width used for every size breakpoint: window.innerWidth. */
function getLayoutWidth() {
    return Number(window.innerWidth) || 0;
}

function updateWidthBasedLayout() {
    if (typeof updateSettingsMobileInfo === 'function') {
        updateSettingsMobileInfo();
    }
    if (typeof updateMenuLabelsVisibility === 'function') {
        updateMenuLabelsVisibility();
    }
    if (typeof updateDatetimeVisibility === 'function') {
        updateDatetimeVisibility();
    }
    if (typeof updateListControlsLayout === 'function') {
        updateListControlsLayout();
    }
    updateSettingsHintsLayout();
    updatePageTitleSize();
    positionBackupMenu();
}

function bindLayoutWidthListeners() {
    window.addEventListener('resize', updateWidthBasedLayout);
}

/** Width threshold that grows with font scale: base / (1 - p), p = (fontScale - 100) / 100. */
function getFontAwareWidthThreshold(basePx) {
    const scale = currentFontScale || 100;
    const p = (scale - 100) / 100;
    const denom = 1 - p;
    if (!isFinite(denom) || denom <= 0) return 2000;
    return basePx / denom;
}

/** Header label collapse threshold: 1300 / (1 - p), p = (fontScale - 100) / 100. */
function getMenuCollapseThreshold() {
    let threshold = getFontAwareWidthThreshold(1300);
    threshold = Math.max(900, Math.min(threshold, 2000));
    return threshold;
}

function updateMenuLabelsVisibility() {
    const threshold = getMenuCollapseThreshold();
    const isNarrow = getLayoutWidth() < threshold;

    document.querySelectorAll('.menu-text-label').forEach(label => {
        if (isNarrow) {
            label.classList.add('is-hidden');
        } else {
            label.classList.remove('is-hidden');
        }
    });

    const actions = document.querySelector('.app-header__actions');
    const tightHeader = getLayoutWidth() <= 450;
    if (actions) {
        actions.classList.toggle('is-collapsed', isNarrow);
        actions.classList.toggle('is-tight-gap', tightHeader);
    }
    const logo = document.getElementById('header-logo');
    if (logo) logo.classList.toggle('is-button-size', tightHeader);
}

/** Visual rem size for the rocket title: 0.85 at 450px, 1.5 at 768px+. */
function getPageTitleVisualRem() {
    const minW = 450;
    const maxW = 768;
    const minRem = 0.85;
    const maxRem = 1.5;
    const t = (getLayoutWidth() - minW) / (maxW - minW);
    const clamped = Math.max(0, Math.min(1, t));
    return minRem + clamped * (maxRem - minRem);
}

/** Scale the 1.5rem title down (never up) so text stays sharp. */
function updatePageTitleSize() {
    const title = document.getElementById('page-title');
    if (!title) return;
    const baseRem = 1.5;
    const scale = getPageTitleVisualRem() / baseRem;
    title.style.transformOrigin = 'left center';
    if (scale >= 0.999) {
        title.style.transform = '';
        title.style.marginRight = '';
        return;
    }
    title.style.transform = 'scale(' + scale + ')';
    title.style.marginRight = '';
    const layoutW = title.offsetWidth;
    title.style.marginRight = ((scale - 1) * layoutW) + 'px';
}

function updateDatetimeVisibility() {
    const el = document.querySelector('.header-datetime');
    if (!el) return;
    const layoutWidth = getLayoutWidth();
    const mobile = typeof isMobileBrowser === 'function' && isMobileBrowser();
    if (mobile) {
        el.classList.toggle('is-shown', layoutWidth >= 775);
        el.classList.add('is-stacked');
        return;
    }
    el.classList.toggle('is-shown', layoutWidth > 870);
    el.classList.toggle('is-stacked', layoutWidth < 1050);
}

/** Shrink Settings shortcut hints when width < 475px × font scale. */
function updateSettingsHintsLayout() {
    const hints = document.querySelector('.settings-modal__hints');
    if (!hints) return;
    const scale = (currentFontScale || 100) / 100;
    const threshold = 475 * scale;
    hints.classList.toggle('is-compact', getLayoutWidth() < threshold);
}

/** Stack "Show by" / "View" when width < 580 / font scale. */
function updateListControlsLayout() {
    const controls = document.getElementById('list-controls');
    if (!controls) return;

    const scale = (currentFontScale || 100) / 100;
    const threshold = 580 / scale;

    const shouldStack = getLayoutWidth() < threshold;

    if (shouldStack !== listControlsStacked) {
        listControlsStacked = shouldStack;

        const groups = controls.querySelectorAll('.list-controls__group');

        if (shouldStack) {
            controls.classList.add('is-stacked');

            // Stacked layout: drop trailing colon on labels (e.g. "Show by:")
            groups.forEach(group => {
                const label = group.querySelector('.list-controls__label') || group.querySelector('span');
                if (label) {
                    if (!label.dataset.originalText) {
                        label.dataset.originalText = label.textContent.trim();
                    }
                    label.textContent = '- ' + label.dataset.originalText.replace(/:$/, '');
                }
            });
        } else {
            controls.classList.remove('is-stacked');

            groups.forEach(group => {
                const label = group.querySelector('.list-controls__label') || group.querySelector('span');
                if (label && label.dataset.originalText) {
                    label.textContent = label.dataset.originalText;
                }
            });
        }
    }
}

function nearestFontScale(scale) {
    const steps = (typeof FONT_SCALE_STEPS !== 'undefined' && FONT_SCALE_STEPS.length)
        ? FONT_SCALE_STEPS
        : [95, 100, 105, 110];
    const n = Number(scale);
    if (!isFinite(n)) return 100;
    let best = steps[0];
    let bestDist = Math.abs(n - best);
    for (let i = 1; i < steps.length; i++) {
        const d = Math.abs(n - steps[i]);
        if (d < bestDist) {
            best = steps[i];
            bestDist = d;
        }
    }
    return best;
}

function updateFontScaleControl() {
    const steps = (typeof FONT_SCALE_STEPS !== 'undefined' && FONT_SCALE_STEPS.length)
        ? FONT_SCALE_STEPS
        : [95, 100, 105, 110];
    const idx = steps.indexOf(currentFontScale);

    document.querySelectorAll('.settings-modal__font-dot').forEach(dot => {
        const selected = Number(dot.dataset.scale) === currentFontScale;
        dot.classList.toggle('is-selected', selected);
        dot.setAttribute('aria-checked', selected ? 'true' : 'false');
    });

    const minus = document.getElementById('font-scale-minus');
    const plus = document.getElementById('font-scale-plus');
    if (minus) minus.disabled = idx <= 0;
    if (plus) plus.disabled = idx < 0 || idx >= steps.length - 1;
}

function applyFontScale(scale) {
    currentFontScale = nearestFontScale(scale);
    const scaleDecimal = currentFontScale / 100;

    document.documentElement.style.fontSize = currentFontScale + '%';
    document.documentElement.style.setProperty('--font-scale', scaleDecimal);

    localStorage.setItem('startpage_font_scale', currentFontScale);

    updateFontScaleControl();
    updateWidthBasedLayout();
}

function changeFontScale(delta) {
    const steps = (typeof FONT_SCALE_STEPS !== 'undefined' && FONT_SCALE_STEPS.length)
        ? FONT_SCALE_STEPS
        : [95, 100, 105, 110];
    let idx = steps.indexOf(nearestFontScale(currentFontScale));
    if (idx < 0) idx = steps.indexOf(100);
    if (idx < 0) idx = 1;
    const dir = Number(delta) < 0 ? -1 : 1;
    idx = Math.max(0, Math.min(steps.length - 1, idx + dir));
    applyFontScale(steps[idx]);
}

function loadFontScale() {
    const saved = localStorage.getItem('startpage_font_scale');
    const scale = saved ? parseInt(saved, 10) : 100;
    applyFontScale(scale);
}

function applyHideCategories(hide) {
    hideCategories = !!hide;
    const col = document.getElementById('categories-column');
    if (col) {
        if (hideCategories) {
            col.classList.add('is-hidden');
        } else {
            col.classList.remove('is-hidden');
        }
    }

    const checkbox = document.getElementById('hide-categories-checkbox');
    if (checkbox) checkbox.checked = hideCategories;
}

function loadHideCategories() {
    const raw = localStorage.getItem('startpage_hide_categories');
    if (raw === null) { // first visit: default hide categories on
        localStorage.setItem('startpage_hide_categories', 'true');
        applyHideCategories(true);
        return;
    }
    applyHideCategories(raw === 'true');
}

var backgroundParticlesKind = '';

function snowParticleCount() {
    var w = window.innerWidth || 1280;
    var h = window.innerHeight || 800;
    var count = Math.round((w * h) / 14000);
    if (count < 48) count = 48;
    if (count > 96) count = 96;
    return count;
}

function petalParticleCount() {
    var w = window.innerWidth || 1280;
    var h = window.innerHeight || 800;
    var count = Math.round((w * h) / 24348);
    if (count < 28) count = 28;
    if (count > 64) count = 64;
    return count;
}

function appendSnowFlakes(layer) {
    var count = snowParticleCount();
    var frag = document.createDocumentFragment();
    for (var i = 0; i < count; i++) {
        var flake = document.createElement('span');
        var roll = Math.random();
        var fern = roll < 0.12;
        var crystal = fern || roll < 0.34;
        flake.className = 'snow-flake' + (crystal ? ' snow-flake--crystal' : '') + (fern ? ' snow-flake--fern' : '');
        if (crystal) {
            for (var armIndex = 0; armIndex < 3; armIndex++) {
                var arm = document.createElement('span');
                arm.className = 'snow-flake__arm';
                arm.style.transform = 'rotate(' + (armIndex * 60) + 'deg)';
                flake.appendChild(arm);
            }
        }
        var size = fern ? (16 + Math.random() * 6) : (crystal ? (11 + Math.random() * 5) : ((4 + Math.random() * 5) * 0.8));
        var speedVh = 2.75 + Math.random() * (5.25 - 2.75);
        var duration = 116 / speedVh;
        var sign = Math.random() < 0.5 ? -1 : 1;
        var drift = (22 + Math.random() * 64) * sign;
        var angleDeg = (1.4 + Math.random() * 5.6) * sign;
        var fallPx = (window.innerHeight || 800) * 1.16;
        var windPx = Math.tan(angleDeg * Math.PI / 180) * fallPx;
        flake.style.left = (Math.random() * 100) + '%';
        flake.style.width = size + 'px';
        flake.style.height = size + 'px';
        flake.style.opacity = String(crystal ? (0.78 + Math.random() * 0.22) : (0.84 + Math.random() * 0.16));
        flake.style.animationDuration = duration.toFixed(2) + 's';
        flake.style.animationDelay = (-Math.random() * duration).toFixed(2) + 's';
        flake.style.setProperty('--snow-drift', drift.toFixed(1) + 'px');
        flake.style.setProperty('--snow-wind', windPx + 'px');
        flake.style.setProperty('--snow-sway', (1.5 + Math.random() * 1.5).toFixed(2));
        flake.style.setProperty('--snow-phase', (Math.random() * 360).toFixed(1) + 'deg');
        frag.appendChild(flake);
    }
    layer.appendChild(frag);
}

var AUTUMN_LEAF_COLORS = ['#c4512c', '#e07a2f', '#e2b007', '#8d3b2c', '#c4842a', '#a3472c'];

function appendDriftingPieces(layer) {
    var count = petalParticleCount();
    var screenH = window.innerHeight || 800;
    var frag = document.createDocumentFragment();
    for (var i = 0; i < count; i++) {
        var piece = document.createElement('span');
        var flip = Math.random() < 0.5;
        piece.className = flip ? 'snow-flake snow-flake--leaf snow-flake--leaf-flip' : 'snow-flake snow-flake--leaf';
        var color = AUTUMN_LEAF_COLORS[Math.floor(Math.random() * AUTUMN_LEAF_COLORS.length)];
        piece.style.backgroundColor = color;
        piece.style.color = color;
        var width = 13 + Math.random() * 6;
        var height = width * (0.52 + Math.random() * 0.16);
        var duration = Math.max(22, (screenH / 900) * (28 + Math.random() * 16));
        var drift = (56 + Math.random() * 64) * (Math.random() < 0.5 ? -1 : 1);
        piece.style.left = (Math.random() * 100) + '%';
        piece.style.width = width.toFixed(1) + 'px';
        piece.style.height = height.toFixed(1) + 'px';
        piece.style.opacity = String(0.82 + Math.random() * 0.18);
        piece.style.animationDuration = duration.toFixed(2) + 's';
        piece.style.animationDelay = (-Math.random() * duration).toFixed(2) + 's';
        piece.style.setProperty('--snow-drift', drift.toFixed(1) + 'px');
        var cycles = 1.45 + Math.random() * 1.15;
        var wobble = 0.08 + Math.random() * 0.1;
        var wobbleRatio = 1.45 + Math.random() * 0.7;
        var phaseDeg = Math.random() * 360;
        var lift = (1.161 + Math.random() * 0.725);
        piece.style.setProperty('--leaf-low', '35deg');
        piece.style.setProperty('--leaf-sign', drift > 0 ? '1' : '-1');
        piece.style.setProperty('--leaf-cycles', cycles.toFixed(3));
        piece.style.setProperty('--leaf-wobble', wobble.toFixed(3));
        piece.style.setProperty('--leaf-wobble-ratio', wobbleRatio.toFixed(3));
        piece.style.setProperty('--leaf-phase', phaseDeg.toFixed(1) + 'deg');
        piece.style.setProperty('--leaf-lift', lift.toFixed(2) + 'vh');
        frag.appendChild(piece);
    }
    layer.appendChild(frag);
}

function appendLeaves(layer) {
    appendDriftingPieces(layer);
}

function fluffParticleCount() {
    var w = window.innerWidth || 1280;
    var h = window.innerHeight || 800;
    var count = Math.round((w * h) / 42000);
    if (count < 18) count = 18;
    if (count > 40) count = 40;
    return count;
}

function appendFluff(layer) {
    var count = fluffParticleCount();
    var frag = document.createDocumentFragment();
    for (var i = 0; i < count; i++) {
        var puff = document.createElement('span');
        var alt = Math.random() < 0.5;
        puff.className = alt ? 'snow-flake snow-flake--fluff snow-flake--fluff-alt' : 'snow-flake snow-flake--fluff';
        var size = 10 + Math.random() * 26;
        var duration = 16 + Math.random() * 22;
        var travelX = (40 + Math.random() * 110) * (Math.random() < 0.5 ? -1 : 1);
        var travelY = (30 + Math.random() * 100) * (Math.random() < 0.5 ? -1 : 1);
        puff.style.left = (4 + Math.random() * 92) + '%';
        puff.style.top = (4 + Math.random() * 88) + '%';
        puff.style.width = size.toFixed(1) + 'px';
        puff.style.height = size.toFixed(1) + 'px';
        puff.style.opacity = String(0.28 + Math.random() * 0.57);
        puff.style.animationDuration = duration.toFixed(2) + 's';
        puff.style.animationDelay = (-Math.random() * duration).toFixed(2) + 's';
        puff.style.setProperty('--fluff-x', travelX.toFixed(1) + 'px');
        puff.style.setProperty('--fluff-y', travelY.toFixed(1) + 'px');
        frag.appendChild(puff);
    }
    layer.appendChild(frag);
}

var BUTTERFLY_COLORS = ['#e07a2f', '#f2c14e', '#5b8def', '#d45d8c', '#7dbe6a', '#9b6bdb', '#f4f1ea', '#e14c4c'];

function butterflyParticleCount() {
    var w = window.innerWidth || 1280;
    var h = window.innerHeight || 800;
    var count = Math.round((w * h) / 120000);
    if (count < 8) count = 8;
    if (count > 16) count = 16;
    return count;
}

function appendButterflies(layer) {
    var count = butterflyParticleCount();
    var frag = document.createDocumentFragment();
    for (var i = 0; i < count; i++) {
        var fly = document.createElement('span');
        var alt = Math.random() < 0.5;
        fly.className = alt ? 'snow-flake snow-flake--butterfly snow-flake--butterfly-alt' : 'snow-flake snow-flake--butterfly';
        var body = document.createElement('span');
        body.className = 'butterfly-body';
        fly.appendChild(body);
        var width = 22 + Math.random() * 26;
        var height = width * (0.7 + Math.random() * 0.15);
        var flight = 16 + Math.random() * 16;
        var flap = 0.32 + (width / 48) * 0.38;
        var travelX = (90 + Math.random() * 160) * (Math.random() < 0.5 ? -1 : 1);
        var travelY = (70 + Math.random() * 140) * (Math.random() < 0.5 ? -1 : 1);
        var color = BUTTERFLY_COLORS[Math.floor(Math.random() * BUTTERFLY_COLORS.length)];
        fly.style.left = (6 + Math.random() * 88) + '%';
        fly.style.top = (6 + Math.random() * 80) + '%';
        fly.style.width = width.toFixed(1) + 'px';
        fly.style.height = height.toFixed(1) + 'px';
        fly.style.animationDuration = flight.toFixed(2) + 's';
        fly.style.animationDelay = (-Math.random() * flight).toFixed(2) + 's';
        fly.style.setProperty('--fly-x', travelX.toFixed(1) + 'px');
        fly.style.setProperty('--fly-y', travelY.toFixed(1) + 'px');
        fly.style.setProperty('--butterfly-color', color);
        fly.style.setProperty('--butterfly-flap', flap.toFixed(2) + 's');
        frag.appendChild(fly);
    }
    layer.appendChild(frag);
}

var FIREWORKS_COLOR_BOOM_GAIN = 0.22;
var FIREWORKS_WHITE_BOOM_GAIN = 0.715;
var FIREWORKS_COLOR_BOOM_HZ = 150;
var FIREWORKS_WHITE_BOOM_HZ = 78;
var FIREWORKS_COLOR_NOISE_HZ = 380;
var FIREWORKS_WHITE_NOISE_HZ = 160;
var FIREWORKS_COLORS = ['#ff4b4b', '#ff9f1c', '#ffe66d', '#7dff6a', '#5aa6ff', '#e35d9f', '#c084fc', '#fff6d5'];

var fireworksRunning = false;
var fireworksFrame = 0;
var fireworksCanvas = null;
var fireworksCtx2d = null;
var fireworksLastTs = 0;
var fireworksClock = 0;
var fireworksNextLaunch = 0;
var fireworksNextFlurry = 0;
var fireworksRockets = [];
var fireworksSparks = [];
var fireworksFlashes = [];
var fireworksQueue = [];
var fireworksResizeBound = false;
var fireworksAudio = null;
var fireworksMaster = null;
var fireworksNoiseClip = null;
var fireworksAudioUnlockBound = false;

function fireworksAudioContext() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!fireworksAudio) {
        try {
            fireworksAudio = new AC();
        } catch (e) {
            return null;
        }
    }
    return fireworksAudio;
}

function resumeFireworksAudio() {
    var ctx = fireworksAudioContext();
    if (ctx && ctx.state === 'suspended') ctx.resume();
}

function bindFireworksAudioUnlock() {
    if (fireworksAudioUnlockBound) return;
    fireworksAudioUnlockBound = true;
    document.addEventListener('pointerdown', resumeFireworksAudio, true);
    document.addEventListener('keydown', resumeFireworksAudio, true);
    document.addEventListener('touchstart', resumeFireworksAudio, true);
}

function fireworksOutput() {
    var ctx = fireworksAudioContext();
    if (!ctx) return null;
    if (!fireworksMaster) {
        var comp = ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-16, ctx.currentTime);
        comp.knee.setValueAtTime(10, ctx.currentTime);
        comp.ratio.setValueAtTime(6, ctx.currentTime);
        comp.attack.setValueAtTime(0.003, ctx.currentTime);
        comp.release.setValueAtTime(0.18, ctx.currentTime);
        var master = ctx.createGain();
        master.gain.value = 0.9;
        comp.connect(master);
        master.connect(ctx.destination);
        fireworksMaster = comp;
    }
    return fireworksMaster;
}

function fireworksNoiseBuffer(ctx, seconds) {
    if (fireworksNoiseClip && fireworksNoiseClip.sampleRate === ctx.sampleRate) return fireworksNoiseClip;
    var length = Math.floor(ctx.sampleRate * seconds);
    var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    fireworksNoiseClip = buffer;
    return buffer;
}

function fireworksSoundLive() {
    var layer = document.getElementById('snow-layer');
    return fireworksRunning && layer && layer.classList.contains('is-on') &&
        !layer.classList.contains('is-paused') && !layer.classList.contains('is-covered') &&
        document.visibilityState !== 'hidden';
}

function playFireworksBoom(kind) {
    if (!fireworksSoundLive()) return;
    var ctx = fireworksAudioContext();
    if (!ctx || ctx.state !== 'running') return;
    var dest = fireworksOutput();
    if (!dest) return;
    var white = kind === 'white';
    var now = ctx.currentTime;
    var peak = white ? FIREWORKS_WHITE_BOOM_GAIN : FIREWORKS_COLOR_BOOM_GAIN;
    var hold = white ? 0.48 : 0.72;
    var noise = ctx.createBufferSource();
    noise.buffer = fireworksNoiseBuffer(ctx, 1.2);
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(white ? FIREWORKS_WHITE_NOISE_HZ : FIREWORKS_COLOR_NOISE_HZ, now);
    filter.Q.value = 0.6;
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + hold);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(now);
    noise.stop(now + hold + 0.05);
    var osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(white ? FIREWORKS_WHITE_BOOM_HZ : FIREWORKS_COLOR_BOOM_HZ, now);
    osc.frequency.exponentialRampToValueAtTime(white ? 28 : 42, now + hold);
    var oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(white ? 0.2 : 0.1, now);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + hold);
    osc.connect(oscGain);
    oscGain.connect(dest);
    osc.start(now);
    osc.stop(now + hold + 0.02);
}

function resizeFireworks() {
    if (!fireworksCanvas || !fireworksCtx2d) return;
    var dpr = window.devicePixelRatio || 1;
    var w = window.innerWidth || 1;
    var h = window.innerHeight || 1;
    fireworksCanvas.width = Math.max(1, Math.round(w * dpr));
    fireworksCanvas.height = Math.max(1, Math.round(h * dpr));
    fireworksCtx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function fireworksBurst(x, y, kind) {
    var white = kind === 'white';
    var count = white ? (16 + Math.floor(Math.random() * 12)) : (110 + Math.floor(Math.random() * 40));
    var palette = [];
    if (white) {
        palette = ['#ffffff', '#f7fbff', '#fffef4'];
    } else {
        var first = Math.floor(Math.random() * FIREWORKS_COLORS.length);
        palette.push(FIREWORKS_COLORS[first]);
        palette.push(FIREWORKS_COLORS[(first + 2) % FIREWORKS_COLORS.length]);
        palette.push(FIREWORKS_COLORS[(first + 5) % FIREWORKS_COLORS.length]);
    }
    fireworksFlashes.push({
        x: x,
        y: y,
        age: 0,
        life: white ? 0.16 : 0.28,
        radius: white ? (14 + Math.random() * 10) : (48 + Math.random() * 28),
        color: white ? '#ffffff' : palette[0]
    });
    for (var i = 0; i < count; i++) {
        var angle = Math.random() * Math.PI * 2;
        var speed = white ? (80 + Math.random() * 150) : (140 + Math.random() * 380);
        var vx = Math.cos(angle) * speed;
        var vy = Math.sin(angle) * speed;
        fireworksSparks.push({
            x: x,
            y: y,
            px: x,
            py: y,
            vx: vx,
            vy: vy,
            life: white ? (0.45 + Math.random() * 0.4) : (1.35 + Math.random() * 1.15),
            age: 0,
            size: white ? (1.4 + Math.random() * 1.6) : (3.2 + Math.random() * 3.6),
            color: palette[i % palette.length],
            white: white
        });
    }
    if (fireworksSparks.length > 700) fireworksSparks.splice(0, fireworksSparks.length - 700);
    playFireworksBoom(white ? 'white' : 'color');
}

function launchFireworksRocket() {
    var w = window.innerWidth || 1280;
    var h = window.innerHeight || 800;
    fireworksRockets.push({
        x: w * (0.12 + Math.random() * 0.76),
        y: h + 6,
        targetY: h * (0.1 + Math.random() * 0.42),
        flight: 0.65 + Math.random() * 0.45,
        age: 0
    });
}

function queueWhiteFlurry() {
    var w = window.innerWidth || 1280;
    var h = window.innerHeight || 800;
    var bursts = 3 + Math.floor(Math.random() * 6);
    var start = fireworksClock;
    for (var i = 0; i < bursts; i++) {
        fireworksQueue.push({
            at: start + i * (0.08 + Math.random() * 0.07),
            x: w * (0.08 + Math.random() * 0.84),
            y: h * (0.08 + Math.random() * 0.45)
        });
    }
}

function stopFireworks() {
    fireworksRunning = false;
    if (fireworksFrame) cancelAnimationFrame(fireworksFrame);
    fireworksFrame = 0;
    fireworksRockets = [];
    fireworksSparks = [];
    fireworksFlashes = [];
    fireworksQueue = [];
    if (fireworksCanvas && fireworksCanvas.parentNode) fireworksCanvas.parentNode.removeChild(fireworksCanvas);
    fireworksCanvas = null;
    fireworksCtx2d = null;
}

function fireworksTick(ts) {
    if (!fireworksRunning) return;
    fireworksFrame = requestAnimationFrame(fireworksTick);
    var layer = document.getElementById('snow-layer');
    var paused = !layer || !layer.classList.contains('is-on') ||
        layer.classList.contains('is-paused') || layer.classList.contains('is-covered');
    if (paused || !fireworksCtx2d) {
        fireworksLastTs = ts;
        return;
    }
    var dt = fireworksLastTs ? Math.min(0.05, (ts - fireworksLastTs) / 1000) : 0.016;
    fireworksLastTs = ts;
    fireworksClock += dt;
    var w = window.innerWidth || 1280;
    var h = window.innerHeight || 800;
    if (fireworksClock >= fireworksNextLaunch) {
        launchFireworksRocket();
        fireworksNextLaunch = fireworksClock + 0.55 + Math.random() * 0.7;
    }
    if (fireworksClock >= fireworksNextFlurry) {
        queueWhiteFlurry();
        fireworksNextFlurry = fireworksClock + 8 + Math.random() * 7;
    }
    var qi = 0;
    while (qi < fireworksQueue.length) {
        if (fireworksQueue[qi].at <= fireworksClock) {
            fireworksBurst(fireworksQueue[qi].x, fireworksQueue[qi].y, 'white');
            fireworksQueue.splice(qi, 1);
        } else {
            qi++;
        }
    }
    var ri = 0;
    while (ri < fireworksRockets.length) {
        var rocket = fireworksRockets[ri];
        rocket.age += dt;
        var t = rocket.age / rocket.flight;
        if (t >= 1) {
            fireworksBurst(rocket.x, rocket.targetY, 'color');
            fireworksRockets.splice(ri, 1);
        } else {
            rocket.y = (h + 6) + (rocket.targetY - h - 6) * t;
            ri++;
        }
    }
    var si = 0;
    while (si < fireworksSparks.length) {
        var spark = fireworksSparks[si];
        spark.age += dt;
        if (spark.age >= spark.life) {
            fireworksSparks.splice(si, 1);
            continue;
        }
        spark.vy += (spark.white ? 170 : 95) * dt;
        spark.vx *= (1 - 0.35 * dt);
        spark.vy *= (1 - 0.08 * dt);
        spark.px = spark.x;
        spark.py = spark.y;
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        si++;
    }
    var fi = 0;
    while (fi < fireworksFlashes.length) {
        fireworksFlashes[fi].age += dt;
        if (fireworksFlashes[fi].age >= fireworksFlashes[fi].life) fireworksFlashes.splice(fi, 1);
        else fi++;
    }
    var ctx2d = fireworksCtx2d;
    ctx2d.globalCompositeOperation = 'source-over';
    ctx2d.clearRect(0, 0, w, h);
    ctx2d.globalCompositeOperation = 'lighter';
    for (var f = 0; f < fireworksFlashes.length; f++) {
        var flash = fireworksFlashes[f];
        var flashLeft = 1 - flash.age / flash.life;
        ctx2d.globalAlpha = flashLeft * 0.85;
        ctx2d.fillStyle = flash.color;
        ctx2d.beginPath();
        ctx2d.arc(flash.x, flash.y, flash.radius * (0.45 + flashLeft), 0, Math.PI * 2);
        ctx2d.fill();
    }
    for (var r = 0; r < fireworksRockets.length; r++) {
        var head = fireworksRockets[r];
        ctx2d.globalAlpha = 0.95;
        ctx2d.strokeStyle = '#fff4d2';
        ctx2d.lineWidth = 2;
        ctx2d.beginPath();
        ctx2d.moveTo(head.x, head.y + 16);
        ctx2d.lineTo(head.x, head.y);
        ctx2d.stroke();
        ctx2d.fillStyle = '#fffaf0';
        ctx2d.beginPath();
        ctx2d.arc(head.x, head.y, 2.6, 0, Math.PI * 2);
        ctx2d.fill();
    }
    for (var s = 0; s < fireworksSparks.length; s++) {
        var bit = fireworksSparks[s];
        var remain = 1 - bit.age / bit.life;
        ctx2d.globalAlpha = Math.max(0, remain) * 0.45;
        ctx2d.strokeStyle = bit.color;
        ctx2d.lineWidth = bit.white ? 1.2 : 2.4;
        ctx2d.beginPath();
        ctx2d.moveTo(bit.px, bit.py);
        ctx2d.lineTo(bit.x, bit.y);
        ctx2d.stroke();
        ctx2d.globalAlpha = Math.max(0, remain);
        ctx2d.fillStyle = bit.color;
        ctx2d.beginPath();
        ctx2d.arc(bit.x, bit.y, bit.size * (0.65 + remain * 0.5), 0, Math.PI * 2);
        ctx2d.fill();
    }
    ctx2d.globalAlpha = 1;
}

function startFireworks(layer) {
    stopFireworks();
    fireworksCanvas = document.createElement('canvas');
    fireworksCanvas.className = 'fireworks-canvas';
    fireworksCanvas.setAttribute('aria-hidden', 'true');
    layer.appendChild(fireworksCanvas);
    fireworksCtx2d = fireworksCanvas.getContext('2d');
    resizeFireworks();
    fireworksRunning = true;
    fireworksLastTs = 0;
    fireworksClock = 0;
    fireworksNextLaunch = 0;
    fireworksNextFlurry = 6.5;
    if (!fireworksResizeBound) {
        window.addEventListener('resize', resizeFireworks);
        fireworksResizeBound = true;
    }
    bindFireworksAudioUnlock();
    resumeFireworksAudio();
    fireworksFrame = requestAnimationFrame(fireworksTick);
}

function ensureBackgroundParticles(kind) {
    if (backgroundParticlesKind === kind) return;
    var layer = document.getElementById('snow-layer');
    if (!layer) return;
    stopFireworks();
    while (layer.firstChild) layer.removeChild(layer.firstChild);
    if (kind === 'leaves') appendLeaves(layer);
    else if (kind === 'fluff') appendFluff(layer);
    else if (kind === 'butterflies') appendButterflies(layer);
    else if (kind === 'snow') appendSnowFlakes(layer);
    else if (kind === 'fireworks') startFireworks(layer);
    backgroundParticlesKind = kind;
}

function effectsIdleMs() {
    var minutes = (typeof getEffectsTimeoutMinutes === 'function') ? getEffectsTimeoutMinutes() : 5;
    return minutes * 60 * 1000;
}

var snowIdleTimer = null;
var snowIdlePaused = false;
var snowLastActivityMark = 0;

function snowTabIsHidden() {
    return document.visibilityState === 'hidden';
}

function scheduleSnowIdlePause() {
    if (snowIdleTimer) clearTimeout(snowIdleTimer);
    snowIdleTimer = setTimeout(function () {
        snowIdleTimer = null;
        snowIdlePaused = true;
        syncSnowPlayback();
    }, effectsIdleMs());
}

function clearSnowIdlePause() {
    if (snowIdleTimer) {
        clearTimeout(snowIdleTimer);
        snowIdleTimer = null;
    }
    snowIdlePaused = false;
}

function resolvedBackgroundEffect() {
    if (backgroundEffect === 'season' && typeof effectForMonth === 'function') {
        var hemisphere = (typeof readHemisphere === 'function') ? readHemisphere() : 'northern';
        return effectForMonth(new Date().getMonth(), hemisphere);
    }
    return backgroundEffect;
}

var foundersFireworksHold = false;
var foundersUserPickedEffect = false;

function displayedBackgroundEffect() {
    if (foundersFireworksHold) return 'fireworks';
    return resolvedBackgroundEffect();
}

function backgroundEffectIsOn() {
    var effect = displayedBackgroundEffect();
    return effect === 'snow' || effect === 'leaves' || effect === 'fluff' || effect === 'butterflies' || effect === 'fireworks';
}

function syncSnowPausedNote() {
    var note = document.getElementById('snow-paused-note');
    if (!note) return;
    var effectOn = backgroundEffectIsOn();
    var shown = displayedBackgroundEffect();
    if (shown === 'leaves') note.textContent = '(Leaves paused)';
    else if (shown === 'fluff') note.textContent = '(Fluff paused)';
    else if (shown === 'butterflies') note.textContent = '(Butterflies paused)';
    else if (shown === 'fireworks') note.textContent = '(Fireworks paused)';
    else note.textContent = '(Snow paused)';
    if (effectOn && snowIdlePaused) note.removeAttribute('hidden');
    else note.setAttribute('hidden', '');
}

function syncSnowPlayback() {
    var layer = document.getElementById('snow-layer');
    if (!layer) return;
    if (!foundersFireworksHold && backgroundEffect === 'season' && backgroundParticlesKind && backgroundParticlesKind !== resolvedBackgroundEffect()) {
        applySnowEffect('season');
        return;
    }
    var effectOn = backgroundEffectIsOn();
    var pause = !effectOn || snowIdlePaused || snowTabIsHidden() || layer.classList.contains('is-covered');
    layer.classList.toggle('is-paused', !!pause);
    syncSnowPausedNote();
}

function markSnowActivity() {
    if (!backgroundEffectIsOn()) return;
    var now = Date.now();
    if (!snowIdlePaused && now - snowLastActivityMark < 1000) return;
    snowLastActivityMark = now;
    snowIdlePaused = false;
    scheduleSnowIdlePause();
    syncSnowPlayback();
}

document.addEventListener('mousemove', markSnowActivity);
document.addEventListener('visibilitychange', syncSnowPlayback);

function applySnowEffect(enabled) {
    var effect = (typeof parseSnowEffectFlag === 'function') ? parseSnowEffectFlag(enabled) : null;
    if (!effect) effect = enabled ? 'snow' : 'none';
    if (!foundersFireworksHold) backgroundEffect = effect;
    var shown = foundersFireworksHold ? 'fireworks' : (effect === 'season' ? resolvedBackgroundEffect() : effect);
    var radioEffect = foundersFireworksHold ? 'fireworks' : effect;
    snowEffect = shown !== 'none';
    var snowRadio = document.getElementById('effect-snow-radio');
    var noneRadio = document.getElementById('effect-none-radio');
    var seasonRadio = document.getElementById('effect-season-radio');
    var leafRadio = document.getElementById('effect-leaves-radio');
    var fluffRadio = document.getElementById('effect-fluff-radio');
    var butterflyRadio = document.getElementById('effect-butterflies-radio');
    var fireworksRadio = document.getElementById('effect-fireworks-radio');
    if (snowRadio) snowRadio.checked = radioEffect === 'snow';
    if (noneRadio) noneRadio.checked = radioEffect === 'none';
    if (seasonRadio) seasonRadio.checked = radioEffect === 'season';
    if (leafRadio) leafRadio.checked = radioEffect === 'leaves';
    if (fluffRadio) fluffRadio.checked = radioEffect === 'fluff';
    if (butterflyRadio) butterflyRadio.checked = radioEffect === 'butterflies';
    if (fireworksRadio) fireworksRadio.checked = radioEffect === 'fireworks';
    var layer = document.getElementById('snow-layer');
    if (!layer) return;
    if (shown === 'snow' || shown === 'leaves' || shown === 'fluff' || shown === 'butterflies' || shown === 'fireworks') {
        ensureBackgroundParticles(shown);
        layer.classList.add('is-on');
        if (!snowIdleTimer && !snowIdlePaused) scheduleSnowIdlePause();
    } else {
        stopFireworks();
        backgroundParticlesKind = '';
        layer.classList.remove('is-on');
        clearSnowIdlePause();
    }
    if (typeof syncSnowLayerForPage === 'function') syncSnowLayerForPage();
}

function loadSnowEffect() {
    var effect = (typeof readBackgroundEffect === 'function') ? readBackgroundEffect() : 'snow';
    if (typeof setBackgroundEffect === 'function') setBackgroundEffect(effect);
    else applySnowEffect(effect);
}

function foundersFormRecord() {
    function val(id, fallback) {
        var el = document.getElementById(id);
        return el ? el.value : fallback;
    }
    var defaults = (typeof FOUNDERS_DEFAULTS !== 'undefined') ? FOUNDERS_DEFAULTS : {
        fdateMonth: '4',
        fdateDay: '15',
        fmessage: '',
        f2dateMonth: '',
        f2dateDay: '5',
        f2message: ''
    };
    return {
        fdateMonth: val('dleaf-fdate-month', defaults.fdateMonth),
        fdateDay: val('dleaf-fdate-day', defaults.fdateDay),
        fmessage: val('dleaf-fmessage', defaults.fmessage),
        f2dateMonth: val('dleaf-f2date-month', defaults.f2dateMonth),
        f2dateDay: val('dleaf-f2date-day', defaults.f2dateDay),
        f2message: val('dleaf-f2message', defaults.f2message)
    };
}

function applyFoundersForm(record) {
    function setVal(id, value) {
        var el = document.getElementById(id);
        if (el) el.value = value;
    }
    setVal('dleaf-fdate-month', record.fdateMonth);
    setVal('dleaf-fdate-day', record.fdateDay);
    setVal('dleaf-fmessage', record.fmessage);
    setVal('dleaf-f2date-month', record.f2dateMonth);
    setVal('dleaf-f2date-day', record.f2dateDay);
    setVal('dleaf-f2message', record.f2message);
}

function paintFoundersDayMessage(record, date) {
    var el = document.getElementById('founders-day-message');
    var bar = document.getElementById('founders-footer');
    if (!el) return;
    var lines = (typeof foundersDayMessages === 'function') ? foundersDayMessages(record, date) : [];
    if (!lines.length) {
        el.textContent = '';
        if (bar) bar.setAttribute('hidden', '');
        return;
    }
    el.textContent = lines.join('\n');
    if (bar) bar.removeAttribute('hidden');
}

function applyFoundersDay(date) {
    var record = foundersFormRecord();
    var when = (date && typeof date.getMonth === 'function') ? date : new Date();
    paintFoundersDayMessage(record, when);
    var hit = (typeof foundersRecordHits === 'function') && foundersRecordHits(record, when);
    if (hit && !foundersUserPickedEffect) {
        foundersFireworksHold = true;
        applySnowEffect(backgroundEffect);
        return;
    }
    if (!hit && foundersFireworksHold) {
        foundersFireworksHold = false;
        applySnowEffect(backgroundEffect);
    }
}

function saveFoundersFromForm() {
    if (typeof writeFoundersRecord === 'function') writeFoundersRecord(foundersFormRecord());
    applyFoundersDay(new Date());
}

function loadFoundersFields() {
    if (typeof readFoundersRecord === 'function') applyFoundersForm(readFoundersRecord());
    var ids = ['dleaf-fdate-month', 'dleaf-fdate-day', 'dleaf-fmessage', 'dleaf-f2date-month', 'dleaf-f2date-day', 'dleaf-f2message'];
    for (var i = 0; i < ids.length; i++) {
        var el = document.getElementById(ids[i]);
        if (!el || el.getAttribute('data-founders-bound') === '1') continue;
        el.setAttribute('data-founders-bound', '1');
        el.addEventListener('change', saveFoundersFromForm);
        el.addEventListener('input', saveFoundersFromForm);
    }
}

function updateClock() {
    const clockEl = document.getElementById('clock');
    if (clockEl) clockEl.textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

function updateDate() {
    const dateEl = document.getElementById('date');
    if (!dateEl) return;
    const now = new Date();
    const options = { month: 'long', day: 'numeric', year: 'numeric' };
    dateEl.textContent = now.toLocaleDateString('en-US', options);
}

function updateGreeting() {
    const greetingEl = document.getElementById('greeting');
    if (!greetingEl) return;
    const hour = new Date().getHours();
    let text = "Good Night!";
    if (hour === 0) {
        text = "It's Past Midnight!";
    } else if (hour >= 1 && hour < 3) {
        text = "You're a Night Owl!";
    } else if (hour >= 3 && hour < 5) {
        text = "You're an Early Bird!";
    } else if (hour >= 5 && hour < 12) {
        text = "Good Morning!";
    } else if (hour === 12) {
        text = "Good Afternoon!";
    } else if (hour >= 13 && hour < 15) {
        text = "Midday Moment!";
    } else if (hour >= 15 && hour < 17) {
        text = "Golden hour incoming!";
    } else if (hour >= 17 && hour < 20) {
        text = "Good Evening!";
    } else if (hour >= 20 && hour < 24) {
        text = "Good Night!";
    }
    greetingEl.textContent = text;
}

window.toggleDebugPanel = requestDebugToggle;
window.updateDebugInfo = requestDebugUpdate;

function clearLinkCardKeyboardFocus() {
    document.querySelectorAll('.link-card.keyboard-active').forEach(card => {
        card.classList.remove('keyboard-active');
    });
}

/** @param {{ scroll?: boolean }} [options] `{ scroll: false }` skips scrollIntoView */
function applyLinkCardKeyboardFocus(options) {
    clearLinkCardKeyboardFocus();

    if (keyboardFocusedIndex < 0) {
        refreshDebugIfOpen();
        return;
    }

    const cards = document.querySelectorAll('#links-grid .link-card');
    if (keyboardFocusedIndex >= cards.length) {
        keyboardFocusedIndex = cards.length - 1;
    }

    const targetCard = cards[keyboardFocusedIndex];
    if (targetCard) {
        targetCard.classList.add('keyboard-active');
        if (!options || options.scroll !== false) {
            targetCard.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
    }

    refreshDebugIfOpen();
}

/** Column count in #links-grid (compact 1/2/3 from CSS; full flex → 1). */
function getLinksGridColumns() {
    const grid = document.getElementById('links-grid');
    if (!grid) return 1;

    const style = window.getComputedStyle(grid);
    const template = style.gridTemplateColumns;

    if (!template || template === 'none') {
        return 1;
    }
    return template.trim().split(/\s+/).filter(Boolean).length || 1;
}

/** Scroll container for link cards (page body itself does not scroll). */
function getLinksScrollEl() {
    return document.getElementById('links-scroll');
}

function avt_ScrollTo(top) {
    if (keyboardFocusedIndex !== -1) {
        keyboardFocusedIndex = -1;
        clearLinkCardKeyboardFocus();
        refreshDebugIfOpen();
    }

    const scroller = getLinksScrollEl();
    if (scroller) {
        scroller.scrollTo({
            top: top,
            behavior: 'smooth'
        });
    } else {
        window.scrollTo({
            top: top,
            behavior: 'smooth'
        });
    }
}

function avt_ScrollToBottom() {
    const scroller = getLinksScrollEl();
    avt_ScrollTo(scroller ? scroller.scrollHeight : document.documentElement.scrollHeight);
}

function avt_ScrollToTop() {
    avt_ScrollTo(0);
}

/** Desktop go-to buttons focus link search. Mobile mode leaves that field alone. */
function focusLinkSearchFromGoto() {
    if (typeof isMobileBrowser === 'function' && isMobileBrowser()) return;
    const linkSearch = document.getElementById('link-search-input');
    if (linkSearch) linkSearch.focus();
}

/** Inclusive start/end of the header-bounded card section containing `index`. */
function getLinkCardSectionRange(cards, index) {
    const card = cards[index];
    if (!card) return null;

    let start = index;
    let el = card.previousElementSibling;
    while (el) {
        if (el.classList.contains('abc-section-header')) break;
        if (el.classList.contains('link-card')) start--;
        el = el.previousElementSibling;
    }

    let end = index;
    el = card.nextElementSibling;
    while (el) {
        if (el.classList.contains('abc-section-header')) break;
        if (el.classList.contains('link-card')) end++;
        el = el.nextElementSibling;
    }

    return { start: start, end: end };
}

/** Step within a section first; don't skip leftover cards when crossing headers. */
function stepLinkCardIndex(cards, fromIndex, step) {
    const cardCount = cards.length;
    const raw = fromIndex + step;
    const section = getLinkCardSectionRange(cards, fromIndex);
    if (!section) {
        return Math.max(-1, Math.min(raw, cardCount - 1));
    }

    if (step > 0) {
        if (raw <= section.end) return raw;
        if (fromIndex < section.end) return section.end;
        return Math.min(section.end + 1, cardCount - 1);
    }

    if (step < 0) {
        if (raw >= section.start) return raw;
        if (fromIndex > section.start) return section.start;
        if (section.start === 0) return -1;
        return section.start - 1;
    }

    return fromIndex;
}

/** Arrow keys + Enter on link search for keyboard card navigation. */
function setupLinkKeyboardNavigation() {
    const linkSearchInput = document.getElementById('link-search-input');
    if (!linkSearchInput) return;

    linkSearchInput.addEventListener('keydown', (e) => {
        const cards = document.querySelectorAll('#links-grid .link-card');
        if (cards.length === 0) return;

        const columns = getLinksGridColumns();

        const navOrShortcutKeys = ['/', '+', '-', '*', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'];
        if (keyboardFocusedIndex !== -1 && !navOrShortcutKeys.includes(e.key)) {
            avt_ScrollToTop();
            return;
        }

        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
            e.preventDefault();
            const step = (e.key === 'ArrowRight') ? 1 : columns;
            if (keyboardFocusedIndex === -1) {
                keyboardFocusedIndex = 0;
            } else {
                keyboardFocusedIndex = stepLinkCardIndex(cards, keyboardFocusedIndex, step);
            }
            applyLinkCardKeyboardFocus();
        } 
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
            e.preventDefault();
            const step = (e.key === 'ArrowLeft') ? 1 : columns;
            if (keyboardFocusedIndex === -1) {
                clearLinkCardKeyboardFocus();
                keyboardFocusedIndex = -1;
                linkSearchInput.focus();
            } else {
                const newIndex = stepLinkCardIndex(cards, keyboardFocusedIndex, -step);
                if (newIndex < 0) {
                    clearLinkCardKeyboardFocus();
                    keyboardFocusedIndex = -1;
                    linkSearchInput.focus();
                } else {
                    keyboardFocusedIndex = newIndex;
                    applyLinkCardKeyboardFocus();
                }
            }
        } 
        else if (e.key === 'Enter') {
            if (keyboardFocusedIndex >= 0 && keyboardFocusedIndex < cards.length) {
                e.preventDefault();
                const targetCard = cards[keyboardFocusedIndex];
                const linkId = targetCard.dataset.id;
                const link = links.find(l => l.id == linkId);
                if (link && link.url) {
                    openLinkAndTally(link);
                    clearLinkCardKeyboardFocus();
                    keyboardFocusedIndex = -1;
                }
            }
        } 
        else if (e.key === 'Escape') {
            clearLinkCardKeyboardFocus();
            keyboardFocusedIndex = -1;
        }
    });

    linkSearchInput.addEventListener('input', () => {
        keyboardFocusedIndex = -1;
        clearLinkCardKeyboardFocus();
    });
}

/** Keep the open backup menu inside the viewport. Centered until an edge would clip, then shifted so that edge sits 8px inside the screen. */
function positionBackupMenu() {
    const menu = document.querySelector('.backup-dropdown__menu');
    const panel = document.querySelector('.backup-dropdown__panel');
    if (!menu || !panel) return;

    if (getComputedStyle(menu).display === 'none') {
        menu.style.transform = '';
        return;
    }

    menu.style.transform = '';
    const rect = panel.getBoundingClientRect();
    const view = window.visualViewport;
    const viewLeft = view ? view.offsetLeft : 0;
    const viewRight = view ? view.offsetLeft + view.width : window.innerWidth;
    const margin = 8;
    let shift = 0;

    if (rect.right > viewRight - margin) {
        shift -= rect.right - (viewRight - margin);
    }
    if (rect.left + shift < viewLeft + margin) {
        shift += (viewLeft + margin) - (rect.left + shift);
    }

    if (shift) {
        menu.style.transform = 'translateX(calc(-50% + ' + shift + 'px))';
    }
}

/** Blur backup dropdown 1s after pointer leaves (closes :focus-within menu). */
function setupBackupDropdownAutoHide() {
    const root = document.querySelector('.backup-dropdown');
    if (!root) return;

    let hideTimer = null;

    function clearHideTimer() {
        if (hideTimer !== null) {
            clearTimeout(hideTimer);
            hideTimer = null;
        }
    }

    function scheduleHide() {
        clearHideTimer();
        hideTimer = setTimeout(function () {
            hideTimer = null;
            const active = document.activeElement;
            if (active && root.contains(active) && typeof active.blur === 'function') {
                active.blur();
            }
        }, 1000);
    }

    root.addEventListener('mouseenter', function () {
        clearHideTimer();
        positionBackupMenu();
        requestAnimationFrame(positionBackupMenu);
    });
    root.addEventListener('focusin', positionBackupMenu);
    root.addEventListener('mouseleave', scheduleHide);
    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', positionBackupMenu);
    }
}

function syncSettingsPrNumber() {
    var slot = document.getElementById('settings-pr-number');
    if (!slot) return;
    var meta = document.querySelector('meta[name="homepage-pr"]');
    var value = meta && meta.content ? String(meta.content).trim() : '';
    slot.textContent = value ? ('PR ' + value) : '';
}

function initializeApp() {
    syncSettingsPrNumber();
    const savedViewMode = localStorage.getItem('startpage_view_mode');
    if (savedViewMode === 'compact' || savedViewMode === 'full') {
        viewMode = savedViewMode;
    } else {
        viewMode = 'compact';
        try { localStorage.setItem('startpage_view_mode', viewMode); } catch (e) {}
    }

    const savedSortMode = localStorage.getItem('startpage_sort_mode');
    if (savedSortMode === 'default' || savedSortMode === 'tally' ||
        savedSortMode === 'abc' || savedSortMode === 'date') {
        sortMode = savedSortMode;
    } else {
        sortMode = 'tally';
        try { localStorage.setItem('startpage_sort_mode', sortMode); } catch (e) {}
    }

    loadHideCategories();
    loadFoundersFields();
    loadSnowEffect();
    applyFoundersDay();
    loadLinks();

    loadColorSettings();
    loadFontScale();
    bindLayoutWidthListeners();
    updateWidthBasedLayout();

    setupLinkKeyboardNavigation();
    setupBackupDropdownAutoHide();
    setupSearchModalForm();
    if (typeof bindTickerHistory === 'function') bindTickerHistory();
    if (typeof bindTickerDefaultLookup === 'function') bindTickerDefaultLookup();
    setupAppKeyboardShortcuts();
    updateListControlsLayout();

    initEmojiPicker();
    initCategoryAutocomplete();
    loadGitHubCredentials();

    if (typeof displayDailyQuote === 'function') {
      displayDailyQuote();
    }

    const nameInput = document.getElementById('theme-author-name');
    const pageTitle = document.getElementById('page-title');
    const savedName = localStorage.getItem('startpage_user_name') || '';
    if (nameInput) {
        nameInput.value = savedName;
        if (pageTitle) pageTitle.textContent = savedName ? `${savedName}'s Start Page` : 'Start';
        nameInput.addEventListener('input', () => {
            const name = nameInput.value.trim();
            localStorage.setItem('startpage_user_name', name);
            if (pageTitle) pageTitle.textContent = name ? `${name}'s Start Page` : 'Start';
        });
    }

    const hideCategoriesCheckbox = document.getElementById('hide-categories-checkbox');
    if (hideCategoriesCheckbox) {
        hideCategoriesCheckbox.addEventListener('change', () => {
            localStorage.setItem('startpage_hide_categories', hideCategoriesCheckbox.checked ? 'true' : 'false');
            applyHideCategories(hideCategoriesCheckbox.checked);
        });
    }

    const effectsTimeoutInput = document.getElementById('effects-timeout-minutes');
    if (effectsTimeoutInput && typeof getEffectsTimeoutMinutes === 'function') {
        effectsTimeoutInput.value = String(getEffectsTimeoutMinutes());
        const commitTimeout = () => {
            const minutes = saveEffectsTimeoutMinutes(effectsTimeoutInput.value);
            effectsTimeoutInput.value = String(minutes);
            if (snowIdleTimer) scheduleSnowIdlePause();
        };
        effectsTimeoutInput.addEventListener('input', () => {
            const digits = effectsTimeoutInput.value.replace(/\D/g, '').slice(0, 2);
            if (effectsTimeoutInput.value !== digits) effectsTimeoutInput.value = digits;
            if (parseEffectsTimeoutMinutes(digits) != null) commitTimeout();
        });
        effectsTimeoutInput.addEventListener('change', commitTimeout);
        effectsTimeoutInput.addEventListener('blur', commitTimeout);
    }

    document.querySelectorAll('input[name="background-effect"]').forEach((radio) => {
        radio.addEventListener('change', () => {
            if (!radio.checked) return;
            foundersUserPickedEffect = true;
            foundersFireworksHold = false;
            setBackgroundEffect(radio.value);
        });
    });

    function bindPopupSecondsInput(inputId, storageKey, fallback) {
        const input = document.getElementById(inputId);
        if (!input) return;
        const commit = () => {
            const parsed = parsePopupSeconds(input.value);
            const seconds = parsed == null
                ? readPopupSeconds(storageKey, fallback)
                : savePopupSeconds(storageKey, parsed, fallback);
            input.value = String(seconds);
        };
        input.addEventListener('input', () => {
            const parsed = parsePopupSeconds(input.value);
            if (parsed != null) savePopupSeconds(storageKey, parsed, fallback);
        });
        input.addEventListener('change', commit);
        input.addEventListener('blur', commit);
    }
    bindPopupSecondsInput('mobile-link-desc-seconds', MOBILE_LINK_DESC_SECONDS_KEY, DEFAULT_MOBILE_LINK_DESC_SECONDS);
    bindPopupSecondsInput('emoji-desc-seconds', EMOJI_DESC_SECONDS_KEY, DEFAULT_EMOJI_DESC_SECONDS);

    const debugPanelCheckbox = document.getElementById('debug-panel-checkbox');
    if (debugPanelCheckbox) {
        debugPanelCheckbox.addEventListener('change', () => {
            requestDebugSet(debugPanelCheckbox.checked);
        });
    }

    const catSearch = document.getElementById('category-search');
    if (catSearch) {
        catSearch.addEventListener('input', (e) => {
            categorySearchTerm = e.target.value.trim();
            renderCategoriesSidebar();
        });

        catSearch.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                const sidebar = document.getElementById('categories-sidebar');
                if (!sidebar) return;

                const firstVisible = sidebar.querySelector('.sidebar-category:not([style*="display: none"])');
                if (firstVisible) {
                    firstVisible.focus();
                }
            }
        });
    }

    const catSidebar = document.getElementById('categories-sidebar');
    if (catSidebar) {
        catSidebar.addEventListener('keydown', (e) => {
            const items = Array.from(catSidebar.querySelectorAll('.sidebar-category'))
                .filter(el => el.offsetParent !== null);

            if (items.length === 0) return;

            const currentIndex = items.indexOf(document.activeElement);

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (currentIndex >= 0 && currentIndex < items.length - 1) {
                    items[currentIndex + 1].focus();
                } else if (currentIndex === -1) {
                    items[0].focus();
                }
            } 
            else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (currentIndex > 0) {
                    items[currentIndex - 1].focus();
                } else if (currentIndex === 0) {
                    if (catSearch) catSearch.focus();
                }
            } 
            else if (e.key === 'Enter') {
                e.preventDefault();
                const focusedItem = document.activeElement;
                if (focusedItem && focusedItem.classList.contains('sidebar-category')) {
                    focusedItem.click();

                    setTimeout(() => {
                        const sidebar = document.getElementById('categories-sidebar');
                        if (!sidebar) return;
                        let target = sidebar.querySelector('.sidebar-category.active');
                        if (!target) {
                            target = sidebar.querySelector('.sidebar-category');
                        }

                        if (target) {
                            target.focus();
                        }
                    }, 0);
                }
            }
        });
    }

    const linkSearch = document.getElementById('link-search-input');
		
    if (linkSearch) {
        linkSearch.addEventListener('input', (e) => {
            linkSearchTerm = e.target.value.trim();
            renderLinks();
        });

        const clearKbFocus = () => {
            keyboardFocusedIndex = -1;
            clearLinkCardKeyboardFocus();
        };
        linkSearch.addEventListener('focus', clearKbFocus);
        linkSearch.addEventListener('click', clearKbFocus);
    }

    setTimeout(() => {
        const linkSearchInput = document.getElementById('link-search-input');
        if (linkSearchInput) {
            linkSearchInput.focus();
        }
    }, 150);

    const sortDefaultBtn = document.getElementById('sort-default');
    const sortTallyBtn = document.getElementById('sort-tally');
    const sortAbcBtn = document.getElementById('sort-abc');
    const sortDateBtn = document.getElementById('sort-date');

    updateSortModeUI();

    if (sortDefaultBtn) {
        sortDefaultBtn.onclick = () => setSortMode('default');
    }
    if (sortTallyBtn) {
        sortTallyBtn.onclick = () => setSortMode('tally');
    }
    if (sortAbcBtn) {
        sortAbcBtn.onclick = () => setSortMode('abc');
    }
    if (sortDateBtn) {
        sortDateBtn.onclick = () => setSortMode('date');
    }

    const viewFullBtn = document.getElementById('view-full');
    const viewCompactBtn = document.getElementById('view-compact');

    if (viewFullBtn) {
        viewFullBtn.onclick = () => setViewMode('full');
    }

    if (viewCompactBtn) {
        viewCompactBtn.onclick = () => setViewMode('compact');
    }

    updateViewModeUI();

    const addBtn = document.getElementById('add-link-btn');
    if (addBtn) addBtn.onclick = openAddModal;

    const topBtn = document.getElementById('go-to-top');
    const bottomBtn = document.getElementById('go-to-bottom');
    const linksScrollEl = getLinksScrollEl();

    function updateFloatingScrollButtons() {
        const scroller = getLinksScrollEl();
        if (!scroller) return;

        const scrollTop = scroller.scrollTop;
        const clientHeight = scroller.clientHeight;
        const scrollHeight = scroller.scrollHeight;
        const canScroll = scrollHeight > clientHeight + 8;

        if (topBtn) {
            if (canScroll && scrollTop > 80) {
                topBtn.classList.remove('is-hidden');
            } else {
                topBtn.classList.add('is-hidden');
            }
        }

        if (bottomBtn) {
            if (canScroll && scrollTop + clientHeight < scrollHeight - 80) {
                bottomBtn.classList.remove('is-hidden');
            } else {
                bottomBtn.classList.add('is-hidden');
            }
        }
    }

    if (topBtn || bottomBtn) {
        if (linksScrollEl) {
            linksScrollEl.addEventListener('scroll', updateFloatingScrollButtons, { passive: true });
        }
        window.addEventListener('resize', updateFloatingScrollButtons);
        updateFloatingScrollButtons();

		if (topBtn) {
			topBtn.onclick = () => {
				// Default/Tally/ABC: pin Favorites header in view, then highlight first card without scrollIntoView overshoot
				const pinToFavorites = sortMode === 'default' || sortMode === 'tally' || sortMode === 'abc';
				const favoritesHeader = document.getElementById('abc-section-favorites');

				if (pinToFavorites && favoritesHeader) {
					if (keyboardFocusedIndex !== -1) {
						keyboardFocusedIndex = -1;
						clearLinkCardKeyboardFocus();
					}
					favoritesHeader.scrollIntoView({ behavior: 'smooth', block: 'start' });
				} else {
					avt_ScrollToTop();
				}

				focusLinkSearchFromGoto();
				keyboardFocusedIndex = 0;
				applyLinkCardKeyboardFocus({ scroll: false });
			};
		}

		if (bottomBtn) {
			bottomBtn.onclick = () => {
				avt_ScrollToBottom();
				focusLinkSearchFromGoto();
				const cards = document.querySelectorAll('#links-grid .link-card');
				keyboardFocusedIndex = Math.max(0, cards.length - 1);
				applyLinkCardKeyboardFocus();
			};
		}
    }

    if (linksScrollEl && typeof MutationObserver !== 'undefined') {
        const mo = new MutationObserver(() => {
            requestAnimationFrame(updateFloatingScrollButtons);
        });
        mo.observe(linksScrollEl, { childList: true, subtree: true });
    }

    updateDate();
    updateClock();
    updateGreeting();
    setInterval(() => {
        updateDate();
        updateClock();
        updateGreeting();
    }, 30000);
}

window.openSettingsModal = openSettingsModal;
window.exportLinks = exportLinks;
window.importLinks = importLinks;
window.changeFontScale = changeFontScale;
window.openColorThemeModal = openColorThemeModal;
window.applyColorMode = applyColorMode;
window.applyColorPalette = applyColorPalette;
window.applyAndSaveColors = applyAndSaveColors;
window.closeColorThemeModal = closeColorThemeModal;
window.closeSettingsModal = closeSettingsModal;
window.openAttributionModal = openAttributionModal;
window.closeAttributionModal = closeAttributionModal;
window.openAboutModal = openAboutModal;
window.closeAboutModal = closeAboutModal;
window.openOtherOptionsModal = openOtherOptionsModal;
window.closeOtherOptionsModal = closeOtherOptionsModal;
window.addCategoryToModal = addCategoryToModal;
window.moveLinkToTop = moveLinkToTop;
window.moveLinkToBottom = moveLinkToBottom;
window.saveCurrentLink = saveCurrentLink;

window.applyColors = applyColors;
window.saveColorSettings = saveColorSettings;
window.applyFontScale = applyFontScale;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
} else {
    initializeApp();
}
