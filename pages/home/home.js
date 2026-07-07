const { addMonths, formatDateLabel, toDateKey } = require('../../utils/date');
const { getCustomNavBarStyle } = require('../../utils/navigation');
const { buildPosterModel } = require('../../utils/poster');
const { deleteRecord, getRecordsForDate } = require('../../utils/records');
const { buildOverviewViews } = require('../../utils/stats');

const POSTER_WIDTH = 750;
const POSTER_HEIGHT = 1334;

const VIEW_MODES = [
  { id: 'day', label: '日' },
  { id: 'week', label: '周' },
  { id: 'month', label: '月' },
  { id: 'year', label: '年' }
];

const EMPTY_MONTH_SUMMARY = {
  totalWorkouts: 0,
  totalMinutes: 0,
  favoriteCategoryName: '暂无',
  activeDays: 0
};

const EMPTY_OVERVIEW_SUMMARY = {
  totalWorkouts: 0,
  totalMinutes: 0,
  favoriteCategoryName: '暂无',
  activeDays: 0
};

const VIEW_OVERVIEW_LABELS = {
  day: '日度',
  week: '周度',
  month: '月度',
  year: '年度'
};

const EMPTY_VIEW_MODELS = {
  dayView: {
    title: '今日记录',
    dateKey: '',
    totalWorkouts: 0,
    totalMinutes: 0,
    activeDays: 0,
    exerciseTotals: [],
    records: [],
    slots: [],
    emptyText: '这一天还没有运动记录'
  },
  weekView: {
    title: '本周活动',
    rangeLabel: '',
    totalWorkouts: 0,
    totalMinutes: 0,
    activeDays: 0,
    exerciseTotals: [],
    days: []
  },
  monthView: {
    monthLabel: '',
    summary: EMPTY_MONTH_SUMMARY,
    exerciseTotals: [],
    weeks: []
  },
  yearView: {
    title: '全年热力',
    totalWorkouts: 0,
    totalMinutes: 0,
    favoriteCategoryName: '暂无',
    longestStreak: 0,
    activeDays: 0,
    exerciseTotals: [],
    months: []
  }
};

function getFitnessState() {
  const app = getApp();
  return app && app.getState
    ? app.getState()
    : { records: [], schemaVersion: 1, customCategories: [], calendarIconOverrides: {} };
}

function setFitnessState(nextState) {
  const app = getApp();
  if (app && app.setState) {
    app.setState(nextState);
  }
}

function isValidViewMode(mode) {
  return VIEW_MODES.some(item => item.id === mode);
}

function getDateFromKey(dateKey) {
  return new Date(`${dateKey}T12:00:00`);
}

function findDateCell(monthView, dateKey) {
  const weeks = monthView.weeks || [];
  for (const week of weeks) {
    const cell = week.find(item => item.dateKey === dateKey);
    if (cell) return cell;
  }
  return null;
}

function markRepresentativeRecord(records, representativeIconRecordId, showRepresentativeActions) {
  return records.map(record => ({
    ...record,
    isRepresentativeIcon: record.id === representativeIconRecordId,
    canChooseRepresentativeIcon: showRepresentativeActions && record.id !== representativeIconRecordId
  }));
}

function getFavoriteFromTotals(exerciseTotals, fallback = '暂无') {
  const favorite = (exerciseTotals || [])[0];
  return favorite ? favorite.categoryName : fallback;
}

