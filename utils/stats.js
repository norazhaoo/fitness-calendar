const { formatDateLabel, getMonthCalendarDates, getWeekRange, toDateKey } = require('./date');
const { getRecordsForDate, normalizeRecord } = require('./records');

const VIEW_LABELS = {
  day: '日视图',
  week: '周视图',
  month: '月视图',
  year: '年视图'
};

function recordsInMonth(records, year, monthIndex) {
  return (records || [])
    .map(normalizeRecord)
    .filter(record => {
      const date = new Date(record.startTime);
      return date.getFullYear() === year && date.getMonth() === monthIndex;
    });
}

function getFavoriteCategory(records) {
  const counts = {};
  for (const record of records) {
    const name = record.categoryName || '运动';
    counts[name] = (counts[name] || 0) + 1;
  }

  const favorite = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return favorite ? favorite[0] : '暂无';
}

function summarizeMonth(records, year, monthIndex) {
  const monthRecords = recordsInMonth(records, year, monthIndex);
  const days = {};

  for (const record of monthRecords) {
    const dateKey = toDateKey(record.startTime);
    if (!days[dateKey]) {
      days[dateKey] = {
        count: 0,
        totalMinutes: 0,
        iconLabel: record.iconLabel || (record.categoryName || '动').slice(0, 1),
        iconPath: record.iconPath || '',
        categoryName: record.categoryName
      };
    }
    days[dateKey].count += 1;
    days[dateKey].totalMinutes += record.durationMinutes || 0;
  }

  return {
    totalWorkouts: monthRecords.length,
    totalMinutes: monthRecords.reduce((sum, record) => sum + (record.durationMinutes || 0), 0),
    favoriteCategoryName: getFavoriteCategory(monthRecords),
    activeDays: Object.keys(days).length,
    days
  };
}

function sortByPrimaryPriority(a, b) {
  const durationDiff = (b.durationMinutes || 0) - (a.durationMinutes || 0);
  if (durationDiff !== 0) return durationDiff;
  return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
}

function getPrimaryDayRecord(dayRecords, overrideRecordId) {
  const records = dayRecords || [];
  if (overrideRecordId) {
    const override = records.find(record => record.id === overrideRecordId);
    if (override) return override;
  }

  return [...records].sort(sortByPrimaryPriority)[0] || null;
}

function getIntensityClass(recordCount) {
  if (recordCount >= 3) return 'level-3';
  if (recordCount === 2) return 'level-2';
  if (recordCount === 1) return 'level-1';
  return 'level-0';
}

function getStackClass(recordCount) {
  if (recordCount >= 3) return 'stack-3';
  if (recordCount === 2) return 'stack-2';
  return '';
}

function buildExerciseTotals(scopedRecords) {
  const totals = {};

  for (const record of scopedRecords) {
    const key = `${record.categoryId || 'custom'}:${record.categoryName || '运动'}`;
    if (!totals[key]) {
      totals[key] = {
        categoryId: record.categoryId || '',
        categoryName: record.categoryName || '运动',
        iconLabel: record.iconLabel || (record.categoryName || '动').slice(0, 1),
        iconPath: record.iconPath || '',
        color: record.color || '#4c5b71',
        recordCount: 0,
        totalMinutes: 0
      };
    }
    totals[key].recordCount += 1;
    totals[key].totalMinutes += record.durationMinutes || 0;
  }

  const items = Object.values(totals).sort((a, b) => {
    const minutesDiff = b.totalMinutes - a.totalMinutes;
    if (minutesDiff !== 0) return minutesDiff;
    const countDiff = b.recordCount - a.recordCount;
    if (countDiff !== 0) return countDiff;
    return a.categoryName.localeCompare(b.categoryName, 'zh-Hans-CN');
  });
  const maxMinutes = Math.max(...items.map(item => item.totalMinutes), 1);

  return items.map(item => ({
    ...item,
    progressPercent: Math.max(8, Math.round((item.totalMinutes / maxMinutes) * 100))
  }));
}

