const assert = require('assert');
const test = require('node:test');

let capturedPage;
let appState;
let redirectUrl;
let toastCalls = [];

global.Page = definition => {
  capturedPage = definition;
};

global.getApp = () => ({
  getState() {
    return appState;
  },
  setState(nextState) {
    appState = nextState;
  }
});

global.wx = {
  redirectTo(options) {
    redirectUrl = options.url;
  },
  showToast(options) {
    toastCalls.push(options);
  },
  showModal(options) {
    options.success({ confirm: true });
  },
  getSystemInfoSync() {
    return { statusBarHeight: 59 };
  },
  getMenuButtonBoundingClientRect() {
    return { top: 63, height: 32 };
  }
};

require('../pages/log/log');

function createPage() {
  return {
    ...capturedPage,
    data: JSON.parse(JSON.stringify(capturedPage.data)),
    setData(update) {
      Object.assign(this.data, update);
    }
  };
}

test('log save returns to home month view with the saved record date selected', () => {
  appState = {
    schemaVersion: 1,
    records: [],
    customCategories: []
  };
  redirectUrl = '';
  toastCalls = [];

  const page = createPage();
  page.setData({
    activeCategoryId: 'run',
    selectedDateKey: '2026-07-09',
    startTimeValue: '18:30',
    endTimeValue: '19:10',
    durationMinutes: 40,
    note: 'After work'
  });

  page.onSaveCheckin();

  assert.strictEqual(appState.records.length, 1);
  assert.strictEqual(appState.records[0].dateKey, '2026-07-09');
  assert.strictEqual(redirectUrl, '/pages/home/home?view=month&date=2026-07-09');
  assert.strictEqual(toastCalls[0].title, '已保存');
});

test('log page loads a record id query into edit mode', () => {
  appState = {
    schemaVersion: 1,
    records: [
      {
        id: 'run-long',
        categoryId: 'run',
        categoryName: '跑步',
        customCategoryName: '',
        iconLabel: '跑',
        iconPath: '/assets/exercise-icons/run.png',
        color: '#4c5b71',
        startTime: '2026-07-09T10:00:00.000Z',
        endTime: '2026-07-09T10:45:00.000Z',
        dateKey: '2026-07-09',
        durationMinutes: 45,
        note: 'Tempo',
        createdAt: '2026-07-09T11:00:00.000Z',
        updatedAt: '2026-07-09T11:00:00.000Z',
        timeRange: '18:00 - 18:45'
      }
    ],
    customCategories: []
  };

  const page = createPage();
  page.onLoad({ recordId: 'run-long' });

  assert.strictEqual(page.data.navBarStyle, 'height: 99px; padding-top: 59px;');
  assert.strictEqual(page.data.editingRecordId, 'run-long');
  assert.strictEqual(page.data.activeCategoryId, 'run');
  assert.strictEqual(page.data.selectedDateKey, '2026-07-09');
  assert.strictEqual(page.data.durationMinutes, 45);
  assert.strictEqual(page.data.note, 'Tempo');
});
