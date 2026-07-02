const assert = require('assert');
const test = require('node:test');

let capturedPage;
let appState;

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
  redirectTo() {},
  showToast() {}
};

const { createExerciseRecord } = require('../utils/records');

require('../pages/home/home');

function createPage() {
  return {
    ...capturedPage,
    data: JSON.parse(JSON.stringify(capturedPage.data)),
    setData(update) {
      Object.assign(this.data, update);
    }
  };
}

test('home page starts with non-null empty view models for initial render', () => {
  const page = createPage();

  assert.deepStrictEqual(page.data.dayView.records, []);
  assert.deepStrictEqual(page.data.weekView.days, []);
  assert.deepStrictEqual(page.data.monthView.weeks, []);
  assert.deepStrictEqual(page.data.yearView.months, []);
});

test('home page initializes monthly overview from stored records', () => {
  appState = {
    records: [
      createExerciseRecord({
        id: 'run-long',
        categoryId: 'run',
        startTime: '2026-07-02T18:30:00',
        endTime: '2026-07-02T19:15:00'
      }, '2026-07-02T20:00:00'),
      createExerciseRecord({
        id: 'yoga-short',
        categoryId: 'yoga',
        startTime: '2026-07-02T20:00:00',
        endTime: '2026-07-02T20:30:00'
      }, '2026-07-02T21:00:00')
    ],
    schemaVersion: 1,
    calendarIconOverrides: {}
  };

  const page = createPage();
  page.onLoad({ today: '2026-07-02T12:00:00' });

  assert.strictEqual(page.data.brandName, 'Vitality');
  assert.strictEqual(page.data.activeTab, 'home');
  assert.strictEqual(page.data.viewMode, 'month');
  assert.strictEqual(page.data.monthSummary.totalWorkouts, 2);
  assert.strictEqual(page.data.monthSummary.totalMinutes, 75);
  assert.strictEqual(page.data.selectedDayRecords.length, 2);
  assert.strictEqual(page.data.monthView.weeks.flat().find(day => day.dateKey === '2026-07-02').recordCount, 2);
  assert.strictEqual(page.data.monthView.weeks.flat().find(day => day.dateKey === '2026-07-02').primaryRecordId, 'run-long');
  assert.strictEqual(page.data.showRepresentativeActions, true);
  assert.strictEqual(page.data.selectedDayRecords.find(record => record.id === 'run-long').isRepresentativeIcon, true);
  assert.strictEqual(page.data.selectedDayRecords.find(record => record.id === 'run-long').canChooseRepresentativeIcon, false);
  assert.strictEqual(page.data.selectedDayRecords.find(record => record.id === 'yoga-short').canChooseRepresentativeIcon, true);
});

test('home page can change view mode and selected date with distinct main view data', () => {
  appState = {
    records: [
      createExerciseRecord({
        categoryId: 'cycle-outdoor',
        startTime: '2026-07-05T09:00:00',
        endTime: '2026-07-05T10:00:00'
      }, '2026-07-05T11:00:00'),
      createExerciseRecord({
        categoryId: 'run',
        startTime: '2026-07-04T07:00:00',
        endTime: '2026-07-04T07:45:00'
      }, '2026-07-05T11:00:00')
    ],
    schemaVersion: 1,
    calendarIconOverrides: {}
  };

  const page = createPage();
  page.onLoad({ today: '2026-07-02T12:00:00' });
  page.onChangeView({ currentTarget: { dataset: { mode: 'week' } } });
  page.onSelectDate({ currentTarget: { dataset: { date: '2026-07-05' } } });

  assert.strictEqual(page.data.viewMode, 'week');
  assert.strictEqual(page.data.selectedDateKey, '2026-07-05');
  assert.strictEqual(page.data.selectedDayRecords[0].categoryName, '户外骑行');
  assert.strictEqual(page.data.dayView.totalWorkouts, 1);
  assert.strictEqual(page.data.weekView.totalWorkouts, 2);
  assert.strictEqual(page.data.monthView.summary.totalWorkouts, 2);
  assert.strictEqual(page.data.yearView.totalWorkouts, 2);
});

test('home page accepts query date and shows the saved day icon in month view', () => {
  appState = {
    records: [
      createExerciseRecord({
        categoryId: 'swim',
        startTime: '2026-08-12T06:00:00',
        endTime: '2026-08-12T06:40:00'
      }, '2026-08-12T07:00:00')
    ],
    schemaVersion: 1,
    calendarIconOverrides: {}
  };

  const page = createPage();
  page.onLoad({ view: 'month', date: '2026-08-12', today: '2026-07-02T12:00:00' });
  const savedDay = page.data.monthView.weeks.flat().find(day => day.dateKey === '2026-08-12');

  assert.strictEqual(page.data.viewMode, 'month');
  assert.strictEqual(page.data.currentYear, 2026);
  assert.strictEqual(page.data.currentMonthIndex, 7);
  assert.strictEqual(page.data.selectedDateKey, '2026-08-12');
  assert.strictEqual(savedDay.isSelected, true);
  assert.strictEqual(savedDay.iconLabel, '泳');
  assert.strictEqual(savedDay.recordCount, 1);
  assert.strictEqual(page.data.showRepresentativeActions, false);
  assert.strictEqual(page.data.selectedDayRecords[0].canChooseRepresentativeIcon, false);
});

test('home page lets the selected day choose a representative calendar icon', () => {
  appState = {
    records: [
      createExerciseRecord({
        id: 'run-long',
        categoryId: 'run',
        startTime: '2026-07-02T18:00:00',
        endTime: '2026-07-02T19:00:00'
      }, '2026-07-02T20:00:00'),
      createExerciseRecord({
        id: 'swim-short',
        categoryId: 'swim',
        startTime: '2026-07-02T07:00:00',
        endTime: '2026-07-02T07:30:00'
      }, '2026-07-02T08:00:00')
    ],
    schemaVersion: 1,
    calendarIconOverrides: {}
  };

  const page = createPage();
  page.onLoad({ view: 'month', date: '2026-07-02', today: '2026-07-02T12:00:00' });
  page.onChooseRepresentativeIcon({
    currentTarget: {
      dataset: {
        date: '2026-07-02',
        id: 'swim-short'
      }
    }
  });

  const selectedDay = page.data.monthView.weeks.flat().find(day => day.dateKey === '2026-07-02');

  assert.deepStrictEqual(appState.calendarIconOverrides, {
    '2026-07-02': 'swim-short'
  });
  assert.strictEqual(selectedDay.primaryRecordId, 'swim-short');
  assert.strictEqual(selectedDay.iconLabel, '泳');
  assert.strictEqual(page.data.selectedDayRecords.find(record => record.id === 'swim-short').isRepresentativeIcon, true);
  assert.strictEqual(page.data.selectedDayRecords.find(record => record.id === 'swim-short').canChooseRepresentativeIcon, false);
  assert.strictEqual(page.data.selectedDayRecords.find(record => record.id === 'run-long').isRepresentativeIcon, false);
  assert.strictEqual(page.data.selectedDayRecords.find(record => record.id === 'run-long').canChooseRepresentativeIcon, true);
});
