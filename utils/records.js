const { getCategoryDisplay } = require('./exercises');
const { formatTimeRange, toDateKey } = require('./date');

function generateRecordId(now) {
  const stamp = new Date(now || Date.now()).getTime();
  const suffix = Math.random().toString(36).slice(2, 8);
  return `rec_${stamp}_${suffix}`;
}

function assertValidDate(date, message) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new Error(message);
  }
}

function createExerciseRecord(input, now) {
  const start = new Date(input.startTime);
  const end = new Date(input.endTime);
  assertValidDate(start, '请选择有效的开始时间');
  assertValidDate(end, '请选择有效的结束时间');

  const durationMinutes = Math.round((end.getTime() - start.getTime()) / 60000);
  if (durationMinutes <= 0) {
    throw new Error('结束时间必须晚于开始时间');
  }

  const display = getCategoryDisplay(input);
  if (!display.categoryName) {
    throw new Error('请输入运动类型');
  }

  const timestamp = now || new Date().toISOString();
  return {
    id: input.id || generateRecordId(timestamp),
    categoryId: input.categoryId || 'run',
    categoryName: display.categoryName,
    customCategoryName: String(input.customCategoryName || '').trim(),
    iconLabel: display.iconLabel,
    iconPath: display.iconPath,
    color: display.color,
    startTime: start.toISOString(),
    endTime: end.toISOString(),
    dateKey: toDateKey(start),
    durationMinutes,
    note: String(input.note || '').trim(),
    createdAt: input.createdAt || timestamp,
    updatedAt: timestamp,
    timeRange: formatTimeRange({ startTime: start, endTime: end })
  };
}

function normalizeRecord(record) {
  const display = getCategoryDisplay(record);
  return {
    ...record,
    iconLabel: record.iconLabel || display.iconLabel,
    iconPath: record.iconPath || display.iconPath,
    color: record.color || display.color,
    timeRange: formatTimeRange(record),
    dateKey: record.dateKey || toDateKey(record.startTime)
  };
}

function addRecord(state, input, now) {
  const record = createExerciseRecord(input, now);
  return {
    ...state,
    records: [...(state.records || []), record]
  };
}

function getRecordDateKey(record) {
  return record.dateKey || toDateKey(record.startTime);
}

function withoutRecordOverride(calendarIconOverrides, recordId) {
  return Object.entries(calendarIconOverrides || {}).reduce((result, [dateKey, overrideRecordId]) => {
    if (overrideRecordId !== recordId) {
      result[dateKey] = overrideRecordId;
    }
    return result;
  }, {});
}

function updateRecord(state, recordId, input, now) {
  let found = false;
  let originalRecord = null;
  let updatedRecord = null;
  const records = (state.records || []).map(record => {
    if (record.id !== recordId) return record;
    found = true;
    originalRecord = record;
    updatedRecord = createExerciseRecord({
      ...input,
      id: record.id,
      createdAt: record.createdAt
    }, now);
    return updatedRecord;
  });

  if (!found) {
    throw new Error('未找到要更新的记录');
  }

  const calendarIconOverrides = { ...(state.calendarIconOverrides || {}) };
  const originalDateKey = getRecordDateKey(originalRecord);
  if (calendarIconOverrides[originalDateKey] === recordId) {
    delete calendarIconOverrides[originalDateKey];
    calendarIconOverrides[updatedRecord.dateKey] = recordId;
  }

  return { ...state, records, calendarIconOverrides };
}

function deleteRecord(state, recordId) {
  return {
    ...state,
    records: (state.records || []).filter(record => record.id !== recordId),
    calendarIconOverrides: withoutRecordOverride(state.calendarIconOverrides, recordId)
  };
}

function getRecordsForDate(records, dateKey) {
  return (records || [])
    .map(normalizeRecord)
    .filter(record => record.dateKey === dateKey)
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
}

module.exports = {
  addRecord,
  createExerciseRecord,
  deleteRecord,
  getRecordsForDate,
  normalizeRecord,
  updateRecord
};