function buildCalendarView(records, year, monthIndex, selectedDateKey, today, calendarIconOverrides = {}) {
  const summary = summarizeMonth(records, year, monthIndex);
  const todayKey = toDateKey(today || new Date());
  const normalized = (records || []).map(normalizeRecord);
  const monthRecords = recordsInMonth(normalized, year, monthIndex);
  const dates = getMonthCalendarDates(year, monthIndex);
  const cells = dates.map(date => {
    const dateKey = toDateKey(date);
    const day = summary.days[dateKey] || {};
    const dayRecords = normalized.filter(record => record.dateKey === dateKey);
    const overrideRecordId = calendarIconOverrides[dateKey];
    const primaryRecord = getPrimaryDayRecord(dayRecords, overrideRecordId);
    const recordCount = day.count || 0;
    return {
      dateKey,
      dayNumber: date.getDate(),
      inMonth: date.getMonth() === monthIndex,
      isToday: dateKey === todayKey,
      isSelected: dateKey === selectedDateKey,
      recordCount,
      totalMinutes: day.totalMinutes || 0,
      primaryRecordId: primaryRecord ? primaryRecord.id : '',
      iconLabel: primaryRecord ? primaryRecord.iconLabel : '',
      iconPath: primaryRecord ? primaryRecord.iconPath : '',
      categoryName: primaryRecord ? primaryRecord.categoryName : '',
      isIconOverride: Boolean(primaryRecord && primaryRecord.id === overrideRecordId),
      stackClass: getStackClass(recordCount),
      intensityClass: getIntensityClass(recordCount)
    };
  });

  const weeks = [];
  for (let index = 0; index < cells.length; index += 7) {
    weeks.push(cells.slice(index, index + 7));
  }

  return {
    monthLabel: `${year}年${monthIndex + 1}月`,
    summary,
    exerciseTotals: buildExerciseTotals(monthRecords),
    weeks
  };
}

function buildDayView(records, selectedDateKey) {
  const dayRecords = getRecordsForDate(records, selectedDateKey);
  const totalMinutes = dayRecords.reduce((sum, record) => sum + (record.durationMinutes || 0), 0);
  const slots = dayRecords.map(record => {
    const start = new Date(record.startTime);
    return {
      id: record.id,
      hour: start.getHours(),
      label: `${String(start.getHours()).padStart(2, '0')}:00`,
      timeRange: record.timeRange,
      categoryName: record.categoryName,
      iconLabel: record.iconLabel,
      iconPath: record.iconPath,
      durationMinutes: record.durationMinutes,
      color: record.color
    };
  });

  return {
    title: `${formatDateLabel(selectedDateKey)}记录`,
    dateKey: selectedDateKey,
    totalWorkouts: dayRecords.length,
    totalMinutes,
    activeDays: dayRecords.length ? 1 : 0,
    exerciseTotals: buildExerciseTotals(dayRecords),
    records: dayRecords,
    slots,
    emptyText: '这一天还没有运动记录'
  };
}

function buildWeekView(records, selectedDateKey, calendarIconOverrides = {}) {
  const selected = new Date(`${selectedDateKey}T12:00:00`);
  const range = getWeekRange(selected);
  const normalized = (records || []).map(normalizeRecord);
  const weekRecords = normalized.filter(record => {
    const date = new Date(record.startTime);
    return date >= range.start && date <= range.end;
  });
  const days = [];

  for (let index = 0; index < 7; index += 1) {
    const date = new Date(range.start.getFullYear(), range.start.getMonth(), range.start.getDate() + index);
    const dateKey = toDateKey(date);
    const dayRecords = normalized.filter(record => record.dateKey === dateKey);
    const overrideRecordId = calendarIconOverrides[dateKey];
    const primaryRecord = getPrimaryDayRecord(dayRecords, overrideRecordId);
    days.push({
      dateKey,
      dayNumber: date.getDate(),
      dayLabel: ['一', '二', '三', '四', '五', '六', '日'][index],
      isSelected: dateKey === selectedDateKey,
      recordCount: dayRecords.length,
      totalMinutes: dayRecords.reduce((sum, record) => sum + (record.durationMinutes || 0), 0),
      primaryRecordId: primaryRecord ? primaryRecord.id : '',
      iconLabel: primaryRecord ? primaryRecord.iconLabel : '',
      iconPath: primaryRecord ? primaryRecord.iconPath : '',
      isIconOverride: Boolean(primaryRecord && primaryRecord.id === overrideRecordId),
      stackClass: getStackClass(dayRecords.length),
      intensityClass: getIntensityClass(dayRecords.length)
    });
  }

  return {
    title: '本周活动',
    rangeLabel: `${formatDateLabel(toDateKey(range.start))} - ${formatDateLabel(toDateKey(range.end))}`,
    totalWorkouts: days.reduce((sum, day) => sum + day.recordCount, 0),
    totalMinutes: days.reduce((sum, day) => sum + day.totalMinutes, 0),
    activeDays: days.filter(day => day.recordCount > 0).length,
    exerciseTotals: buildExerciseTotals(weekRecords),
    days
  };
}

