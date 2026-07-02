const { addMonths, formatDateLabel, toDateKey } = require('../../utils/date');
const { getRecordsForDate } = require('../../utils/records');
const { buildOverviewViews } = require('../../utils/stats');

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

const EMPTY_VIEW_MODELS = {
  dayView: {
    title: '今日记录',
    dateKey: '',
    totalWorkouts: 0,
    totalMinutes: 0,
    records: [],
    slots: [],
    emptyText: '这一天还没有运动记录'
  },
  weekView: {
    title: '本周活动',
    rangeLabel: '',
    totalWorkouts: 0,
    totalMinutes: 0,
    days: []
  },
  monthView: {
    monthLabel: '',
    summary: EMPTY_MONTH_SUMMARY,
    weeks: []
  },
  yearView: {
    title: '全年热力',
    totalWorkouts: 0,
    totalMinutes: 0,
    favoriteCategoryName: '暂无',
    longestStreak: 0,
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

Page({
  data: {
    activeTab: 'home',
    brandName: 'Vitality',
    viewModes: VIEW_MODES,
    viewMode: 'month',
    currentYear: 0,
    currentMonthIndex: 0,
    selectedDateKey: '',
    selectedDateLabel: '',
    calendarWeeks: [],
    monthLabel: '',
    monthSummary: EMPTY_MONTH_SUMMARY,
    viewInsight: {
      title: '月视图',
      description: '0 次运动 · 0 分钟 · 最常练 暂无'
    },
    dayView: EMPTY_VIEW_MODELS.dayView,
    weekView: EMPTY_VIEW_MODELS.weekView,
    monthView: EMPTY_VIEW_MODELS.monthView,
    yearView: EMPTY_VIEW_MODELS.yearView,
    selectedDayRecords: [],
    representativeIconRecordId: '',
    showRepresentativeActions: false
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
      viewMode: isValidViewMode(options.view) ? options.view : 'month'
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

    this.setData({
      calendarWeeks: overview.monthView.weeks,
      monthLabel: overview.monthView.monthLabel,
      monthSummary: overview.monthView.summary,
      selectedDateLabel: formatDateLabel(this.data.selectedDateKey),
      viewInsight: {
        title: activeView.title || '月视图',
        description: `${activeView.totalWorkouts || activeView.summary?.totalWorkouts || 0} 次运动 · ${activeView.totalMinutes || activeView.summary?.totalMinutes || 0} 分钟`
      },
      dayView: overview.dayView,
      weekView: overview.weekView,
      monthView: overview.monthView,
      yearView: overview.yearView,
      selectedDayRecords,
      representativeIconRecordId,
      showRepresentativeActions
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
      selectedDateKey
    });
    this.refreshOverview();
  },

  onNextMonth() {
    const next = addMonths(this.data.currentYear, this.data.currentMonthIndex, 1);
    const selectedDateKey = `${next.year}-${String(next.monthIndex + 1).padStart(2, '0')}-01`;
    this.setData({
      currentYear: next.year,
      currentMonthIndex: next.monthIndex,
      selectedDateKey
    });
    this.refreshOverview();
  },

  onSelectDate(event) {
    const dateKey = event.currentTarget.dataset.date;
    this.setData({ selectedDateKey: dateKey });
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

  goLog() {
    wx.redirectTo({ url: '/pages/log/log' });
  }
});
