const POSTER_THEME = {
  background: '#f4f6f8',
  surface: '#ffffff',
  hero: '#171b22',
  primary: '#4c5b71',
  primarySoft: '#d2e1f7',
  accent: '#d8b66a',
  accentSoft: '#f2ead8',
  text: '#191c1e',
  textSoft: '#74777d',
  outline: '#c4c6cd'
};

function metric(label, value, unit = '') {
  return {
    label,
    value: String(value ?? 0),
    unit
  };
}

function favoriteFromTotals(totals, fallback = '暂无') {
  const favorite = (totals || [])[0];
  return favorite ? favorite.categoryName : fallback;
}

function topTotals(totals) {
  const items = (totals || []).slice(0, 3).map(item => ({
    title: item.categoryName,
    detail: `${item.recordCount || 0} 次`,
    value: `${item.totalMinutes || 0} 分钟`,
    rawValue: item.totalMinutes || 0,
    iconLabel: item.iconLabel || (item.categoryName || '动').slice(0, 1),
    iconPath: item.iconPath || '',
    progressPercent: item.progressPercent || 0
  }));

  return items.length
    ? items
    : [{
        title: '暂无运动累计',
        detail: '保存一次运动后生成排行',
        value: '0 分钟',
        rawValue: 0,
        iconLabel: '动',
        iconPath: '',
        progressPercent: 0
      }];
}

function favoriteItem(totals, fallback = {}) {
  return topTotals(totals)[0] || {
    title: fallback.categoryName || fallback.title || '暂无',
    iconLabel: fallback.iconLabel || '动',
    iconPath: fallback.iconPath || ''
  };
}

function activityRing(value, total, iconLabel = '动', iconPath = '') {
  const safeTotal = Math.max(total || 0, 1);
  const safeValue = Math.max(value || 0, 0);
  return {
    type: 'activity-ring',
    title: '活跃进度',
    value: safeValue,
    total: safeTotal,
    percent: Math.min(100, Math.round((safeValue / safeTotal) * 100)),
    iconLabel,
    iconPath
  };
}

function getMonthDayCount(monthView) {
  return (monthView.weeks || [])
    .flat()
    .filter(day => day.inMonth)
    .length || 30;
}

function buildIconCloud(totals, records = []) {
  const totalItems = topTotals(totals).filter(item => item.title !== '暂无运动累计');
  const recordItems = records.slice(0, 6).map(record => ({
    title: record.categoryName,
    detail: record.timeRange || '',
    value: `${record.durationMinutes || 0}`,
    rawValue: record.durationMinutes || 0,
    iconLabel: record.iconLabel || (record.categoryName || '动').slice(0, 1),
    iconPath: record.iconPath || '',
    progressPercent: 0
  }));
  const items = totalItems.length ? totalItems : recordItems;

  return {
    type: 'icon-cloud',
    title: '运动图标',
    items: items.length
      ? items.slice(0, 6)
      : [{
          title: '休息',
          detail: '恢复日',
          value: '0',
          rawValue: 0,
          iconLabel: '休',
          iconPath: ''
        }]
  };
}

function shareBase(mode, title, subtitle, heroMetric, metrics, sections, options = {}) {
  const favorite = options.favorite || {};
  return {
    mode,
    layout: 'share-stat-poster',
    visualTone: 'premium-stat',
    title,
    subtitle,
    heroMetric,
    metrics,
    statBadges: [
      {
        label: '次数',
        value: heroMetric.workouts || '0',
        unit: '次',
        iconLabel: '次',
        iconPath: ''
      },
      {
        label: '活跃',
        value: heroMetric.activeDays || '0',
        unit: '天',
        iconLabel: '火',
        iconPath: ''
      },
      {
        label: 'Top',
        value: favorite.title || '暂无',
        unit: '',
        iconLabel: favorite.iconLabel || '动',
        iconPath: favorite.iconPath || ''
      }
    ],
    highlights: (options.highlights || []).slice(0, 2),
    sections,
    theme: POSTER_THEME
  };
}

