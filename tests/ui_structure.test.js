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
    'style="{{navBarStyle}}"',
    'Vitality',
    '{{pageTitle}}',
    '{{overviewSubtitle}}',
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
    'has-record',
    'workout-icon',
    'month-exercise-totals',
    'range-exercise-totals',
    'exercise-total-row',
    'exercise-total-bar',
    'record-swipe',
    'record-row-content',
    'edit-record',
    'delete-record',
    'is-edit-open',
    'is-delete-open',
    'record-icon-image',
    'record-icon-button',
    'representative-check',
    'set-representative-icon',
    'floating-add-button',
    'generate-poster-button',
    'poster-canvas',
    'poster-preview-modal',
    'save-poster-button',
    'bottom-nav'
  ], 'home page should include four distinct main dashboard views');
  assert.strictEqual(wxml.includes('首页-月度概览'), false);
  assert.strictEqual(wxml.includes('{{overviewSummary.totalWorkouts}}'), true);
  assert.strictEqual(wxml.includes('{{overviewSummary.totalMinutes}}'), true);
  assert.strictEqual(wxml.includes('{{overviewSummary.favoriteCategoryName}}'), true);
  assert.strictEqual(wxml.includes('{{overviewSummary.activeDays}} 天活跃'), false);
  assert.strictEqual(wxml.includes('bindtap="onGeneratePoster"'), true);
  assert.strictEqual(wxml.includes('生成海报'), true);
  assert.strictEqual(wxml.includes('canvas-id="posterCanvas"'), true);
  assert.strictEqual(wxml.includes('src="{{posterPreviewPath}}"'), true);
  assert.strictEqual(wxml.includes('bindtap="onSavePoster"'), true);
  assert.strictEqual(wxml.includes('bindtap="onClosePosterPreview"'), true);
  assert.strictEqual(wxml.includes('class="avatar"'), false);
  assert.strictEqual(wxml.includes('个人头像'), false);
  assert.strictEqual(wxml.includes('wx:if="{{viewMode === \'day\'}}"'), true);
  assert.strictEqual(wxml.includes('wx:elif="{{viewMode === \'week\'}}"'), true);
  assert.strictEqual(wxml.includes('wx:elif="{{viewMode === \'year\'}}"'), true);
  assert.strictEqual(wxml.includes('wx:if="{{dayView.records.length}}" class="view-card"'), true);
  assert.strictEqual(wxml.includes('wx:if="{{viewMode === \'month\' && selectedDayRecords.length}}" class="selected-day"'), true);
  assert.strictEqual(wxml.includes('viewMode === \'day\' || viewMode === \'month\''), false);
  assert.strictEqual(wxml.includes('wx:else class="selected-day"'), false);
  assert.strictEqual(wxml.includes('wx:else class="empty-state"'), false);
  assert.strictEqual(wxml.includes('去打卡'), false);
  assert.match(wxml, /<view[\s\S]*wx:if="\{\{showFloatingAdd\}\}"[\s\S]*class="floating-add-button"/);
  assert.strictEqual(wxml.includes('<button wx:if="{{showFloatingAdd}}" class="floating-add-button"'), false);
  assert.strictEqual(wxml.includes('hover-class="floating-add-button-pressed"'), true);
  assert.strictEqual(wxml.includes('<text class="floating-add-plus">+</text>'), true);
  assert.strictEqual(wxml.includes('bindtap="onAddRecord"'), true);
  assert.strictEqual(wxml.includes('wx:if="{{(viewMode === \'week\' || viewMode === \'year\') && rangeExerciseTotals.length}}" class="exercise-totals-card range-exercise-totals"'), true);
  assert.strictEqual(wxml.includes('{{rangeExerciseTotalsTitle}}'), true);
  assert.strictEqual(wxml.includes('{{rangeExerciseTotals.length}} 类'), true);
  assert.strictEqual(wxml.includes('wx:if="{{viewMode === \'month\' && monthExerciseTotals.length}}" class="exercise-totals-card month-exercise-totals"'), true);
  assert.strictEqual(wxml.includes('rangeExerciseTotalsEmptyText'), false);
  assert.strictEqual(wxml.includes('本月还没有运动记录'), false);
  assert.strictEqual(wxml.includes('bindtouchstart="onRecordTouchStart"'), true);
  assert.strictEqual(wxml.includes('bindtouchend="onRecordTouchEnd"'), true);
  assert.strictEqual(wxml.includes('bindtap="onEditRecord"'), true);
  assert.strictEqual(wxml.includes('bindtap="onDeleteRecord"'), true);
  assert.strictEqual(wxml.includes('representative-icon-picker'), false);
  assert.strictEqual(wxml.includes('record-count-badge'), false);
  assert.strictEqual(wxml.includes('record-action'), false);
  assert.strictEqual(wxml.includes('record-tag'), false);
  assert.strictEqual(wxml.includes('设为'), false);
  assert.strictEqual(wxml.includes('月历'), false);
  assert.strictEqual(wxml.includes('wx:if="{{!item.recordCount}}" class="day-number"'), true);
  assert.strictEqual(wxml.includes('<text class="day-number">{{item.dayNumber}}</text>'), false);
  assert.strictEqual(wxml.includes('src="{{item.iconPath}}"'), true);
  assert.strictEqual(read('pages/home/home.js').includes('已设为月历图标'), false);
});

