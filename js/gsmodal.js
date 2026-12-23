var TICKER_HISTORY_KEY = 'startpage_ticker_history';
var TICKER_HISTORY_MAX = 10;

function normalizeTickerHistory(list) {
    if (!Array.isArray(list)) return [];
    return list.map(function (item) {
        return String(item || '').trim().toUpperCase();
    }).filter(Boolean).slice(0, TICKER_HISTORY_MAX);
}

function readTickerHistory() {
    try {
        var raw = localStorage.getItem(TICKER_HISTORY_KEY);
        var parsed = raw ? JSON.parse(raw) : [];
        return normalizeTickerHistory(parsed);
    } catch (e) {
        return [];
    }
}

function saveTickerHistory(list) {
    var next = normalizeTickerHistory(list);
    try {
        localStorage.setItem(TICKER_HISTORY_KEY, JSON.stringify(next));
    } catch (e) { /* ignore quota / private mode */ }
    return next;
}

function rememberTickerLookup(ticker) {
    var symbol = String(ticker || '').trim().toUpperCase();
    if (!symbol) return;
    var next = [symbol].concat(readTickerHistory().filter(function (item) {
        return item !== symbol;
    })).slice(0, TICKER_HISTORY_MAX);
    try {
        localStorage.setItem(TICKER_HISTORY_KEY, JSON.stringify(next));
    } catch (e) { /* ignore quota / private mode */ }
}

function forgetTickerLookup(ticker) {
    var symbol = String(ticker || '').trim().toUpperCase();
    if (!symbol) return;
    var next = readTickerHistory().filter(function (item) {
        return item !== symbol;
    });
    try {
        localStorage.setItem(TICKER_HISTORY_KEY, JSON.stringify(next));
    } catch (e) { /* ignore quota / private mode */ }
}

function renderTickerHistoryList() {
    var list = document.getElementById('ticker-history-list');
    if (!list) return;
    var items = readTickerHistory();
    list.innerHTML = '';
    items.forEach(function (symbol) {
        var option = document.createElement('div');
        option.className = 'search-modal__ticker-history-option';
        option.setAttribute('role', 'option');
        option.setAttribute('data-ticker', symbol);

        var choice = document.createElement('button');
        choice.type = 'button';
        choice.className = 'search-modal__ticker-history-choice';
        choice.textContent = symbol;
        choice.addEventListener('click', function () {
            applyTickerHistoryChoice(symbol);
        });

        var remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'search-modal__ticker-history-remove';
        remove.setAttribute('aria-label', 'Remove ' + symbol);
        var removeIcon = document.createElement('i');
        removeIcon.className = 'fa-solid fa-times';
        removeIcon.setAttribute('aria-hidden', 'true');
        remove.appendChild(removeIcon);
        remove.addEventListener('click', function (event) {
            if (event && typeof event.preventDefault === 'function') event.preventDefault();
            if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
            forgetTickerLookup(symbol);
            renderTickerHistoryList();
            positionTickerHistoryList();
        });

        option.appendChild(choice);
        option.appendChild(remove);
        list.appendChild(option);
    });
}

function positionTickerHistoryList() {
    var list = document.getElementById('ticker-history-list');
    var title = document.getElementById('ticker-lookup-title');
    var panel = typeof document.querySelector === 'function'
        ? document.querySelector('#search-modal .search-modal__panel')
        : null;
    if (!list || list.hidden || !title || !panel) return;
    if (typeof title.getBoundingClientRect !== 'function' || typeof panel.getBoundingClientRect !== 'function') return;
    var titleRect = title.getBoundingClientRect();
    var panelRect = panel.getBoundingClientRect();
    var borderTop = panel.clientTop || 0;
    list.style.top = (titleRect.bottom - panelRect.top - borderTop) + 'px';
    list.style.left = 'auto';
    list.style.right = '1rem';
}

function setTickerHistoryExpanded(open) {
    var list = document.getElementById('ticker-history-list');
    var toggle = document.getElementById('ticker-history-toggle');
    if (open) renderTickerHistoryList();
    if (list) list.hidden = !open;
    if (toggle) {
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.title = open ? 'Hide last 10 tickers' : 'Show last 10 tickers';
    }
    if (open) positionTickerHistoryList();
}

