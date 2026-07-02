const assert = require('assert');
const fs = require('fs');
const path = require('path');
const test = require('node:test');

const root = path.join(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function expectTokens(source, tokens, message) {
  assert(tokens.every(token => source.includes(token)), message);
}

function cssBlock(source, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = source.match(new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\}`));
  return match ? match[1] : '';
}

test('app routes expose home and log pages only for the primary experience', () => {
  const appJson = JSON.parse(read('app.json'));

  assert.deepStrictEqual(appJson.pages, [
    'pages/home/home',
    'pages/log/log'
  ]);
  assert.strictEqual(appJson.window.navigationBarTitleText, 'Vitality');
});

test('home page contains the referenced monthly dashboard structure', () => {
  const wxml = read('pages/home/home.wxml');

  expectTokens(wxml, [
    'app-bar',
    'Vitality',
    'summary-grid',
    'summary-card',
    'view-tabs',
    'day-view',
    'week-view',
    'month-view',
    'year-view',
    'calendar-card',
    'calendar-row',
    'calendar-cell',
    'calendar-stack',
    'record-icon-button',
    'representative-check',
    'set-representative-icon',
    'bottom-nav'
  ], 'home page should include four distinct main dashboard views');
  assert.strictEqual(wxml.includes('wx:if="{{viewMode === \'day\'}}"'), true);
  assert.strictEqual(wxml.includes('wx:elif="{{viewMode === \'week\'}}"'), true);
  assert.strictEqual(wxml.includes('wx:elif="{{viewMode === \'year\'}}"'), true);
  assert.strictEqual(wxml.includes('representative-icon-picker'), false);
  assert.strictEqual(wxml.includes('record-count-badge'), false);
  assert.strictEqual(wxml.includes('record-action'), false);
  assert.strictEqual(wxml.includes('record-tag'), false);
  assert.strictEqual(wxml.includes('设为'), false);
  assert.strictEqual(wxml.includes('月历'), false);
  assert.strictEqual(read('pages/home/home.js').includes('已设为月历图标'), false);
});

test('log page contains category selection and manual check-in fields', () => {
  const wxml = read('pages/log/log.wxml');

  expectTokens(wxml, [
    'category-grid',
    'checkin-form',
    'start-time',
    'end-time',
    'duration-input',
    'note-input',
    'save-checkin',
    'today-records',
    'bottom-nav'
  ], 'log page should include the full manual check-in flow');
});

test('styles use local blue-gray tokens and no remote web dependencies', () => {
  const allSources = [
    read('app.wxss'),
    read('pages/home/home.wxss'),
    read('pages/log/log.wxss'),
    read('pages/home/home.wxml'),
    read('pages/log/log.wxml')
  ].join('\n');

  expectTokens(allSources, [
    '#f7f9fb',
    '#4c5b71',
    '#d2e1f7',
    '#c4c6cd'
  ], 'blue-gray design tokens should be present');
  assert.strictEqual(allSources.includes('https://'), false);
  assert.strictEqual(allSources.includes('tailwind'), false);
  assert.strictEqual(allSources.includes('googleapis'), false);
});

test('view mode tabs use non-overflowing flex sizing', () => {
  const wxss = read('pages/home/home.wxss');
  const tabs = cssBlock(wxss, '.view-tabs');
  const tab = cssBlock(wxss, '.view-tab');

  assert.match(tabs, /display:\s*flex/);
  assert.match(tabs, /width:\s*100%/);
  assert.match(tabs, /overflow:\s*hidden/);
  assert.match(tab, /flex:\s*1\s+1\s+0/);
  assert.match(tab, /min-width:\s*0/);
  assert.doesNotMatch(tabs, /display:\s*grid/);
});
