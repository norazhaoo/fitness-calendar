const assert = require('assert');
const test = require('node:test');

global.wx = {
  getStorageSync() {
    return null;
  },
  setStorageSync() {},
  setStorage() {}
};

const { EXERCISE_CATEGORIES, getCategoryById } = require('../utils/exercises');
const { createExerciseRecord, deleteRecord, updateRecord } = require('../utils/records');
const { buildCalendarView, buildOverviewViews, summarizeMonth } = require('../utils/stats');
const storage = require('../utils/storage');

test('createExerciseRecord calculates duration from start and end times', () => {
  const record = createExerciseRecord({
    categoryId: 'run',
    startTime: '2026-07-02T18:30:00',
    endTime: '2026-07-02T19:15:00',
    note: 'Tempo day'
  }, '2026-07-02T20:00:00');

  assert.strictEqual(record.categoryName, '跑步');
  assert.strictEqual(record.durationMinutes, 45);
  assert.strictEqual(record.note, 'Tempo day');
  assert.ok(record.id.startsWith('rec_'));
});

test('createExerciseRecord supports custom exercise names', () => {
  const record = createExerciseRecord({
    categoryId: 'other',
    customCategoryName: '滑板',
    startTime: '2026-07-03T08:00:00',
    endTime: '2026-07-03T08:25:00'
  }, '2026-07-03T09:00:00');

  assert.strictEqual(record.categoryName, '滑板');
  assert.strictEqual(record.durationMinutes, 25);
});

test('summarizeMonth aggregates totals, favorite category, and day icons', () => {
  const records = [
    createExerciseRecord({
      categoryId: 'run',
      startTime: '2026-07-02T18:30:00',
      endTime: '2026-07-02T19:15:00'
    }, '2026-07-02T20:00:00'),
    createExerciseRecord({
      categoryId: 'yoga',
      startTime: '2026-07-04T07:00:00',
      endTime: '2026-07-04T07:30:00'
    }, '2026-07-04T08:00:00'),
    createExerciseRecord({
      categoryId: 'yoga',
      startTime: '2026-07-12T09:00:00',
      endTime: '2026-07-12T09:45:00'
    }, '2026-07-12T10:00:00')
  ];

  const summary = summarizeMonth(records, 2026, 6);

  assert.strictEqual(summary.totalWorkouts, 3);
  assert.strictEqual(summary.totalMinutes, 120);
  assert.strictEqual(summary.favoriteCategoryName, '瑜伽');
  assert.strictEqual(summary.days['2026-07-02'].iconLabel, '跑');
  assert.strictEqual(summary.days['2026-07-04'].iconLabel, '瑜');
});

test('buildCalendarView marks today, selected day, and workout days', () => {
  const records = [
    createExerciseRecord({
      id: 'swim-short',
      categoryId: 'swim',
      startTime: '2026-07-02T06:30:00',
      endTime: '2026-07-02T07:10:00'
    }, '2026-07-02T08:00:00'),
    createExerciseRecord({
      id: 'strength-long',
      categoryId: 'strength',
      startTime: '2026-07-02T18:00:00',
      endTime: '2026-07-02T18:45:00'
    }, '2026-07-02T19:00:00')
  ];

  const calendar = buildCalendarView(records, 2026, 6, '2026-07-02', new Date(2026, 6, 2, 12));
  const flat = calendar.weeks.flat();
  const selected = flat.find(day => day.dateKey === '2026-07-02');

  assert.strictEqual(calendar.monthLabel, '2026年7月');
  assert.strictEqual(calendar.weeks.length, 5);
  assert.strictEqual(selected.isToday, true);
  assert.strictEqual(selected.isSelected, true);
  assert.strictEqual(selected.primaryRecordId, 'strength-long');
  assert.strictEqual(selected.iconLabel, '力');
  assert.strictEqual(selected.recordCount, 2);
  assert.strictEqual(selected.stackClass, 'stack-2');
});

test('buildCalendarView lets a valid override choose the representative icon', () => {
  const records = [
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
  ];

  const calendar = buildCalendarView(
    records,
    2026,
    6,
    '2026-07-02',
    new Date(2026, 6, 2, 12),
    { '2026-07-02': 'swim-short' }
  );
  const selected = calendar.weeks.flat().find(day => day.dateKey === '2026-07-02');

  assert.strictEqual(selected.primaryRecordId, 'swim-short');
  assert.strictEqual(selected.iconLabel, '泳');
  assert.strictEqual(selected.isIconOverride, true);
});