function applyTickerHistoryChoice(symbol) {
    var input = document.getElementById('ticker-lookup-input');
    var ticker = String(symbol || '').trim().toUpperCase();
    if (!input || !ticker) return;
    input.value = ticker;
    input.focus();
    setTickerHistoryExpanded(false);
    if (typeof launchTickerLookup === 'function') {
        launchTickerLookup(typeof readDefaultTickerLookup === 'function' ? readDefaultTickerLookup() : 'yahoo');
    }
}

function tickerHistoryClickKeepsListOpen(target) {
    var toggle = document.getElementById('ticker-history-toggle');
    var list = document.getElementById('ticker-history-list');
    if (!target) return false;
    if (toggle && (target === toggle || (typeof toggle.contains === 'function' && toggle.contains(target)))) return true;
    if (list && (target === list || (typeof list.contains === 'function' && list.contains(target)))) return true;
    if (typeof target.closest === 'function') {
        if (target.closest('#ticker-history-toggle') || target.closest('#ticker-history-list')) return true;
    }
    return false;
}

function hideTickerHistoryOnSearchModalClick(event) {
    var list = document.getElementById('ticker-history-list');
    if (!list || list.hidden) return;
    if (tickerHistoryClickKeepsListOpen(event && event.target)) return;
    setTickerHistoryExpanded(false);
}

function bindTickerHistory() {
    var toggle = document.getElementById('ticker-history-toggle');
    var list = document.getElementById('ticker-history-list');
    var modal = document.getElementById('search-modal');
    if (toggle && toggle.getAttribute('data-history-bound') !== '1') {
        toggle.setAttribute('data-history-bound', '1');
        toggle.addEventListener('click', function (event) {
            event.preventDefault();
            setTickerHistoryExpanded(toggle.getAttribute('aria-expanded') !== 'true');
        });
    }
    if (list && list.getAttribute('data-history-bound') !== '1') {
        list.setAttribute('data-history-bound', '1');
    }
    if (modal && modal.getAttribute && modal.getAttribute('data-history-dismiss-bound') !== '1') {
        modal.setAttribute('data-history-dismiss-bound', '1');
        modal.addEventListener('click', hideTickerHistoryOnSearchModalClick, true);
    }
    if (typeof window !== 'undefined' && window.addEventListener && window.__tickerHistoryResizeBound !== '1') {
        window.__tickerHistoryResizeBound = '1';
        window.addEventListener('resize', function () {
            positionTickerHistoryList();
        });
    }
}

function openSearchModal() {
    const modal = document.getElementById('search-modal');
    const input = document.getElementById('search-modal-input');

    if (!modal || !input) return;

    openUiModal('search-modal');
    bindTickerHistory();
    bindTickerDefaultLookup();
    bindTickerNotes();
    setTickerHistoryExpanded(false);

    input.value = '';
    var ticker = document.getElementById('ticker-lookup-input');
    if (ticker) ticker.value = '';
    setTimeout(() => {
        input.focus();
    }, 50);
}

var TICKER_DEFAULT_KEY = 'startpage_ticker_lookup_default';
var TICKER_DEFAULT_CHOICES = ['yahoo', 'finviz', 'google'];

function normalizeTickerDefault(value) {
    var choice = String(value || '').trim().toLowerCase();
    return TICKER_DEFAULT_CHOICES.indexOf(choice) === -1 ? 'yahoo' : choice;
}

function readDefaultTickerLookup() {
    try {
        return normalizeTickerDefault(localStorage.getItem(TICKER_DEFAULT_KEY));
    } catch (e) {
        return 'yahoo';
    }
}

function saveDefaultTickerLookup(value) {
    var choice = normalizeTickerDefault(value);
    try {
        localStorage.setItem(TICKER_DEFAULT_KEY, choice);
    } catch (e) { /* ignore quota / private mode */ }
    return choice;
}

function syncTickerDefaultRadios() {
    if (typeof document.querySelectorAll !== 'function') return;
    var choice = readDefaultTickerLookup();
    var radios = document.querySelectorAll('input[name="ticker-default-lookup"]');
    for (var i = 0; i < radios.length; i++) {
        radios[i].checked = radios[i].value === choice;
    }
}