test('log page contains category selection and manual check-in fields', () => {
  const wxml = read('pages/log/log.wxml');
  const js = read('pages/log/log.js');

  expectTokens(wxml, [
    'category-grid',
    'checkin-form',
    'start-time',
    'end-time',
    'duration-input',
    'note-input',
    'save-checkin',
    'chip-icon',
    'bottom-nav'
  ], 'log page should include the manual check-in form');
  assert.strictEqual(wxml.includes('<view class="app-bar" style="{{navBarStyle}}">'), true);
  assert.strictEqual(wxml.includes('class="avatar"'), false);
  assert.strictEqual(wxml.includes('src="{{item.iconPath}}"'), true);
  assert.strictEqual(wxml.includes('today-records'), false);
  assert.strictEqual(wxml.includes('record-icon-image'), false);
  assert.strictEqual(wxml.includes('delete-record'), false);
  assert.strictEqual(wxml.includes('onDeleteRecord'), false);
  assert.strictEqual(js.includes('onDeleteRecord'), false);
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
  assert.strictEqual(allSources.includes('.avatar'), false);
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

test('save checkin button centers its label', () => {
  const wxss = read('pages/log/log.wxss');
  const saveButton = cssBlock(wxss, '.save-checkin');

  assert.match(saveButton, /display:\s*flex/);
  assert.match(saveButton, /align-items:\s*center/);
  assert.match(saveButton, /justify-content:\s*center/);
  assert.match(saveButton, /line-height:\s*1/);
});

test('buttons center their text by default', () => {
  const appWxss = read('app.wxss');
  const logWxss = read('pages/log/log.wxss');
  const button = cssBlock(appWxss, 'button');
  const floatingAddButton = cssBlock(read('pages/home/home.wxss'), '.floating-add-button');
  const categoryChip = cssBlock(logWxss, '.category-chip');

  assert.match(button, /display:\s*flex/);
  assert.match(button, /align-items:\s*center/);
  assert.match(button, /justify-content:\s*center/);
  assert.match(button, /text-align:\s*center/);
  assert.match(floatingAddButton, /display:\s*flex/);
  assert.match(floatingAddButton, /align-items:\s*center/);
  assert.match(floatingAddButton, /justify-content:\s*center/);
  assert.match(categoryChip, /justify-content:\s*center/);
  assert.match(categoryChip, /text-align:\s*center/);
  assert.doesNotMatch(logWxss, /text-align:\s*left/);
});

test('floating add button is circular translucent and animated', () => {
  const wxss = read('pages/home/home.wxss');
  const button = cssBlock(wxss, '.floating-add-button');
  const activeButton = cssBlock(wxss, '.floating-add-button:active');

  assert.match(button, /width:\s*104rpx/);
  assert.match(button, /height:\s*104rpx/);
  assert.match(button, /min-width:\s*104rpx/);
  assert.match(button, /max-width:\s*104rpx/);
  assert.match(button, /padding:\s*0/);
  assert.match(button, /overflow:\s*hidden/);
  assert.match(button, /border-radius:\s*999rpx/);
  assert.match(button, /background:\s*rgba\(76,\s*91,\s*113,\s*0\.86\)/);
  assert.match(button, /box-shadow:\s*0 18rpx 40rpx rgba\(76,\s*91,\s*113,\s*0\.28\)/);
  assert.match(button, /animation:\s*floating-add-breathe 2400ms ease-in-out infinite/);
  assert.match(activeButton, /transform:\s*scale\(0\.94\)/);
  assert.match(activeButton, /animation-play-state:\s*paused/);
  assert.strictEqual(wxss.includes('.floating-add-button-pressed'), true);
  assert.strictEqual(wxss.includes('.floating-add-plus'), true);
  assert.strictEqual(wxss.includes('@keyframes floating-add-breathe'), true);
});

test('poster preview styles keep canvas hidden and modal usable', () => {
  const wxss = read('pages/home/home.wxss');
  const generateButton = cssBlock(wxss, '.generate-poster-button');
  const canvas = cssBlock(wxss, '.poster-canvas');
  const modal = cssBlock(wxss, '.poster-preview-modal');
  const image = cssBlock(wxss, '.poster-preview-image');
  const saveButton = cssBlock(wxss, '.save-poster-button');

  assert.match(generateButton, /min-height:\s*56rpx/);
  assert.match(generateButton, /border-radius:\s*999rpx/);
  assert.match(generateButton, /background:\s*#ffffff/);
  assert.match(canvas, /position:\s*fixed/);
  assert.match(canvas, /left:\s*-9999rpx/);
  assert.match(canvas, /width:\s*750px/);
  assert.match(canvas, /height:\s*1334px/);
  assert.match(modal, /position:\s*fixed/);
  assert.match(modal, /z-index:\s*60/);
  assert.match(image, /width:\s*100%/);
  assert.match(saveButton, /background:\s*#4c5b71/);
});

test('custom app bar reserves top safe area', () => {
  const wxss = read('app.wxss');
  const appBar = cssBlock(wxss, '.app-bar');

  assert.match(appBar, /env\(safe-area-inset-top\)/);
  assert.match(appBar, /constant\(safe-area-inset-top\)/);
  assert.match(appBar, /height:\s*calc\(96rpx \+ env\(safe-area-inset-top\)\)/);
  assert.match(appBar, /padding:\s*env\(safe-area-inset-top\) 32rpx 0/);
  assert.match(appBar, /justify-content:\s*flex-start/);
  assert.doesNotMatch(appBar, /space-between/);
});

test('month switcher keeps title on one line with compact buttons', () => {
  const wxss = read('pages/home/home.wxss');
  const nav = cssBlock(wxss, '.month-nav');
  const title = cssBlock(wxss, '.month-title');
  const button = cssBlock(wxss, '.month-button');

  assert.match(nav, /gap:\s*12rpx/);
  assert.match(title, /flex:\s*1/);
  assert.match(title, /white-space:\s*nowrap/);
  assert.match(title, /text-align:\s*center/);
  assert.match(button, /width:\s*48rpx/);
  assert.match(button, /height:\s*48rpx/);
  assert.match(button, /font-size:\s*32rpx/);
  assert.match(button, /flex:\s*0 0 48rpx/);
});