test('buildCalendarView falls back to longest duration when override is stale', () => {
  const records = [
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
  ];

  const calendar = buildCalendarView(
    records,
    2026,
    6,
    '2026-07-02',
    new Date(2026, 6, 2, 12),
    { '2026-07-02': 'missing-record' }
  );
  const selected = calendar.weeks.flat().find(day => day.dateKey === '2026-07-02');

  assert.strictEqual(selected.primaryRecordId, 'run-long');
  assert.strictEqual(selected.iconLabel, '跑');
  assert.strictEqual(selected.isIconOverride, false);
});

test('buildCalendarView breaks equal duration ties by earliest start time', () => {
  const records = [
    createExerciseRecord({
      id: 'run-late',
      categoryId: 'run',
      startTime: '2026-07-02T18:00:00',
      endTime: '2026-07-02T18:45:00'
    }, '2026-07-02T20:00:00'),
    createExerciseRecord({
      id: 'yoga-early',
      categoryId: 'yoga',
      startTime: '2026-07-02T07:00:00',
      endTime: '2026-07-02T07:45:00'
    }, '2026-07-02T08:00:00')
  ];

  const calendar = buildCalendarView(records, 2026, 6, '2026-07-02', new Date(2026, 6, 2, 12));
  const selected = calendar.weeks.flat().find(day => day.dateKey === '2026-07-02');

  assert.strictEqual(selected.primaryRecordId, 'yoga-early');
  assert.strictEqual(selected.iconLabel, '瑜');
});

test('buildOverviewViews produces distinct day week month and year data', () => {
  const records = [
    createExerciseRecord({
      categoryId: 'run',
      startTime: '2026-07-02T06:30:00',
      endTime: '2026-07-02T07:15:00'
    }, '2026-07-02T08:00:00'),
    createExerciseRecord({
      categoryId: 'yoga',
      startTime: '2026-07-02T20:00:00',
      endTime: '2026-07-02T20:30:00'
    }, '2026-07-02T21:00:00'),
    createExerciseRecord({
      categoryId: 'swim',
      startTime: '2026-07-05T09:00:00',
      endTime: '2026-07-05T09:40:00'
    }, '2026-07-05T10:00:00'),
    createExerciseRecord({
      categoryId: 'strength',
      startTime: '2026-08-01T18:00:00',
      endTime: '2026-08-01T18:50:00'
    }, '2026-08-01T19:00:00')
  ];

  const overview = buildOverviewViews(records, {
    selectedDateKey: '2026-07-02',
    year: 2026,
    monthIndex: 6,
    today: new Date(2026, 6, 2, 12)
  });

  assert.strictEqual(overview.dayView.title, '7月2日记录');
  assert.strictEqual(overview.dayView.totalMinutes, 75);
  assert.strictEqual(overview.dayView.records.length, 2);
  assert.strictEqual(overview.weekView.totalWorkouts, 3);
  assert.strictEqual(overview.weekView.days.length, 7);
  assert.strictEqual(overview.monthView.summary.totalWorkouts, 3);
  assert.strictEqual(overview.monthView.weeks.flat().find(day => day.dateKey === '2026-07-02').stackClass, 'stack-2');
  assert.strictEqual(overview.yearView.totalWorkouts, 4);
  assert.strictEqual(overview.yearView.favoriteCategoryName, '跑步');
});

test('storage default state and exercise categories are ready for first launch', () => {
  const state = storage.loadState();

  assert.deepStrictEqual(state.records, []);
  assert.deepStrictEqual(state.calendarIconOverrides, {});
  assert.strictEqual(state.schemaVersion, 1);
  assert.ok(EXERCISE_CATEGORIES.length >= 18);
  assert.strictEqual(getCategoryById('strength').name, '力量训练');
});

test('record updates and deletes keep calendar icon overrides valid', () => {
  const record = createExerciseRecord({
    id: 'run-main',
    categoryId: 'run',
    startTime: '2026-07-02T18:00:00',
    endTime: '2026-07-02T19:00:00'
  }, '2026-07-02T20:00:00');
  const state = {
    schemaVersion: 1,
    records: [record],
    customCategories: [],
    calendarIconOverrides: {
      '2026-07-02': 'run-main'
    }
  };

  const moved = updateRecord(state, 'run-main', {
    categoryId: 'run',
    startTime: '2026-07-03T18:00:00',
    endTime: '2026-07-03T19:00:00'
  }, '2026-07-03T20:00:00');

  assert.deepStrictEqual(moved.calendarIconOverrides, {
    '2026-07-03': 'run-main'
  });

  const deleted = deleteRecord(moved, 'run-main');

  assert.deepStrictEqual(deleted.calendarIconOverrides, {});
});
