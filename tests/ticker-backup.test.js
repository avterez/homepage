/**
 * Notes, Last 10, and default ticker lookup in JSON and Gist backups.
 * Run: node tests/ticker-backup.test.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const storageSrc = fs.readFileSync(path.join(__dirname, '..', 'js/storage.js'), 'utf8');
const gsmodalSrc = fs.readFileSync(path.join(__dirname, '..', 'js/gsmodal.js'), 'utf8');
const githubSrc = fs.readFileSync(path.join(__dirname, '..', 'js/github.js'), 'utf8');

assert.ok(githubSrc.includes('buildBackupPayload'), 'GitHub export uses the shared backup payload');
assert.ok(githubSrc.includes('applyBackupPayload'), 'GitHub import uses the shared backup apply path');

function makeEl(id, extra) {
    const el = Object.assign({
        id: id,
        value: '',
        checked: false,
        children: [],
        attrs: {},
        getAttribute: function (name) { return this.attrs[name] == null ? null : this.attrs[name]; },
        setAttribute: function (name, value) { this.attrs[name] = String(value); },
        addEventListener: function () {},
        appendChild: function (child) { this.children.push(child); },
        focus: function () { this.focused = true; }
    }, extra || {});
    Object.defineProperty(el, 'innerHTML', {
        get: function () { return this._html || ''; },
        set: function (value) {
            this._html = String(value);
            if (value === '') this.children = [];
        }
    });
    return el;
}

function loadBackup(seed) {
    const store = Object.assign({}, seed || {});
    const radios = [
        makeEl('ticker-default-yahoo', { value: 'yahoo', checked: true }),
        makeEl('ticker-default-finviz', { value: 'finviz' }),
        makeEl('ticker-default-google', { value: 'google' })
    ];
    const elements = {
        'ticker-notes-input': makeEl('ticker-notes-input'),
        'ticker-history-list': makeEl('ticker-history-list', { hidden: true }),
        'ticker-history-toggle': makeEl('ticker-history-toggle', { attrs: { 'aria-expanded': 'false' } })
    };
    const context = {
        document: {
            getElementById: function (id) { return elements[id] || null; },
            createElement: function (tag) { return makeEl(tag); },
            querySelectorAll: function (selector) {
                return selector === 'input[name="ticker-default-lookup"]' ? radios : [];
            },
            addEventListener: function () {}
        },
        localStorage: {
            getItem: function (key) { return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null; },
            setItem: function (key, value) { store[key] = String(value); }
        },
        links: [],
        sortMode: 'tally',
        viewMode: 'compact',
        githubUsername: '',
        githubToken: '',
        githubGistId: '',
        githubLastSync: null,
        currentFilterCategory: null,
        readStoredColors: function () { return {}; },
        importedColorMap: function (colors) { return colors; },
        renderLinks: function () {},
        renderCategoriesSidebar: function () {},
        openUiModal: function () {},
        closeUiModal: function () {},
        restoreLinkSearchFocus: function () {},
        alert: function () {},
        console: console
    };
    vm.createContext(context);
    vm.runInContext(gsmodalSrc, context);
    vm.runInContext(storageSrc, context);
    return { context: context, elements: elements, radios: radios, store: store };
}

const seeded = loadBackup({
    startpage_ticker_history: JSON.stringify(['NVDA', 'MSFT']),
    startpage_ticker_lookup_default: 'finviz',
    startpage_ticker_notes: 'Watch NVDA earnings'
});
const exported = seeded.context.buildBackupPayload();
assert.deepStrictEqual(Array.from(exported.tickerHistory), ['NVDA', 'MSFT'], 'JSON and Gist export include Last 10');
assert.strictEqual(exported.tickerLookupDefault, 'finviz', 'JSON and Gist export include the default ticker lookup');
assert.strictEqual(exported.tickerNotes, 'Watch NVDA earnings', 'JSON and Gist export include Notes');

const gistExport = seeded.context.buildBackupPayload({ includeLastSynced: true });
assert.deepStrictEqual(Array.from(gistExport.tickerHistory), ['NVDA', 'MSFT'], 'Gist export includes Last 10');
assert.strictEqual(gistExport.tickerLookupDefault, 'finviz', 'Gist export includes the default ticker lookup');
assert.strictEqual(gistExport.tickerNotes, 'Watch NVDA earnings', 'Gist export includes Notes');

const older = loadBackup({
    startpage_ticker_history: JSON.stringify(['AAPL']),
    startpage_ticker_lookup_default: 'google',
    startpage_ticker_notes: 'Keep these notes'
});
older.context.applyBackupPayload({ links: [] }, { mode: 'file' });
assert.deepStrictEqual(JSON.parse(older.store.startpage_ticker_history), ['AAPL'], 'an older JSON file keeps Last 10');
assert.strictEqual(older.store.startpage_ticker_lookup_default, 'google', 'an older JSON file keeps the default ticker lookup');
assert.strictEqual(older.store.startpage_ticker_notes, 'Keep these notes', 'an older JSON file keeps Notes');

older.context.applyBackupPayload({ links: [] }, { mode: 'gist' });
assert.deepStrictEqual(JSON.parse(older.store.startpage_ticker_history), ['AAPL'], 'an older Gist keeps Last 10');
assert.strictEqual(older.store.startpage_ticker_lookup_default, 'google', 'an older Gist keeps the default ticker lookup');
assert.strictEqual(older.store.startpage_ticker_notes, 'Keep these notes', 'an older Gist keeps Notes');

const restored = loadBackup({
    startpage_ticker_history: JSON.stringify(['OLD']),
    startpage_ticker_lookup_default: 'yahoo',
    startpage_ticker_notes: 'old notes'
});
restored.context.applyBackupPayload({
    links: [],
    tickerHistory: ['msft', ' nvda ', 'aapl'],
    tickerLookupDefault: 'Google',
    tickerNotes: 'Imported notes'
}, { mode: 'file' });
assert.deepStrictEqual(JSON.parse(restored.store.startpage_ticker_history), ['MSFT', 'NVDA', 'AAPL'], 'import restores Last 10');
assert.strictEqual(restored.store.startpage_ticker_lookup_default, 'google', 'import restores the default ticker lookup');
assert.strictEqual(restored.store.startpage_ticker_notes, 'Imported notes', 'import restores Notes');
assert.strictEqual(restored.elements['ticker-notes-input'].value, 'Imported notes', 'import updates the Notes text box');
assert.strictEqual(restored.radios[2].checked, true, 'import checks the restored default lookup');
assert.strictEqual(restored.radios[0].checked, false, 'import clears the previous default lookup');

restored.context.applyBackupPayload({
    links: [],
    tickerHistory: [],
    tickerLookupDefault: 'not-a-site',
    tickerNotes: ''
}, { mode: 'gist' });
assert.deepStrictEqual(JSON.parse(restored.store.startpage_ticker_history), [], 'Gist import can clear Last 10');
assert.strictEqual(restored.store.startpage_ticker_lookup_default, 'yahoo', 'an unknown default lookup falls back to Yahoo');
assert.strictEqual(restored.store.startpage_ticker_notes, '', 'Gist import can clear Notes');

console.log('ticker-backup.test.js: ok');