function getYearRecords(records, year) {
  return (records || [])
    .map(normalizeRecord)
    .filter(record => new Date(record.startTime).getFullYear() === year);
}

function buildMonthBars(records, year) {
  const yearRecords = getYearRecords(records, year);
  return Array.from({ length: 12 }, (_, index) => {
    const monthRecords = yearRecords.filter(record => new Date(record.startTime).getMonth() === index);
    return {
      monthIndex: index,
      label: `${index + 1}月`,
      recordCount: monthRecords.length,
      totalMinutes: monthRecords.reduce((sum, record) => sum + (record.durationMinutes || 0), 0),
      intensityClass: getIntensityClass(Math.min(monthRecords.length, 3))
    };
  });
}

function getLongestStreak(records) {
  const keys = [...new Set((records || []).map(record => record.dateKey || toDateKey(record.startTime)))].sort();
  let longest = 0;
  let current = 0;
  let previousTime = null;

  for (const key of keys) {
    const time = new Date(`${key}T00:00:00`).getTime();
    if (previousTime === null || time - previousTime === 86400000) {
      current += 1;
    } else {
      current = 1;
    }
    longest = Math.max(longest, current);
    previousTime = time;
  }

  return longest;
}

function getActiveDayCount(records) {
  return new Set((records || []).map(record => record.dateKey || toDateKey(record.startTime))).size;
}

function buildYearView(records, year) {
  const yearRecords = getYearRecords(records, year);
  const months = buildMonthBars(records, year);
  return {
    title: `${year}全年热力`,
    totalWorkouts: yearRecords.length,
    totalMinutes: yearRecords.reduce((sum, record) => sum + (record.durationMinutes || 0), 0),
    favoriteCategoryName: getFavoriteCategory(yearRecords),
    longestStreak: getLongestStreak(yearRecords),
    activeDays: getActiveDayCount(yearRecords),
    exerciseTotals: buildExerciseTotals(yearRecords),
    months
  };
}

function buildOverviewViews(records, options) {
  const selectedDateKey = options.selectedDateKey;
  const year = options.year;
  const monthIndex = options.monthIndex;
  const calendarIconOverrides = options.calendarIconOverrides || {};
  return {
    dayView: buildDayView(records, selectedDateKey),
    weekView: buildWeekView(records, selectedDateKey, calendarIconOverrides),
    monthView: buildCalendarView(records, year, monthIndex, selectedDateKey, options.today, calendarIconOverrides),
    yearView: buildYearView(records, year)
  };
}

function summarizeRange(records) {
  const normalized = (records || []).map(normalizeRecord);
  return {
    count: normalized.length,
    minutes: normalized.reduce((sum, record) => sum + (record.durationMinutes || 0), 0),
    favorite: getFavoriteCategory(normalized)
  };
}

function getViewInsight(mode, records, selectedDateKey, year, monthIndex) {
  const normalized = (records || []).map(normalizeRecord);
  const selectedDate = new Date(`${selectedDateKey}T12:00:00`);
  let scoped = [];

  if (mode === 'day') {
    scoped = getRecordsForDate(normalized, selectedDateKey);
  } else if (mode === 'week') {
    const range = getWeekRange(selectedDate);
    scoped = normalized.filter(record => {
      const date = new Date(record.startTime);
      return date >= range.start && date <= range.end;
    });
  } else if (mode === 'year') {
    scoped = normalized.filter(record => new Date(record.startTime).getFullYear() === year);
  } else {
    scoped = recordsInMonth(normalized, year, monthIndex);
  }

  const summary = summarizeRange(scoped);
  const dateLabel = formatDateLabel(selectedDateKey);

  return {
    mode,
    title: VIEW_LABELS[mode] || VIEW_LABELS.month,
    headline: mode === 'day' ? `${dateLabel}记录` : VIEW_LABELS[mode] || VIEW_LABELS.month,
    description: `${summary.count} 次运动 · ${summary.minutes} 分钟 · 最常练 ${summary.favorite}`,
    count: summary.count,
    minutes: summary.minutes,
    favorite: summary.favorite
  };
}

module.exports = {
  buildOverviewViews,
  buildCalendarView,
  getViewInsight,
  recordsInMonth,
  summarizeMonth
};
