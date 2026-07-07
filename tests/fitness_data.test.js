const assert = require('assert');
const fs = require('fs');
const path = require('path');
const test = require('node:test');

const root = path.join(__dirname, '..');

global.wx = {
  getStorageSync() {
    return null;
  },
  setStorageSync() {},
  setStorage() {}
};

const { EXERCISE_CATEGORIES, getCategoryById } = require('../utils/exercises');
const { getCustomNavBarStyle } = require('../utils/navigation');
const { createExerciseRecord, deleteRecord, updateRecord } = require('../utils/records');
const { buildCalendarView, buildOverviewViews, summarizeMonth } = require('../utils/stats');
const storage = require('../utils/storage');

let buildPosterModel = null;
try {
  ({ buildPosterModel } = require('../utils/poster'));
} catch (error) {
  buildPosterModel = null;
}

test('createExerciseRecord calculates duration from start and end times', () => {
  const record = createExerciseRecord({
    categoryId: 'run',
    startTime: '2026-07-02T18:30:00',
    endTime: '2026-07-02T19:15:00',
    note: 'Tempo day'
  }, '2026-07-02T20:00:00');

  assert.strictEqual(record.categoryName, '跑步');
  assert.strictEqual(record.iconPath, '/assets/exercise-icons/run.png');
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
  assert.strictEqual(selected.iconPath, '/assets/exercise-icons/strength.png');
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
  assert.strictEqual(selected.iconPath, '/assets/exercise-icons/swim.png');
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

test('buildOverviewViews aggregates month exercise totals by category', () => {
  const records = [
    createExerciseRecord({
      categoryId: 'run',
      startTime: '2026-07-02T06:30:00',
      endTime: '2026-07-02T07:15:00'
    }, '2026-07-02T08:00:00'),
    createExerciseRecord({
      categoryId: 'run',
      startTime: '2026-07-06T19:00:00',
      endTime: '2026-07-06T19:30:00'
    }, '2026-07-06T20:00:00'),
    createExerciseRecord({
      categoryId: 'yoga',
      startTime: '2026-07-04T07:00:00',
      endTime: '2026-07-04T07:40:00'
    }, '2026-07-04T08:00:00'),
    createExerciseRecord({
      categoryId: 'swim',
      startTime: '2026-08-01T07:00:00',
      endTime: '2026-08-01T07:50:00'
    }, '2026-08-01T08:00:00')
  ];

  const overview = buildOverviewViews(records, {
    selectedDateKey: '2026-07-02',
    year: 2026,
    monthIndex: 6,
    today: new Date(2026, 6, 2, 12)
  });

  assert.deepStrictEqual(
    overview.monthView.exerciseTotals.map(item => ({
      categoryName: item.categoryName,
      totalMinutes: item.totalMinutes,
      recordCount: item.recordCount,
      iconPath: item.iconPath
    })),
    [
      {
        categoryName: '跑步',
        totalMinutes: 75,
        recordCount: 2,
        iconPath: '/assets/exercise-icons/run.png'
      },
      {
        categoryName: '瑜伽',
        totalMinutes: 40,
        recordCount: 1,
        iconPath: '/assets/exercise-icons/yoga.png'
      }
    ]
  );
});

test('buildOverviewViews aggregates week and year exercise totals by category', () => {
  const records = [
    createExerciseRecord({
      categoryId: 'run',
      startTime: '2026-07-02T06:30:00',
      endTime: '2026-07-02T07:15:00'
    }, '2026-07-02T08:00:00'),
    createExerciseRecord({
      categoryId: 'yoga',
      startTime: '2026-07-04T07:00:00',
      endTime: '2026-07-04T07:40:00'
    }, '2026-07-04T08:00:00'),
    createExerciseRecord({
      categoryId: 'run',
      startTime: '2026-12-12T18:00:00',
      endTime: '2026-12-12T19:00:00'
    }, '2026-12-12T20:00:00'),
    createExerciseRecord({
      categoryId: 'swim',
      startTime: '2027-01-01T07:00:00',
      endTime: '2027-01-01T07:50:00'
    }, '2027-01-01T08:00:00')
  ];

  const overview = buildOverviewViews(records, {
    selectedDateKey: '2026-07-02',
    year: 2026,
    monthIndex: 6,
    today: new Date(2026, 6, 2, 12)
  });

  assert.deepStrictEqual(
    overview.weekView.exerciseTotals.map(item => ({
      categoryName: item.categoryName,
      totalMinutes: item.totalMinutes,
      recordCount: item.recordCount
    })),
    [
      {
        categoryName: '跑步',
        totalMinutes: 45,
        recordCount: 1
      },
      {
        categoryName: '瑜伽',
        totalMinutes: 40,
        recordCount: 1
      }
    ]
  );
  assert.deepStrictEqual(
    overview.yearView.exerciseTotals.map(item => ({
      categoryName: item.categoryName,
      totalMinutes: item.totalMinutes,
      recordCount: item.recordCount
    })),
    [
      {
        categoryName: '跑步',
        totalMinutes: 105,
        recordCount: 2
      },
      {
        categoryName: '瑜伽',
        totalMinutes: 40,
        recordCount: 1
      }
    ]
  );
});

test('buildPosterModel creates day week month and year poster data', () => {
  const records = [
    createExerciseRecord({
      categoryId: 'run',
      startTime: '2026-07-02T06:30:00',
      endTime: '2026-07-02T07:15:00'
    }, '2026-07-02T08:00:00'),
    createExerciseRecord({
      categoryId: 'yoga',
      startTime: '2026-07-04T07:00:00',
      endTime: '2026-07-04T07:40:00'
    }, '2026-07-04T08:00:00'),
    createExerciseRecord({
      categoryId: 'run',
      startTime: '2026-12-12T18:00:00',
      endTime: '2026-12-12T19:00:00'
    }, '2026-12-12T20:00:00')
  ];
  const overview = buildOverviewViews(records, {
    selectedDateKey: '2026-07-02',
    year: 2026,
    monthIndex: 6,
    today: new Date(2026, 6, 2, 12)
  });
  const homeData = {
    selectedDateKey: '2026-07-02',
    selectedDateLabel: '7月2日',
    currentYear: 2026,
    monthLabel: overview.monthView.monthLabel,
    overviewSummary: overview.monthView.summary,
    dayView: overview.dayView,
    weekView: overview.weekView,
    monthView: overview.monthView,
    yearView: overview.yearView,
    monthExerciseTotals: overview.monthView.exerciseTotals,
    rangeExerciseTotals: overview.weekView.exerciseTotals
  };

  assert.strictEqual(typeof buildPosterModel, 'function');

  const day = buildPosterModel('day', homeData);
  assert.strictEqual(day.mode, 'day');
  assert.strictEqual(day.layout, 'share-stat-poster');
  assert.strictEqual(day.title, '7月2日运动记录');
  assert.strictEqual(day.heroMetric.label, '运动分钟');
  assert.strictEqual(day.heroMetric.value, '45');
  assert.strictEqual(day.visualTone, 'premium-stat');
  assert.deepStrictEqual(day.metrics.map(item => item.label), ['次数', '分钟', '活跃']);
  assert.strictEqual(day.sections.find(section => section.type === 'session-bubbles').items[0].title, '跑步');

  const week = buildPosterModel('week', homeData);
  assert.strictEqual(week.title, '本周运动海报');
  assert.strictEqual(week.subtitle, '6月29日 - 7月5日');
  assert.strictEqual(week.heroMetric.label, '本周分钟');
  assert.strictEqual(week.sections.find(section => section.type === 'activity-ring').value, 2);
  assert.strictEqual(week.sections.find(section => section.type === 'week-bars').items.length, 7);

  const month = buildPosterModel('month', homeData);
  assert.strictEqual(month.title, '2026年7月运动月报');
  assert.strictEqual(month.heroMetric.label, '本月分钟');
  assert.strictEqual(month.sections.find(section => section.type === 'calendar-heatmap').items.length, overview.monthView.weeks.flat().length);
  assert.strictEqual(month.sections.find(section => section.type === 'top-sports').items[0].title, '跑步');

  const year = buildPosterModel('year', homeData);
  assert.strictEqual(year.title, '2026年度运动海报');
  assert.strictEqual(year.heroMetric.label, '年度分钟');
  assert.strictEqual(year.sections.find(section => section.type === 'month-heatmap').items.length, 12);
  assert.ok(year.highlights.some(item => item.includes('最爱')));
});

test('buildPosterModel favors visual share-card data over screenshot copy', () => {
  const records = [
    createExerciseRecord({
      categoryId: 'run',
      startTime: '2026-07-02T06:30:00',
      endTime: '2026-07-02T07:15:00'
    }, '2026-07-02T08:00:00'),
    createExerciseRecord({
      categoryId: 'swim',
      startTime: '2026-07-05T09:00:00',
      endTime: '2026-07-05T09:50:00'
    }, '2026-07-05T10:00:00'),
    createExerciseRecord({
      categoryId: 'strength',
      startTime: '2026-07-06T19:00:00',
      endTime: '2026-07-06T19:35:00'
    }, '2026-07-06T20:00:00')
  ];
  const overview = buildOverviewViews(records, {
    selectedDateKey: '2026-07-02',
    year: 2026,
    monthIndex: 6,
    today: new Date(2026, 6, 2, 12)
  });
  const month = buildPosterModel('month', {
    selectedDateLabel: '7月2日',
    currentYear: 2026,
    monthView: overview.monthView,
    overviewSummary: overview.monthView.summary,
    monthExerciseTotals: overview.monthView.exerciseTotals
  });

  assert.strictEqual(month.layout, 'share-stat-poster');
  assert.strictEqual(month.visualTone, 'premium-stat');
  assert.strictEqual(month.heroMetric.value, '130');
  assert.ok(month.heroMetric.caption.includes('3 次'));
  assert.strictEqual(month.statBadges.length, 3);
  assert.ok(month.statBadges.every(item => item.iconLabel));
  assert.ok(month.sections.some(section => section.type === 'activity-ring'));
  assert.ok(month.sections.some(section => section.type === 'icon-cloud'));
  assert.ok(month.sections.some(section => section.type === 'calendar-heatmap'));
  assert.ok(month.sections.find(section => section.type === 'top-sports').items.every(item => item.iconPath));
  assert.ok(month.highlights.length <= 2);
});

test('buildPosterModel supports empty poster states', () => {
  const overview = buildOverviewViews([], {
    selectedDateKey: '2026-07-02',
    year: 2026,
    monthIndex: 6,
    today: new Date(2026, 6, 2, 12)
  });
  const homeData = {
    selectedDateKey: '2026-07-02',
    selectedDateLabel: '7月2日',
    currentYear: 2026,
    monthLabel: overview.monthView.monthLabel,
    overviewSummary: overview.monthView.summary,
    dayView: overview.dayView,
    weekView: overview.weekView,
    monthView: overview.monthView,
    yearView: overview.yearView,
    monthExerciseTotals: overview.monthView.exerciseTotals,
    rangeExerciseTotals: overview.weekView.exerciseTotals
  };

  assert.strictEqual(typeof buildPosterModel, 'function');

  const day = buildPosterModel('day', homeData);
  assert.strictEqual(day.title, '7月2日休息日');
  assert.ok(day.highlights.includes('今天给身体一点恢复时间'));

  const month = buildPosterModel('month', homeData);
  assert.strictEqual(month.sections.find(section => section.type === 'top-sports').items[0].title, '暂无运动累计');
  assert.strictEqual(month.sections.find(section => section.type === 'icon-cloud').items[0].title, '休息');
});

test('storage default state and exercise categories are ready for first launch', () => {
  const state = storage.loadState();

  assert.deepStrictEqual(state.records, []);
  assert.deepStrictEqual(state.calendarIconOverrides, {});
  assert.strictEqual(state.schemaVersion, 1);
  assert.ok(EXERCISE_CATEGORIES.length >= 18);
  assert.strictEqual(getCategoryById('strength').name, '力量训练');
});

test('custom nav bar style uses status bar and menu button metrics', () => {
  const style = getCustomNavBarStyle({
    getSystemInfoSync() {
      return { statusBarHeight: 59 };
    },
    getMenuButtonBoundingClientRect() {
      return { top: 63, height: 32 };
    }
  });

  assert.strictEqual(style, 'height: 99px; padding-top: 59px;');
  assert.strictEqual(getCustomNavBarStyle(null), '');
});

test('exercise categories expose local generated icon assets', () => {
  for (const category of EXERCISE_CATEGORIES) {
    assert.match(category.iconPath, /^\/assets\/exercise-icons\/[a-z0-9-]+\.png$/);
    assert.strictEqual(
      fs.existsSync(path.join(root, category.iconPath.slice(1))),
      true,
      `${category.id} icon should exist`
    );
  }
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
