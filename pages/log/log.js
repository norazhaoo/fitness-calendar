const { EXERCISE_CATEGORIES } = require('../../utils/exercises');
const { formatDateLabel, formatTime, parseDateTime, toDateKey } = require('../../utils/date');
const { addRecord, deleteRecord, getRecordsForDate, updateRecord } = require('../../utils/records');

function getAppState() {
  const app = getApp();
  return app && app.getState ? app.getState() : { records: [], schemaVersion: 1, customCategories: [] };
}

function setAppState(nextState) {
  const app = getApp();
  if (app && app.setState) {
    app.setState(nextState);
  }
}

function withOffset(date, minutes) {
  return new Date(date.getTime() + minutes * 60000);
}

Page({
  data: {
    activeTab: 'log',
    categories: EXERCISE_CATEGORIES,
    activeCategoryId: 'run',
    customCategoryName: '',
    selectedDateKey: '',
    selectedDateLabel: '',
    startTimeValue: '',
    endTimeValue: '',
    durationMinutes: 45,
    note: '',
    editingRecordId: '',
    todayRecords: []
  },

  onLoad() {
    const end = new Date();
    const start = withOffset(end, -45);
    const selectedDateKey = toDateKey(end);
    this.setData({
      selectedDateKey,
      selectedDateLabel: formatDateLabel(selectedDateKey),
      startTimeValue: formatTime(start),
      endTimeValue: formatTime(end)
    });
    this.refreshTodayRecords();
  },

  onShow() {
    if (this.data.selectedDateKey) {
      this.refreshTodayRecords();
    }
  },

  refreshTodayRecords() {
    const state = getAppState();
    this.setData({
      selectedDateLabel: formatDateLabel(this.data.selectedDateKey),
      todayRecords: getRecordsForDate(state.records || [], this.data.selectedDateKey)
    });
  },

  onSelectCategory(event) {
    const id = event.currentTarget.dataset.id;
    this.setData({ activeCategoryId: id });
  },

  onCustomCategoryInput(event) {
    this.setData({ customCategoryName: event.detail.value });
  },

  onDateChange(event) {
    this.setData({ selectedDateKey: event.detail.value });
    this.refreshTodayRecords();
  },

  onStartTimeChange(event) {
    this.setData({ startTimeValue: event.detail.value });
    this.syncDurationFromTimes();
  },

  onEndTimeChange(event) {
    this.setData({ endTimeValue: event.detail.value });
    this.syncDurationFromTimes();
  },

  onDurationInput(event) {
    const duration = Number(event.detail.value);
    if (!Number.isFinite(duration) || duration <= 0) {
      this.setData({ durationMinutes: '' });
      return;
    }

    const start = parseDateTime(this.data.selectedDateKey, this.data.startTimeValue);
    const end = withOffset(start, duration);
    this.setData({
      durationMinutes: duration,
      endTimeValue: formatTime(end)
    });
  },

  onNoteInput(event) {
    this.setData({ note: event.detail.value });
  },

  syncDurationFromTimes() {
    const start = parseDateTime(this.data.selectedDateKey, this.data.startTimeValue);
    const end = parseDateTime(this.data.selectedDateKey, this.data.endTimeValue);
    const duration = Math.round((end.getTime() - start.getTime()) / 60000);
    if (duration > 0) {
      this.setData({ durationMinutes: duration });
    }
  },

  buildPayload() {
    const start = parseDateTime(this.data.selectedDateKey, this.data.startTimeValue);
    const end = parseDateTime(this.data.selectedDateKey, this.data.endTimeValue);
    return {
      categoryId: this.data.activeCategoryId,
      customCategoryName: this.data.customCategoryName,
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      note: this.data.note
    };
  },

  onSaveCheckin() {
    try {
      const state = getAppState();
      const payload = this.buildPayload();
      const nextState = this.data.editingRecordId
        ? updateRecord(state, this.data.editingRecordId, payload)
        : addRecord(state, payload);
      const savedRecord = this.data.editingRecordId
        ? nextState.records.find(record => record.id === this.data.editingRecordId)
        : nextState.records[nextState.records.length - 1];
      const savedDateKey = savedRecord ? savedRecord.dateKey : this.data.selectedDateKey;

      setAppState(nextState);
      this.setData({
        note: '',
        editingRecordId: ''
      });
      this.refreshTodayRecords();
      wx.showToast({ title: '已保存', icon: 'success' });
      wx.redirectTo({ url: `/pages/home/home?view=month&date=${savedDateKey}` });
    } catch (error) {
      wx.showToast({ title: error.message || '保存失败', icon: 'none' });
    }
  },

  onEditRecord(event) {
    const id = event.currentTarget.dataset.id;
    const state = getAppState();
    const record = (state.records || []).find(item => item.id === id);
    if (!record) return;

    this.setData({
      editingRecordId: record.id,
      activeCategoryId: record.categoryId,
      customCategoryName: record.customCategoryName || '',
      selectedDateKey: record.dateKey,
      selectedDateLabel: formatDateLabel(record.dateKey),
      startTimeValue: formatTime(record.startTime),
      endTimeValue: formatTime(record.endTime),
      durationMinutes: record.durationMinutes,
      note: record.note || ''
    });
  },

  onDeleteRecord(event) {
    const id = event.currentTarget.dataset.id;
    const remove = () => {
      const state = getAppState();
      setAppState(deleteRecord(state, id));
      this.refreshTodayRecords();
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

  goHome() {
    wx.redirectTo({ url: '/pages/home/home' });
  }
});