function buildHeroMetric(label, totalMinutes, totalWorkouts, activeDays, favorite) {
  return {
    label,
    value: String(totalMinutes || 0),
    unit: 'min',
    caption: `${totalWorkouts || 0} 次 · ${activeDays || 0} 天`,
    workouts: String(totalWorkouts || 0),
    activeDays: String(activeDays || 0),
    iconLabel: favorite.iconLabel || '动',
    iconPath: favorite.iconPath || ''
  };
}

function buildDayPoster(homeData) {
  const view = homeData.dayView || {};
  const records = view.records || [];
  const isRestDay = records.length === 0;
  const dateLabel = homeData.selectedDateLabel || view.title || '今日';
  const totals = view.exerciseTotals || [];
  const favorite = favoriteItem(totals, records[0] || {});
  const totalWorkouts = view.totalWorkouts || records.length || 0;
  const totalMinutes = view.totalMinutes || 0;
  const activeDays = view.activeDays || (records.length ? 1 : 0);
  const heroMetric = buildHeroMetric('运动分钟', totalMinutes, totalWorkouts, activeDays, favorite);

  return shareBase(
    'day',
    isRestDay ? `${dateLabel}休息日` : `${dateLabel}运动记录`,
    isRestDay ? 'Rest & Recover' : 'Daily Activity',
    heroMetric,
    [
      metric('次数', totalWorkouts, '次'),
      metric('分钟', totalMinutes, 'min'),
      metric('活跃', activeDays, '天')
    ],
    [
      activityRing(totalMinutes, 60, favorite.iconLabel || '动', favorite.iconPath || ''),
      buildIconCloud(totals, records),
      {
        type: 'session-bubbles',
        title: isRestDay ? '恢复状态' : '训练气泡',
        items: records.length
          ? records.map(record => ({
              title: record.categoryName,
              detail: record.timeRange,
              value: `${record.durationMinutes || 0}`,
              rawValue: record.durationMinutes || 0,
              durationMinutes: record.durationMinutes || 0,
              iconLabel: record.iconLabel || (record.categoryName || '动').slice(0, 1),
              iconPath: record.iconPath || ''
            }))
          : [{
              title: '休息日',
              detail: '没有运动记录',
              value: '0',
              rawValue: 0,
              durationMinutes: 0,
              iconLabel: '休',
              iconPath: ''
            }]
      },
      {
        type: 'top-sports',
        title: '运动累计',
        items: topTotals(totals)
      }
    ],
    {
      favorite,
      highlights: isRestDay
        ? ['今天给身体一点恢复时间']
        : [`Top ${favoriteFromTotals(totals)}`, `${records.length} 段完成`]
    }
  );
}

function buildWeekPoster(homeData) {
  const view = homeData.weekView || {};
  const days = view.days || [];
  const totals = view.exerciseTotals || homeData.rangeExerciseTotals || [];
  const favorite = favoriteItem(totals);
  const totalWorkouts = view.totalWorkouts || 0;
  const totalMinutes = view.totalMinutes || 0;
  const activeDays = view.activeDays || 0;
  const heroMetric = buildHeroMetric('本周分钟', totalMinutes, totalWorkouts, activeDays, favorite);
  heroMetric.caption = `${totalWorkouts} 次 · ${activeDays}/7 天`;

  return shareBase(
    'week',
    '本周运动海报',
    view.rangeLabel || '本周',
    heroMetric,
    [
      metric('次数', totalWorkouts, '次'),
      metric('分钟', totalMinutes, 'min'),
      metric('活跃', activeDays, '天')
    ],
    [
      activityRing(activeDays, 7, favorite.iconLabel || '动', favorite.iconPath || ''),
      buildIconCloud(totals),
      {
        type: 'week-bars',
        title: '7 天活动',
        items: days.map(day => ({
          title: `周${day.dayLabel}`,
          detail: String(day.dayNumber),
          value: `${day.totalMinutes || 0}`,
          rawValue: day.totalMinutes || 0,
          count: day.recordCount || 0,
          intensityClass: day.intensityClass || 'level-0',
          iconLabel: day.iconLabel || '',
          iconPath: day.iconPath || ''
        }))
      },
      {
        type: 'top-sports',
        title: '运动累计',
        items: topTotals(totals)
      }
    ],
    {
      favorite,
      highlights: [
        `Top ${favoriteFromTotals(totals)}`,
        `${activeDays} 天活动`
      ]
    }
  );
}

