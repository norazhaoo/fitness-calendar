function pad(value) {
  return String(value).padStart(2, '0');
}

function toDateKey(dateLike) {
  const date = dateLike instanceof Date ? dateLike : new Date(dateLike);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function toMonthKey(year, monthIndex) {
  return `${year}-${pad(monthIndex + 1)}`;
}

function parseDateTime(dateKey, timeValue) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const [hour, minute] = timeValue.split(':').map(Number);
  return new Date(year, month - 1, day, hour || 0, minute || 0, 0, 0);
}

function formatTime(dateLike) {
  const date = dateLike instanceof Date ? dateLike : new Date(dateLike);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatTimeRange(record) {
  return `${formatTime(record.startTime)}-${formatTime(record.endTime)}`;
}

function formatDateLabel(dateKey) {
  const [, month, day] = dateKey.split('-');
  return `${Number(month)}月${Number(day)}日`;
}

function addMonths(year, monthIndex, offset) {
  const next = new Date(year, monthIndex + offset, 1);
  return {
    year: next.getFullYear(),
    monthIndex: next.getMonth()
  };
}

function getMonthCalendarDates(year, monthIndex) {
  const first = new Date(year, monthIndex, 1);
  const leadingDays = (first.getDay() + 6) % 7;
  const start = new Date(year, monthIndex, 1 - leadingDays);
  const last = new Date(year, monthIndex + 1, 0);
  const cells = leadingDays + last.getDate();
  const totalCells = Math.ceil(cells / 7) * 7;
  const dates = [];

  for (let index = 0; index < totalCells; index += 1) {
    dates.push(new Date(start.getFullYear(), start.getMonth(), start.getDate() + index));
  }

  return dates;
}

function getWeekRange(dateLike) {
  const date = dateLike instanceof Date ? dateLike : new Date(dateLike);
  const day = (date.getDay() + 6) % 7;
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate() - day);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 23, 59, 59, 999);
  return { start, end };
}

module.exports = {
  addMonths,
  formatDateLabel,
  formatTime,
  formatTimeRange,
  getMonthCalendarDates,
  getWeekRange,
  pad,
  parseDateTime,
  toDateKey,
  toMonthKey
};
