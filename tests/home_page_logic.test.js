const assert = require('assert');
const test = require('node:test');

let capturedPage;
let appState;
let redirectUrl;
let toastCalls = [];
let modalCalls = [];
let openSettingCalls = 0;
let canvasTempFilePath = '/tmp/vitality-poster.png';
let saveImageFailure = null;
let canvasDrawCalls = [];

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
    modalCalls.push(options);
    if (options.success) {
      options.success({ confirm: true });
    }
  },
  openSetting() {
    openSettingCalls += 1;
  },
  createCanvasContext(canvasId) {
    return {
      canvasId,
      setFillStyle(value) {
        canvasDrawCalls.push(['setFillStyle', value]);
      },
      fillRect(...args) {
        canvasDrawCalls.push(['fillRect', ...args]);
      },
      setFontSize(value) {
        canvasDrawCalls.push(['setFontSize', value]);
      },
      setTextAlign(value) {
        canvasDrawCalls.push(['setTextAlign', value]);
      },
      setStrokeStyle(value) {
        canvasDrawCalls.push(['setStrokeStyle', value]);
      },
      setLineWidth(value) {
        canvasDrawCalls.push(['setLineWidth', value]);
      },
      fillText(...args) {
        canvasDrawCalls.push(['fillText', ...args]);
      },
      drawImage(...args) {
        canvasDrawCalls.push(['drawImage', ...args]);
      },
      beginPath() {
        canvasDrawCalls.push(['beginPath']);
      },
      arc(...args) {
        canvasDrawCalls.push(['arc', ...args]);
      },
      closePath() {
        canvasDrawCalls.push(['closePath']);
      },
      fill() {
        canvasDrawCalls.push(['fill']);
      },
      stroke() {
        canvasDrawCalls.push(['stroke']);
      },
      draw(_reserve, callback) {
        canvasDrawCalls.push(['draw']);
        if (callback) callback();
      }
    };
  },
  canvasToTempFilePath(options) {
    options.success({ tempFilePath: canvasTempFilePath });
  },
  saveImageToPhotosAlbum(options) {
    if (saveImageFailure) {
      options.fail(saveImageFailure);
      return;
    }
    options.success({});
  },
  getSystemInfoSync() {
    return { statusBarHeight: 59 };
  },
  getMenuButtonBoundingClientRect() {
    return { top: 63, height: 32 };
  }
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
  assert.strictEqual(page.data.navBarStyle, 'height: 99px; padding-top: 59px;');
  assert.strictEqual(page.data.activeTab, 'home');
  assert.strictEqual(page.data.viewMode, 'month');
  assert.strictEqual(page.data.pageTitle, '首页-月度概览');
  assert.strictEqual(page.data.overviewSubtitle, '2026年7月 Activity Review');
  assert.deepStrictEqual(page.data.overviewSummary, {
    totalWorkouts: 2,
    totalMinutes: 75,
    favoriteCategoryName: '跑步',
    activeDays: 1
  });
  assert.strictEqual(page.data.monthSummary.totalWorkouts, 2);
  assert.strictEqual(page.data.monthSummary.totalMinutes, 75);
  assert.deepStrictEqual(
    page.data.monthExerciseTotals.map(item => ({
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
        totalMinutes: 30,
        recordCount: 1
      }
    ]
  );
  assert.strictEqual(page.data.selectedDayRecords.length, 2);
  assert.strictEqual(page.data.monthView.weeks.flat().find(day => day.dateKey === '2026-07-02').recordCount, 2);
  assert.strictEqual(page.data.monthView.weeks.flat().find(day => day.dateKey === '2026-07-02').primaryRecordId, 'run-long');
  assert.strictEqual(page.data.showRepresentativeActions, true);
  assert.strictEqual(page.data.showFloatingAdd, false);
  assert.strictEqual(page.data.selectedDayRecords.find(record => record.id === 'run-long').isRepresentativeIcon, true);
  assert.strictEqual(page.data.selectedDayRecords.find(record => record.id === 'run-long').canChooseRepresentativeIcon, false);
  assert.strictEqual(page.data.selectedDayRecords.find(record => record.id === 'yoga-short').canChooseRepresentativeIcon, true);
});

test('home page shows floating add for an empty selected day and opens log with that date', () => {
  appState = {
    records: [],
    schemaVersion: 1,
    calendarIconOverrides: {}
  };
  redirectUrl = '';

  const page = createPage();
  page.onLoad({ view: 'month', date: '2026-07-08', today: '2026-07-02T12:00:00' });

  assert.deepStrictEqual(page.data.selectedDayRecords, []);
  assert.strictEqual(page.data.showFloatingAdd, true);

  page.onAddRecord();

  assert.strictEqual(redirectUrl, '/pages/log/log?date=2026-07-08');
});