function openTickerDefaultModal() {
    setTickerHistoryExpanded(false);
    syncTickerDefaultRadios();
    openUiModal('ticker-default-modal');
    var selected = document.getElementById('ticker-default-' + readDefaultTickerLookup());
    if (selected && typeof selected.focus === 'function') selected.focus();
}

function closeTickerDefaultModal() {
    closeUiModal('ticker-default-modal');
    var gear = document.getElementById('ticker-default-gear');
    if (gear && typeof gear.focus === 'function') gear.focus();
}

function bindTickerDefaultLookup() {
    var gear = document.getElementById('ticker-default-gear');
    if (gear && gear.getAttribute && gear.getAttribute('data-default-bound') !== '1') {
        gear.setAttribute('data-default-bound', '1');
        gear.addEventListener('click', function (event) {
            event.preventDefault();
            openTickerDefaultModal();
        });
    }
    if (typeof document.querySelectorAll !== 'function') return;
    var radios = document.querySelectorAll('input[name="ticker-default-lookup"]');
    for (var i = 0; i < radios.length; i++) {
        var radio = radios[i];
        if (!radio || radio.getAttribute('data-default-bound') === '1') continue;
        radio.setAttribute('data-default-bound', '1');
        radio.addEventListener('change', function (event) {
            var target = event && event.target ? event.target : this;
            if (target && target.checked) saveDefaultTickerLookup(target.value);
        });
    }
    syncTickerDefaultRadios();
}

var TICKER_NOTES_KEY = 'startpage_ticker_notes';

function readTickerNotes() {
    try {
        return localStorage.getItem(TICKER_NOTES_KEY) || '';
    } catch (e) {
        return '';
    }
}

function saveTickerNotes(value) {
    try {
        localStorage.setItem(TICKER_NOTES_KEY, String(value || ''));
    } catch (e) { /* ignore quota / private mode */ }
}

function openTickerNotesModal() {
    setTickerHistoryExpanded(false);
    var input = document.getElementById('ticker-notes-input');
    if (input) input.value = readTickerNotes();
    openUiModal('ticker-notes-modal');
    if (input && typeof input.focus === 'function') input.focus();
}

function closeTickerNotesModal() {
    var input = document.getElementById('ticker-notes-input');
    if (input) saveTickerNotes(input.value);
    closeUiModal('ticker-notes-modal');
    var button = document.getElementById('ticker-notes-button');
    if (button && typeof button.focus === 'function') button.focus();
}

function bindTickerNotes() {
    var button = document.getElementById('ticker-notes-button');
    var input = document.getElementById('ticker-notes-input');
    if (button && button.getAttribute && button.getAttribute('data-notes-bound') !== '1') {
        button.setAttribute('data-notes-bound', '1');
        button.addEventListener('click', function (event) {
            event.preventDefault();
            openTickerNotesModal();
        });
    }
    if (input && input.getAttribute && input.getAttribute('data-notes-bound') !== '1') {
        input.setAttribute('data-notes-bound', '1');
        input.addEventListener('input', function () {
            saveTickerNotes(input.value);
        });
    }
}

/** Apply ticker backup fields. Missing fields keep the saved values. */
function applyTickerBackup(data) {
    if (!data || typeof data !== 'object') return;
    if (data.tickerHistory !== undefined && Array.isArray(data.tickerHistory)) {
        saveTickerHistory(data.tickerHistory);
        if (typeof renderTickerHistoryList === 'function') renderTickerHistoryList();
    }
    if (data.tickerLookupDefault !== undefined) {
        saveDefaultTickerLookup(data.tickerLookupDefault);
        if (typeof syncTickerDefaultRadios === 'function') syncTickerDefaultRadios();
    }
    if (data.tickerNotes !== undefined) {
        saveTickerNotes(data.tickerNotes == null ? '' : data.tickerNotes);
        var input = document.getElementById('ticker-notes-input');
        if (input) input.value = readTickerNotes();
    }
}

function closeSearchModal() {
    setTickerHistoryExpanded(false);
    closeUiModal('ticker-notes-modal');
    closeUiModal('ticker-default-modal');
    closeUiModal('search-modal');
    restoreLinkSearchFocus();
}

function clearSearchModalField(inputId) {
    var input = document.getElementById(inputId);
    if (!input) return;
    input.value = '';
    input.focus();
}
