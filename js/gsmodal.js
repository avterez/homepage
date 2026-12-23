var TICKER_HISTORY_KEY = 'startpage_ticker_history';
var TICKER_HISTORY_MAX = 10;

function readTickerHistory() {
    try {
        var raw = localStorage.getItem(TICKER_HISTORY_KEY);
        var parsed = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(parsed)) return [];
        return parsed.map(function (item) {
            return String(item || '').trim().toUpperCase();
        }).filter(Boolean).slice(0, TICKER_HISTORY_MAX);
    } catch (e) {
        return [];
    }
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

function renderTickerHistoryList() {
    var list = document.getElementById('ticker-history-list');
    if (!list) return;
    var items = readTickerHistory();
    list.innerHTML = '';
    items.forEach(function (symbol) {
        var option = document.createElement('option');
        option.value = symbol;
        option.textContent = symbol;
        list.appendChild(option);
    });
    list.size = Math.max(items.length, 1);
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
}

function applyTickerHistoryChoice() {
    var list = document.getElementById('ticker-history-list');
    var input = document.getElementById('ticker-lookup-input');
    if (!list || !input || !list.value) return;
    input.value = list.value;
    input.focus();
    setTickerHistoryExpanded(false);
}

function bindTickerHistory() {
    var toggle = document.getElementById('ticker-history-toggle');
    var list = document.getElementById('ticker-history-list');
    if (toggle && toggle.getAttribute('data-history-bound') !== '1') {
        toggle.setAttribute('data-history-bound', '1');
        toggle.addEventListener('click', function (event) {
            event.preventDefault();
            setTickerHistoryExpanded(toggle.getAttribute('aria-expanded') !== 'true');
        });
    }
    if (list && list.getAttribute('data-history-bound') !== '1') {
        list.setAttribute('data-history-bound', '1');
        list.addEventListener('change', applyTickerHistoryChoice);
        list.addEventListener('click', function (event) {
            if (event && event.target && String(event.target.tagName || '').toUpperCase() === 'OPTION') {
                applyTickerHistoryChoice();
            }
        });
    }
}

function openSearchModal() {
    const modal = document.getElementById('search-modal');
    const input = document.getElementById('search-modal-input');

    if (!modal || !input) return;

    openUiModal('search-modal');
    bindTickerHistory();
    setTickerHistoryExpanded(false);

    input.value = '';
    var ticker = document.getElementById('ticker-lookup-input');
    if (ticker) ticker.value = '';
    setTimeout(() => {
        input.focus();
    }, 50);
}

function closeSearchModal() {
    setTickerHistoryExpanded(false);
    closeUiModal('search-modal');
    restoreLinkSearchFocus();
}

function clearSearchModalField(inputId) {
    var input = document.getElementById(inputId);
    if (!input) return;
    input.value = '';
    input.focus();
}