test('home page shows floating add when day view has no records', () => {
  appState = {
    records: [],
    schemaVersion: 1,
    calendarIconOverrides: {}
  };

  const page = createPage();
  page.onLoad({ view: 'day', date: '2026-07-08', today: '2026-07-02T12:00:00' });

  assert.deepStrictEqual(page.data.dayView.records, []);
  assert.strictEqual(page.data.showFloatingAdd, true);
});

test('home page opens selected day records for editing from month view', () => {
  appState = {
    records: [
      createExerciseRecord({
        id: 'run-long',
        categoryId: 'run',
        startTime: '2026-07-02T18:30:00',
        endTime: '2026-07-02T19:15:00'
      }, '2026-07-02T20:00:00')
    ],
    schemaVersion: 1,
    calendarIconOverrides: {}
  };
  redirectUrl = '';

  const page = createPage();
  page.onLoad({ view: 'month', date: '2026-07-02', today: '2026-07-02T12:00:00' });
  page.onEditRecord({ currentTarget: { dataset: { id: 'run-long' } } });

  assert.strictEqual(redirectUrl, '/pages/log/log?date=2026-07-02&recordId=run-long');
});

test('home page opens edit or delete actions from horizontal swipes', () => {
  appState = {
    records: [
      createExerciseRecord({
        id: 'run-long',
        categoryId: 'run',
        startTime: '2026-07-02T18:30:00',
        endTime: '2026-07-02T19:15:00'
      }, '2026-07-02T20:00:00')
    ],
    schemaVersion: 1,
    calendarIconOverrides: {}
  };

  const page = createPage();
  page.onLoad({ view: 'month', date: '2026-07-02', today: '2026-07-02T12:00:00' });
  page.onRecordTouchStart({
    currentTarget: { dataset: { id: 'run-long' } },
    touches: [{ clientX: 80, clientY: 10 }]
  });
  page.onRecordTouchEnd({
    currentTarget: { dataset: { id: 'run-long' } },
    changedTouches: [{ clientX: 130, clientY: 12 }]
  });

  assert.strictEqual(page.data.openSwipeRecordId, 'run-long');
  assert.strictEqual(page.data.openSwipeAction, 'edit');

  page.onRecordTouchStart({
    currentTarget: { dataset: { id: 'run-long' } },
    touches: [{ clientX: 130, clientY: 10 }]
  });
  page.onRecordTouchEnd({
    currentTarget: { dataset: { id: 'run-long' } },
    changedTouches: [{ clientX: 80, clientY: 12 }]
  });

  assert.strictEqual(page.data.openSwipeRecordId, 'run-long');
  assert.strictEqual(page.data.openSwipeAction, 'delete');
});

