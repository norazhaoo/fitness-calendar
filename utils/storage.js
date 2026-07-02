const STORAGE_KEY = 'fitness_calendar_state';

const defaultState = {
  schemaVersion: 1,
  records: [],
  customCategories: [],
  calendarIconOverrides: {}
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function migrateState(saved) {
  const source = saved && typeof saved === 'object' ? saved : {};
  const overrides = source.calendarIconOverrides && typeof source.calendarIconOverrides === 'object' && !Array.isArray(source.calendarIconOverrides)
    ? source.calendarIconOverrides
    : {};
  return {
    schemaVersion: 1,
    records: Array.isArray(source.records) ? source.records : [],
    customCategories: Array.isArray(source.customCategories) ? source.customCategories : [],
    calendarIconOverrides: Object.keys(overrides).reduce((result, dateKey) => {
      if (typeof overrides[dateKey] === 'string') {
        result[dateKey] = overrides[dateKey];
      }
      return result;
    }, {})
  };
}

function loadState() {
  try {
    if (typeof wx !== 'undefined' && wx.getStorageSync) {
      const saved = wx.getStorageSync(STORAGE_KEY);
      if (saved) {
        const parsed = typeof saved === 'string' ? JSON.parse(saved) : saved;
        return migrateState(parsed);
      }
    }
  } catch (error) {
    console.error('Failed to load fitness state:', error);
  }
  return clone(defaultState);
}

function saveState(state) {
  try {
    if (typeof wx !== 'undefined' && wx.setStorage) {
      wx.setStorage({
        key: STORAGE_KEY,
        data: migrateState(state)
      });
    }
  } catch (error) {
    console.error('Failed to save fitness state:', error);
  }
}

function flushState(state) {
  try {
    if (typeof wx !== 'undefined' && wx.setStorageSync) {
      wx.setStorageSync(STORAGE_KEY, migrateState(state));
    }
  } catch (error) {
    console.error('Failed to flush fitness state:', error);
  }
}

module.exports = {
  STORAGE_KEY,
  defaultState,
  flushState,
  loadState,
  saveState
};
