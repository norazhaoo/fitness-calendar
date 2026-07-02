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
