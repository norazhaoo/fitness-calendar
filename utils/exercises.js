const EXERCISE_CATEGORIES = [
  { id: 'run', name: '跑步', group: '有氧', iconLabel: '跑', color: '#4c5b71', builtIn: true },
  { id: 'walk', name: '步行', group: '有氧', iconLabel: '走', color: '#516072', builtIn: true },
  { id: 'hike', name: '徒步', group: '户外', iconLabel: '徒', color: '#66748a', builtIn: true },
  { id: 'cycle-outdoor', name: '户外骑行', group: '骑行', iconLabel: '骑', color: '#50647d', builtIn: true },
  { id: 'cycle-indoor', name: '室内骑行', group: '骑行', iconLabel: '单', color: '#5c6e84', builtIn: true },
  { id: 'swim', name: '游泳', group: '水上', iconLabel: '泳', color: '#4f6f8f', builtIn: true },
  { id: 'strength', name: '力量训练', group: '力量', iconLabel: '力', color: '#586377', builtIn: true },
  { id: 'hiit', name: 'HIIT', group: '力量', iconLabel: '高', color: '#6a5d75', builtIn: true },
  { id: 'yoga', name: '瑜伽', group: '身心', iconLabel: '瑜', color: '#596f6b', builtIn: true },
  { id: 'pilates', name: '普拉提', group: '身心', iconLabel: '普', color: '#64716a', builtIn: true },
  { id: 'stretch', name: '拉伸', group: '恢复', iconLabel: '伸', color: '#6c7480', builtIn: true },
  { id: 'soccer', name: '足球', group: '球类', iconLabel: '足', color: '#526d5d', builtIn: true },
  { id: 'basketball', name: '篮球', group: '球类', iconLabel: '篮', color: '#705f53', builtIn: true },
  { id: 'tennis', name: '网球', group: '球类', iconLabel: '网', color: '#626f4f', builtIn: true },
  { id: 'functional', name: '综合体能', group: '力量', iconLabel: '综', color: '#5c6274', builtIn: true },
  { id: 'core', name: '核心训练', group: '力量', iconLabel: '核', color: '#5c6274', builtIn: true },
  { id: 'elliptical', name: '椭圆机', group: '器械', iconLabel: '椭', color: '#52677c', builtIn: true },
  { id: 'rowing', name: '划船机', group: '器械', iconLabel: '划', color: '#536b78', builtIn: true },
  { id: 'stairs', name: '爬楼梯', group: '器械', iconLabel: '梯', color: '#647085', builtIn: true },
  { id: 'dance', name: '舞蹈', group: '有氧', iconLabel: '舞', color: '#6c6478', builtIn: true },
  { id: 'aerobics', name: '有氧操', group: '有氧', iconLabel: '操', color: '#6a6876', builtIn: true },
  { id: 'climb', name: '攀岩', group: '户外', iconLabel: '攀', color: '#5e6f60', builtIn: true },
  { id: 'outdoor', name: '户外运动', group: '户外', iconLabel: '野', color: '#5d705d', builtIn: true },
  { id: 'other', name: '其他', group: '自定义', iconLabel: '其', color: '#74777d', builtIn: true }
];

function getCategoryById(id) {
  return EXERCISE_CATEGORIES.find(category => category.id === id) || EXERCISE_CATEGORIES[0];
}

function getCategoryDisplay(input) {
  const category = getCategoryById(input.categoryId);
  const customName = String(input.customCategoryName || '').trim();

  if (category.id === 'other' && customName) {
    return {
      categoryName: customName,
      iconLabel: customName.slice(0, 1),
      color: category.color
    };
  }

  return {
    categoryName: category.name,
    iconLabel: category.iconLabel,
    color: category.color
  };
}

module.exports = {
  EXERCISE_CATEGORIES,
  getCategoryById,
  getCategoryDisplay
};