function buildTopOverview(viewMode, overview, selectedDateLabel, year) {
  const label = VIEW_OVERVIEW_LABELS[viewMode] || VIEW_OVERVIEW_LABELS.month;
  const pageTitle = `首页-${label}概览`;

  if (viewMode === 'day') {
    const view = overview.dayView;
    return {
      pageTitle,
      overviewSubtitle: `${selectedDateLabel} Activity Review`,
      overviewSummary: {
        totalWorkouts: view.totalWorkouts || 0,
        totalMinutes: view.totalMinutes || 0,
        favoriteCategoryName: getFavoriteFromTotals(view.exerciseTotals),
        activeDays: view.activeDays || 0
      }
    };
  }

  if (viewMode === 'week') {
    const view = overview.weekView;
    return {
      pageTitle,
      overviewSubtitle: `${view.rangeLabel} Activity Review`,
      overviewSummary: {
        totalWorkouts: view.totalWorkouts || 0,
        totalMinutes: view.totalMinutes || 0,
        favoriteCategoryName: getFavoriteFromTotals(view.exerciseTotals),
        activeDays: view.activeDays || 0
      }
    };
  }

  if (viewMode === 'year') {
    const view = overview.yearView;
    return {
      pageTitle,
      overviewSubtitle: `${year}全年 Activity Review`,
      overviewSummary: {
        totalWorkouts: view.totalWorkouts || 0,
        totalMinutes: view.totalMinutes || 0,
        favoriteCategoryName: view.favoriteCategoryName || getFavoriteFromTotals(view.exerciseTotals),
        activeDays: view.activeDays || 0
      }
    };
  }

  const month = overview.monthView;
  const summary = month.summary || EMPTY_OVERVIEW_SUMMARY;
  return {
    pageTitle,
    overviewSubtitle: `${month.monthLabel} Activity Review`,
    overviewSummary: {
      totalWorkouts: summary.totalWorkouts || 0,
      totalMinutes: summary.totalMinutes || 0,
      favoriteCategoryName: summary.favoriteCategoryName || '暂无',
      activeDays: summary.activeDays || 0
    }
  };
}

function callCanvas(ctx, method, ...args) {
  if (ctx && typeof ctx[method] === 'function') {
    ctx[method](...args);
  }
}

function fillText(ctx, text, x, y, size, color = '#191c1e', align = 'left') {
  callCanvas(ctx, 'setFillStyle', color);
  callCanvas(ctx, 'setFontSize', size);
  callCanvas(ctx, 'setTextAlign', align);
  callCanvas(ctx, 'fillText', String(text), x, y);
}