function buildMonthPoster(homeData) {
  const view = homeData.monthView || {};
  const summary = view.summary || homeData.overviewSummary || {};
  const totals = view.exerciseTotals || homeData.monthExerciseTotals || [];
  const favorite = favoriteItem(totals);
  const totalWorkouts = summary.totalWorkouts || 0;
  const totalMinutes = summary.totalMinutes || 0;
  const activeDays = summary.activeDays || 0;
  const monthDayCount = getMonthDayCount(view);
  const heroMetric = buildHeroMetric('本月分钟', totalMinutes, totalWorkouts, activeDays, favorite);
  const calendarItems = (view.weeks || []).flat().map(day => ({
    title: String(day.dayNumber),
    detail: day.dateKey,
    value: `${day.recordCount || 0}`,
    rawValue: day.recordCount || 0,
    count: day.recordCount || 0,
    inMonth: Boolean(day.inMonth),
    isSelected: Boolean(day.isSelected),
    intensityClass: day.intensityClass || 'level-0',
    iconLabel: day.iconLabel || '',
    iconPath: day.iconPath || ''
  }));

  return shareBase(
    'month',
    `${view.monthLabel || homeData.monthLabel || '本月'}运动月报`,
    'Monthly Activity',
    heroMetric,
    [
      metric('次数', totalWorkouts, '次'),
      metric('分钟', totalMinutes, 'min'),
      metric('活跃', activeDays, '天')
    ],
    [
      activityRing(activeDays, monthDayCount, favorite.iconLabel || '动', favorite.iconPath || ''),
      buildIconCloud(totals),
      {
        type: 'calendar-heatmap',
        title: '月历热力',
        items: calendarItems
      },
      {
        type: 'top-sports',
        title: '运动累计',
        items: topTotals(totals)
      }
    ],
    {
      favorite,
      highlights: [
        `Top ${summary.favoriteCategoryName || favoriteFromTotals(totals)}`,
        `${activeDays} 天活跃`
      ]
    }
  );
}

function buildYearPoster(homeData) {
  const view = homeData.yearView || {};
  const totals = view.exerciseTotals || homeData.rangeExerciseTotals || [];
  const favorite = favoriteItem(totals);
  const totalWorkouts = view.totalWorkouts || 0;
  const totalMinutes = view.totalMinutes || 0;
  const activeDays = view.activeDays || 0;
  const heroMetric = buildHeroMetric('年度分钟', totalMinutes, totalWorkouts, activeDays, favorite);

  return shareBase(
    'year',
    `${view.title ? String(view.title).slice(0, 4) : homeData.currentYear || '年度'}年度运动海报`,
    'Yearly Activity',
    heroMetric,
    [
      metric('次数', totalWorkouts, '次'),
      metric('分钟', totalMinutes, 'min'),
      metric('活跃', activeDays, '天')
    ],
    [
      activityRing(activeDays, 365, favorite.iconLabel || '动', favorite.iconPath || ''),
      buildIconCloud(totals),
      {
        type: 'month-heatmap',
        title: '全年热力',
        items: (view.months || []).map(month => ({
          title: month.label,
          detail: `${month.recordCount || 0} 次`,
          value: `${month.totalMinutes || 0}`,
          rawValue: month.totalMinutes || 0,
          count: month.recordCount || 0,
          intensityClass: month.intensityClass || 'level-0'
        }))
      },
      {
        type: 'top-sports',
        title: '运动累计',
        items: topTotals(totals)
      }
    ],
    {
      favorite,
      highlights: [
        `连续 ${view.longestStreak || 0} 天`,
        `最爱 ${view.favoriteCategoryName || favoriteFromTotals(totals)}`
      ]
    }
  );
}

function buildPosterModel(viewMode, homeData = {}) {
  if (viewMode === 'day') return buildDayPoster(homeData);
  if (viewMode === 'week') return buildWeekPoster(homeData);
  if (viewMode === 'year') return buildYearPoster(homeData);
  return buildMonthPoster(homeData);
}

module.exports = {
  buildPosterModel
};