test('home page deletes a selected day record and refreshes month aggregates', () => {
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
    calendarIconOverrides: {
      '2026-07-02': 'run-long'
    }
  };
  toastCalls = [];

  const page = createPage();
  page.onLoad({ view: 'month', date: '2026-07-02', today: '2026-07-02T12:00:00' });
  page.onDeleteRecord({ currentTarget: { dataset: { id: 'run-long' } } });

  assert.deepStrictEqual(appState.records.map(record => record.id), ['yoga-short']);
  assert.deepStrictEqual(appState.calendarIconOverrides, {});
  assert.strictEqual(page.data.selectedDayRecords.length, 1);
  assert.strictEqual(page.data.monthSummary.totalWorkouts, 1);
  assert.strictEqual(page.data.monthExerciseTotals[0].categoryName, '瑜伽');
  assert.strictEqual(page.data.openSwipeRecordId, '');
  assert.strictEqual(toastCalls[0].title, '已删除');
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

test('home page top overview title and summary follow view mode tabs', () => {
  appState = {
    records: [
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
    ],
    schemaVersion: 1,
    calendarIconOverrides: {}
  };

  const page = createPage();
  page.onLoad({ view: 'day', date: '2026-07-02', today: '2026-07-02T12:00:00' });

  assert.strictEqual(page.data.pageTitle, '首页-日度概览');
  assert.strictEqual(page.data.overviewSubtitle, '7月2日 Activity Review');
  assert.deepStrictEqual(page.data.overviewSummary, {
    totalWorkouts: 1,
    totalMinutes: 45,
    favoriteCategoryName: '跑步',
    activeDays: 1
  });

  page.onChangeView({ currentTarget: { dataset: { mode: 'week' } } });

  assert.strictEqual(page.data.pageTitle, '首页-周度概览');
  assert.strictEqual(page.data.overviewSubtitle, '6月29日 - 7月5日 Activity Review');
  assert.deepStrictEqual(page.data.overviewSummary, {
    totalWorkouts: 2,
    totalMinutes: 85,
    favoriteCategoryName: '跑步',
    activeDays: 2
  });

  page.onChangeView({ currentTarget: { dataset: { mode: 'year' } } });

  assert.strictEqual(page.data.pageTitle, '首页-年度概览');
  assert.strictEqual(page.data.overviewSubtitle, '2026全年 Activity Review');
  assert.deepStrictEqual(page.data.overviewSummary, {
    totalWorkouts: 3,
    totalMinutes: 145,
    favoriteCategoryName: '跑步',
    activeDays: 3
  });
});

test('home page shows exercise totals instead of selected day records for week and year views', () => {
  appState = {
    records: [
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
    ],
    schemaVersion: 1,
    calendarIconOverrides: {}
  };

  const page = createPage();
  page.onLoad({ view: 'week', date: '2026-07-02', today: '2026-07-02T12:00:00' });

  assert.strictEqual(page.data.rangeExerciseTotalsTitle, '本周运动累计');
  assert.deepStrictEqual(
    page.data.rangeExerciseTotals.map(item => ({
      categoryName: item.categoryName,
      totalMinutes: item.totalMinutes
    })),
    [
      {
        categoryName: '跑步',
        totalMinutes: 45
      },
      {
        categoryName: '瑜伽',
        totalMinutes: 40
      }
    ]
  );

  page.onChangeView({ currentTarget: { dataset: { mode: 'year' } } });

  assert.strictEqual(page.data.rangeExerciseTotalsTitle, '全年运动累计');
  assert.deepStrictEqual(
    page.data.rangeExerciseTotals.map(item => ({
      categoryName: item.categoryName,
      totalMinutes: item.totalMinutes
    })),
    [
      {
        categoryName: '跑步',
        totalMinutes: 105
      },
      {
        categoryName: '瑜伽',
        totalMinutes: 40
      }
    ]
  );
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

test('home page generates a poster preview for the current view', () => {
  appState = {
    records: [
      createExerciseRecord({
        id: 'run-long',
        categoryId: 'run',
        startTime: '2026-07-02T18:00:00',
        endTime: '2026-07-02T19:00:00'
      }, '2026-07-02T20:00:00')
    ],
    schemaVersion: 1,
    calendarIconOverrides: {}
  };
  canvasDrawCalls = [];
  canvasTempFilePath = '/tmp/month-poster.png';

  const page = createPage();
  page.onLoad({ view: 'month', date: '2026-07-02', today: '2026-07-02T12:00:00' });
  page.onGeneratePoster();

  assert.strictEqual(page.data.posterModel.mode, 'month');
  assert.strictEqual(page.data.posterModel.layout, 'share-stat-poster');
  assert.strictEqual(page.data.posterPreviewPath, '/tmp/month-poster.png');
  assert.strictEqual(page.data.showPosterPreview, true);
  assert.strictEqual(page.data.isPosterGenerating, false);
  assert.ok(canvasDrawCalls.some(call => call[0] === 'fillText' && String(call[1]).includes('运动月报')));
  assert.ok(canvasDrawCalls.some(call => call[0] === 'setFontSize' && call[1] >= 112));
  assert.ok(canvasDrawCalls.some(call => call[0] === 'drawImage' && String(call[1]).includes('/assets/exercise-icons/')));
  assert.ok(canvasDrawCalls.filter(call => call[0] === 'arc').length >= 8);

  const textCalls = canvasDrawCalls.filter(call => call[0] === 'fillText');
  const footer = textCalls.find(call => call[1] === 'Generated by Vitality');
  assert.ok(footer && footer[3] >= 1300);
  assert.strictEqual(textCalls.some(call => call[1] === '运动图标'), false);
  assert.strictEqual(textCalls.some(call => call[1] === '运动累计'), false);
  assert.strictEqual(textCalls.some(call => call[3] > 1220 && call[1] !== 'Generated by Vitality'), false);
  assert.ok(textCalls.length <= 24);
});

test('home page can close poster preview', () => {
  const page = createPage();
  page.setData({
    showPosterPreview: true,
    posterPreviewPath: '/tmp/poster.png'
  });

  page.onClosePosterPreview();

  assert.strictEqual(page.data.showPosterPreview, false);
});

test('home page saves poster preview and reports failures', () => {
  const page = createPage();
  toastCalls = [];
  modalCalls = [];
  openSettingCalls = 0;

  page.setData({ posterPreviewPath: '/tmp/poster.png' });
  saveImageFailure = null;
  page.onSavePoster();
  assert.strictEqual(toastCalls[0].title, '已保存到相册');

  toastCalls = [];
  saveImageFailure = { errMsg: 'saveImageToPhotosAlbum:fail system error' };
  page.onSavePoster();
  assert.strictEqual(toastCalls[0].title, '保存失败');

  toastCalls = [];
  modalCalls = [];
  saveImageFailure = { errMsg: 'saveImageToPhotosAlbum:fail auth deny' };
  page.onSavePoster();
  assert.strictEqual(modalCalls[0].title, '需要相册权限');
  assert.strictEqual(openSettingCalls, 1);
});