function fillRoundBadge(ctx, x, y, size, text, color = '#4c5b71') {
  callCanvas(ctx, 'setFillStyle', color);
  callCanvas(ctx, 'beginPath');
  callCanvas(ctx, 'arc', x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  callCanvas(ctx, 'closePath');
  callCanvas(ctx, 'fill');
  fillText(ctx, text, x + size / 2, y + size / 2 + 9, 24, '#ffffff', 'center');
}

function drawCard(ctx, x, y, width, height, fill = '#ffffff') {
  callCanvas(ctx, 'setFillStyle', fill);
  callCanvas(ctx, 'fillRect', x, y, width, height);
}

function shortText(value, length = 4) {
  const text = String(value || '');
  return text.length > length ? text.slice(0, length) : text;
}

function drawSportIcon(ctx, item, centerX, centerY, size, fill = '#f2ead8') {
  callCanvas(ctx, 'setFillStyle', fill);
  callCanvas(ctx, 'beginPath');
  callCanvas(ctx, 'arc', centerX, centerY, size / 2, 0, Math.PI * 2);
  callCanvas(ctx, 'closePath');
  callCanvas(ctx, 'fill');

  if (item && item.iconPath && typeof ctx.drawImage === 'function') {
    const iconSize = Math.round(size * 0.78);
    callCanvas(ctx, 'drawImage', item.iconPath, centerX - iconSize / 2, centerY - iconSize / 2, iconSize, iconSize);
    return;
  }

  fillText(ctx, item && item.iconLabel ? item.iconLabel : '动', centerX, centerY + size * 0.12, Math.round(size * 0.38), '#4c5b71', 'center');
}

function drawStatDot(ctx, item, centerX, centerY, size, fill = '#f2ead8') {
  if (item && item.iconPath) {
    drawSportIcon(ctx, item, centerX, centerY, size, fill);
    return;
  }
  callCanvas(ctx, 'setFillStyle', fill);
  callCanvas(ctx, 'beginPath');
  callCanvas(ctx, 'arc', centerX, centerY, size / 2, 0, Math.PI * 2);
  callCanvas(ctx, 'closePath');
  callCanvas(ctx, 'fill');
}

function drawProgressRing(ctx, centerX, centerY, radius, percent, color = '#d8b66a') {
  const start = -Math.PI / 2;
  const end = start + Math.PI * 2 * Math.max(0, Math.min(percent || 0, 100)) / 100;
  callCanvas(ctx, 'setLineWidth', 14);
  callCanvas(ctx, 'setLineCap', 'round');
  callCanvas(ctx, 'setStrokeStyle', 'rgba(255, 255, 255, 0.18)');
  callCanvas(ctx, 'beginPath');
  callCanvas(ctx, 'arc', centerX, centerY, radius, 0, Math.PI * 2);
  callCanvas(ctx, 'stroke');
  callCanvas(ctx, 'setStrokeStyle', color);
  callCanvas(ctx, 'beginPath');
  callCanvas(ctx, 'arc', centerX, centerY, radius, start, end);
  callCanvas(ctx, 'stroke');
}

function sectionByType(model, type) {
  return (model.sections || []).find(section => section.type === type) || null;
}

function drawStatBadges(ctx, badges, theme) {
  (badges || []).slice(0, 3).forEach((item, index) => {
    const x = 70 + index * 205;
    drawCard(ctx, x, 456, 176, 82, 'rgba(255, 255, 255, 0.08)');
    drawStatDot(ctx, item, x + 36, 497, 38, 'rgba(216, 182, 106, 0.22)');
    fillText(ctx, shortText(item.value), x + 68, 494, 26, '#ffffff');
    fillText(ctx, item.unit || item.label, x + 68, 522, 18, theme.accent || '#d8b66a');
  });
}

function drawReportHero(ctx, model) {
  const theme = model.theme || {};
  const ring = sectionByType(model, 'activity-ring') || {};
  const hero = model.heroMetric || {};
  drawCard(ctx, 32, 32, 686, 518, theme.hero || '#171b22');
  drawCard(ctx, 32, 550, 686, 16, theme.accent || '#d8b66a');
  fillText(ctx, 'VITALITY REPORT', 70, 94, 22, theme.accent || '#d8b66a');
  fillText(ctx, model.title, 70, 148, 38, '#ffffff');
  fillText(ctx, model.subtitle, 70, 188, 22, 'rgba(255, 255, 255, 0.58)');
  fillText(ctx, hero.value || '0', 70, 344, 128, '#ffffff');
  fillText(ctx, hero.unit || 'min', 346, 322, 32, theme.accent || '#d8b66a');
  fillText(ctx, hero.label || '运动分钟', 78, 394, 24, 'rgba(255, 255, 255, 0.72)');
  fillText(ctx, hero.caption || '', 78, 430, 24, theme.accent || '#d8b66a');
  drawSportIcon(ctx, hero, 572, 170, 120, 'rgba(216, 182, 106, 0.18)');
  drawProgressRing(ctx, 572, 346, 78, ring.percent || 0, theme.accent || '#d8b66a');
  fillText(ctx, `${ring.percent || 0}%`, 572, 358, 36, '#ffffff', 'center');
  drawStatBadges(ctx, model.statBadges || [], theme);
}

function drawIconCloud(ctx, section, y) {
  const items = section ? section.items || [] : [];
  const positions = [
    [104, y + 54, 52],
    [180, y + 36, 66],
    [270, y + 64, 46],
    [352, y + 38, 58],
    [438, y + 66, 48],
    [520, y + 42, 62]
  ];
  positions.forEach((position, index) => {
    const item = items[index % Math.max(items.length, 1)] || { iconLabel: '动' };
    drawSportIcon(ctx, item, position[0], position[1], position[2], index % 2 ? '#edf1f4' : '#f2ead8');
  });
}

function drawSessionBubbles(ctx, section, y) {
  const items = (section.items || []).slice(0, 5);
  const max = Math.max(...items.map(item => Number(item.rawValue || item.durationMinutes) || 0), 1);
  items.forEach((item, index) => {
    const size = 62 + Math.round(((Number(item.rawValue || item.durationMinutes) || 0) / max) * 54);
    const x = 116 + index * 122;
    const bubbleY = y + 98 + (index % 2) * 26;
    drawSportIcon(ctx, item, x, bubbleY, size, index % 2 ? '#edf1f4' : '#f2ead8');
    fillText(ctx, `${item.rawValue || 0}`, x, bubbleY + size / 2 + 28, 20, '#4c5b71', 'center');
  });
}

function drawWeekBars(ctx, section, y) {
  const items = (section.items || []).slice(0, 7);
  const max = Math.max(...items.map(item => Number(item.rawValue || item.value) || 0), 1);
  items.forEach((item, index) => {
    const x = 88 + index * 82;
    const minutes = Number(item.rawValue || item.value) || 0;
    const barHeight = Math.max(22, Math.round((minutes / max) * 172));
    callCanvas(ctx, 'setFillStyle', item.count ? '#4c5b71' : '#dfe5ec');
    callCanvas(ctx, 'fillRect', x, y + 210 - barHeight, 42, barHeight);
    if (item.count) {
      drawSportIcon(ctx, item, x + 21, y + 210 - barHeight - 24, 34, '#f2ead8');
    }
    fillText(ctx, item.title, x + 21, y + 246, 19, '#74777d', 'center');
  });
}

function drawCalendarHeatmap(ctx, section, y) {
  (section.items || []).slice(0, 42).forEach((item, index) => {
    const col = index % 7;
    const row = Math.floor(index / 7);
    const x = 76 + col * 84;
    const cellY = y + 38 + row * 38;
    const active = item.count > 0;
    const fill = active ? '#4c5b71' : item.inMonth ? '#e8edf3' : '#f7f9fb';
    callCanvas(ctx, 'setFillStyle', fill);
    callCanvas(ctx, 'fillRect', x, cellY, 46, 28);
    if (active && item.iconPath) {
      drawSportIcon(ctx, item, x + 23, cellY + 14, 30, '#f2ead8');
    }
  });
}

function drawMonthHeatmap(ctx, section, y) {
  (section.items || []).slice(0, 12).forEach((item, index) => {
    const col = index % 4;
    const row = Math.floor(index / 4);
    const x = 82 + col * 148;
    const cellY = y + 46 + row * 58;
    const active = item.count > 0;
    callCanvas(ctx, 'setFillStyle', active ? '#4c5b71' : '#e8edf3');
    callCanvas(ctx, 'fillRect', x, cellY, 112, 38);
    fillText(ctx, item.title, x + 56, cellY + 26, 20, active ? '#ffffff' : '#74777d', 'center');
  });
}

function drawMedalStats(ctx, model, y) {
  const badges = (model.statBadges || []).slice(0, 3);
  badges.forEach((item, index) => {
    const x = 68 + index * 206;
    drawCard(ctx, x, y, 178, 162, '#ffffff');
    drawStatDot(ctx, item, x + 89, y + 54, 58, index === 0 ? '#f2ead8' : '#edf1f4');
    fillText(ctx, shortText(item.value), x + 89, y + 112, 30, '#191c1e', 'center');
    fillText(ctx, item.unit || item.label, x + 89, y + 142, 20, '#74777d', 'center');
  });
}

function drawPosterModel(ctx, model) {
  const theme = model.theme || {};
  callCanvas(ctx, 'setFillStyle', theme.background || '#f4f6f8');
  callCanvas(ctx, 'fillRect', 0, 0, POSTER_WIDTH, POSTER_HEIGHT);
  drawReportHero(ctx, model);
  drawIconCloud(ctx, sectionByType(model, 'icon-cloud'), 618);

  const chart = sectionByType(model, 'calendar-heatmap')
    || sectionByType(model, 'week-bars')
    || sectionByType(model, 'month-heatmap')
    || sectionByType(model, 'session-bubbles');
  if (chart && chart.type === 'calendar-heatmap') {
    drawCalendarHeatmap(ctx, chart, 736);
  } else if (chart && chart.type === 'week-bars') {
    drawWeekBars(ctx, chart, 706);
  } else if (chart && chart.type === 'month-heatmap') {
    drawMonthHeatmap(ctx, chart, 748);
  } else if (chart) {
    drawSessionBubbles(ctx, chart, 760);
  }

  drawMedalStats(ctx, model, 1014);
  fillText(ctx, 'Generated by Vitality', 680, 1310, 20, '#74777d', 'right');
}

Page({
  data: {
    activeTab: 'home',
    brandName: 'Vitality',
    navBarStyle: '',
    viewModes: VIEW_MODES,
    viewMode: 'month',
    currentYear: 0,
    currentMonthIndex: 0,
    selectedDateKey: '',
    selectedDateLabel: '',
    calendarWeeks: [],
    monthLabel: '',
    monthSummary: EMPTY_MONTH_SUMMARY,
    pageTitle: '首页-月度概览',
    overviewSubtitle: '',
    overviewSummary: EMPTY_OVERVIEW_SUMMARY,
    viewInsight: {
      title: '月视图',
      description: '0 次运动 · 0 分钟 · 最常练 暂无'
    },
    dayView: EMPTY_VIEW_MODELS.dayView,
    weekView: EMPTY_VIEW_MODELS.weekView,
    monthView: EMPTY_VIEW_MODELS.monthView,
    yearView: EMPTY_VIEW_MODELS.yearView,
    monthExerciseTotals: [],
    rangeExerciseTotals: [],
    rangeExerciseTotalsTitle: '本周运动累计',
    selectedDayRecords: [],
    representativeIconRecordId: '',
    showRepresentativeActions: false,
    showFloatingAdd: false,
    posterModel: null,
    posterPreviewPath: '',
    showPosterPreview: false,
    isPosterGenerating: false,
    openSwipeRecordId: '',
    openSwipeAction: ''
  },

  onLoad(options = {}) {
    const today = options.today ? new Date(options.today) : new Date();
    const selectedDate = options.date ? getDateFromKey(options.date) : today;
    const selectedDateKey = toDateKey(selectedDate);
    this.today = today;
    this.setData({
      currentYear: selectedDate.getFullYear(),
      currentMonthIndex: selectedDate.getMonth(),
      selectedDateKey,
      viewMode: isValidViewMode(options.view) ? options.view : 'month',
      navBarStyle: getCustomNavBarStyle()
    });
    this.refreshOverview();
  },

  onShow() {
    if (this.data.selectedDateKey) {
      this.refreshOverview();
    }
  },

  refreshOverview() {
    const state = getFitnessState();
    const records = state.records || [];
    const overview = buildOverviewViews(records, {
      selectedDateKey: this.data.selectedDateKey,
      year: this.data.currentYear,
      monthIndex: this.data.currentMonthIndex,
      today: this.today || new Date(),
      calendarIconOverrides: state.calendarIconOverrides || {}
    });
    const selectedCell = findDateCell(overview.monthView, this.data.selectedDateKey);
    const representativeIconRecordId = selectedCell ? selectedCell.primaryRecordId : '';
    const dateRecords = getRecordsForDate(records, this.data.selectedDateKey);
    const showRepresentativeActions = dateRecords.length > 1;
    const selectedDayRecords = markRepresentativeRecord(
      dateRecords,
      representativeIconRecordId,
      showRepresentativeActions
    );
    const activeView = overview[`${this.data.viewMode}View`] || overview.monthView;
    const isYearView = this.data.viewMode === 'year';
    const isWeekView = this.data.viewMode === 'week';
    const selectedDateLabel = formatDateLabel(this.data.selectedDateKey);
    const topOverview = buildTopOverview(
      this.data.viewMode,
      overview,
      selectedDateLabel,
      this.data.currentYear
    );
    const showFloatingAdd = (this.data.viewMode === 'month' && selectedDayRecords.length === 0)
      || (this.data.viewMode === 'day' && (overview.dayView.records || []).length === 0);

    this.setData({
      calendarWeeks: overview.monthView.weeks,
      monthLabel: overview.monthView.monthLabel,
      monthSummary: overview.monthView.summary,
      monthExerciseTotals: overview.monthView.exerciseTotals || [],
      rangeExerciseTotals: isYearView
        ? (overview.yearView.exerciseTotals || [])
        : (overview.weekView.exerciseTotals || []),
      rangeExerciseTotalsTitle: isYearView ? '全年运动累计' : '本周运动累计',
      pageTitle: topOverview.pageTitle,
      overviewSubtitle: topOverview.overviewSubtitle,
      overviewSummary: topOverview.overviewSummary,
      selectedDateLabel,
      viewInsight: {
        title: activeView.title || '月视图',
        description: `${activeView.totalWorkouts || activeView.summary?.totalWorkouts || 0} 次运动 · ${activeView.totalMinutes || activeView.summary?.totalMinutes || 0} 分钟 · ${activeView.activeDays || activeView.summary?.activeDays || 0} 天活跃`
      },
      dayView: overview.dayView,
      weekView: overview.weekView,
      monthView: overview.monthView,
      yearView: overview.yearView,
      selectedDayRecords,
      representativeIconRecordId,
      showRepresentativeActions,
      showFloatingAdd
    });
  },

  onChangeView(event) {
    const mode = event.currentTarget.dataset.mode;
    this.setData({ viewMode: mode });
    this.refreshOverview();
  },

  onPrevMonth() {
    const next = addMonths(this.data.currentYear, this.data.currentMonthIndex, -1);
    const selectedDateKey = `${next.year}-${String(next.monthIndex + 1).padStart(2, '0')}-01`;
    this.setData({
      currentYear: next.year,
      currentMonthIndex: next.monthIndex,
      selectedDateKey,
      openSwipeRecordId: '',
      openSwipeAction: ''
    });
    this.refreshOverview();
  },

  onNextMonth() {
    const next = addMonths(this.data.currentYear, this.data.currentMonthIndex, 1);
    const selectedDateKey = `${next.year}-${String(next.monthIndex + 1).padStart(2, '0')}-01`;
    this.setData({
      currentYear: next.year,
      currentMonthIndex: next.monthIndex,
      selectedDateKey,
      openSwipeRecordId: '',
      openSwipeAction: ''
    });
    this.refreshOverview();
  },

  onSelectDate(event) {
    const dateKey = event.currentTarget.dataset.date;
    this.setData({
      selectedDateKey: dateKey,
      openSwipeRecordId: '',
      openSwipeAction: ''
    });
    this.refreshOverview();
  },

  onChooseRepresentativeIcon(event) {
    const recordId = event.currentTarget.dataset.id;
    const dateKey = event.currentTarget.dataset.date || this.data.selectedDateKey;
    const state = getFitnessState();
    const isDateRecord = getRecordsForDate(state.records || [], dateKey).some(record => record.id === recordId);

    if (!recordId || !isDateRecord) {
      wx.showToast({ title: '请选择当天记录', icon: 'none' });
      return;
    }

    setFitnessState({
      ...state,
      calendarIconOverrides: {
        ...(state.calendarIconOverrides || {}),
        [dateKey]: recordId
      }
    });
    this.refreshOverview();
    wx.showToast({ title: '已更新', icon: 'success' });
  },

  onRecordTouchStart(event) {
    const touch = event.touches && event.touches[0];
    this.swipeStartX = touch ? touch.clientX : 0;
    this.swipeStartY = touch ? touch.clientY : 0;
    this.swipeRecordId = event.currentTarget.dataset.id || '';
  },

  onRecordTouchEnd(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    const recordId = event.currentTarget.dataset.id || this.swipeRecordId;
    if (!touch || !recordId) return;

    const deltaX = touch.clientX - (this.swipeStartX || 0);
    const deltaY = touch.clientY - (this.swipeStartY || 0);
    if (Math.abs(deltaY) > Math.abs(deltaX)) return;

    if (Math.abs(deltaX) < 30) {
      this.setData({ openSwipeRecordId: '', openSwipeAction: '' });
      return;
    }

    this.setData({
      openSwipeRecordId: recordId,
      openSwipeAction: deltaX > 0 ? 'edit' : 'delete'
    });
  },

  onEditRecord(event) {
    const recordId = event.currentTarget.dataset.id;
    const action = event.currentTarget.dataset.action;
    if (!recordId) return;
    if (this.data.openSwipeRecordId === recordId && action !== 'swipe-edit') {
      this.setData({ openSwipeRecordId: '', openSwipeAction: '' });
      return;
    }
    wx.redirectTo({ url: `/pages/log/log?date=${this.data.selectedDateKey}&recordId=${recordId}` });
  },

  onDeleteRecord(event) {
    const recordId = event.currentTarget.dataset.id;
    if (!recordId) return;

    const remove = () => {
      const state = getFitnessState();
      setFitnessState(deleteRecord(state, recordId));
      this.setData({ openSwipeRecordId: '', openSwipeAction: '' });
      this.refreshOverview();
      wx.showToast({ title: '已删除', icon: 'success' });
    };

    if (wx.showModal) {
      wx.showModal({
        title: '删除记录',
        content: '确认删除这条运动记录？',
        success: result => {
          if (result.confirm) remove();
        }
      });
    } else {
      remove();
    }
  },

  onAddRecord() {
    wx.redirectTo({ url: `/pages/log/log?date=${this.data.selectedDateKey}` });
  },

  onGeneratePoster() {
    if (!wx.createCanvasContext || !wx.canvasToTempFilePath) {
      wx.showToast({ title: '当前环境不支持海报', icon: 'none' });
      return;
    }

    const posterModel = buildPosterModel(this.data.viewMode, this.data);
    this.setData({
      posterModel,
      isPosterGenerating: true
    });

    const ctx = wx.createCanvasContext('posterCanvas', this);
    drawPosterModel(ctx, posterModel);
    ctx.draw(false, () => {
      wx.canvasToTempFilePath({
        canvasId: 'posterCanvas',
        width: POSTER_WIDTH,
        height: POSTER_HEIGHT,
        destWidth: POSTER_WIDTH,
        destHeight: POSTER_HEIGHT,
        success: result => {
          this.setData({
            posterPreviewPath: result.tempFilePath,
            showPosterPreview: true,
            isPosterGenerating: false
          });
        },
        fail: () => {
          this.setData({ isPosterGenerating: false });
          wx.showToast({ title: '生成失败', icon: 'none' });
        }
      }, this);
    });
  },

  onClosePosterPreview() {
    this.setData({ showPosterPreview: false });
  },

  onSavePoster() {
    if (!this.data.posterPreviewPath) {
      wx.showToast({ title: '请先生成海报', icon: 'none' });
      return;
    }

    wx.saveImageToPhotosAlbum({
      filePath: this.data.posterPreviewPath,
      success: () => {
        wx.showToast({ title: '已保存到相册', icon: 'success' });
      },
      fail: error => {
        const message = error && error.errMsg ? error.errMsg : '';
        if (/auth|authorize|permission|deny/i.test(message) && wx.showModal) {
          wx.showModal({
            title: '需要相册权限',
            content: '请在设置中开启保存到相册权限',
            confirmText: '去设置',
            success: result => {
              if (result.confirm && wx.openSetting) {
                wx.openSetting({});
              }
            }
          });
          return;
        }
        wx.showToast({ title: '保存失败', icon: 'none' });
      }
    });
  },

  goLog() {
    wx.redirectTo({ url: '/pages/log/log' });
  }
});
