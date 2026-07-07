const EXERCISE_CATEGORIES = [
  { id: 'run', name: '跑步', group: '有氧', iconLabel: '跑', iconPath: '/assets/exercise-icons/run.png', color: '#4c5b71', builtIn: true },
  { id: 'walk', name: '步行', group: '有氧', iconLabel: '走', iconPath: '/assets/exercise-icons/walk.png', color: '#516072', builtIn: true },
  { id: 'hike', name: '徒步', group: '户外', iconLabel: '徒', iconPath: '/assets/exercise-icons/hike.png', color: '#66748a', builtIn: true },
  { id: 'cycle-outdoor', name: '户外骑行', group: '骑行', iconLabel: '骑', iconPath: '/assets/exercise-icons/cycle-outdoor.png', color: '#50647d', builtIn: true },
  { id: 'cycle-indoor', name: '室内骑行', group: '骑行', iconLabel: '单', iconPath: '/assets/exercise-icons/cycle-indoor.png', color: '#5c6e84', builtIn: true },
  { id: 'swim', name: '游泳', group: '水上', iconLabel: '泳', iconPath: '/assets/exercise-icons/swim.png', color: '#4f6f8f', builtIn: true },
  { id: 'strength', name: '力量训练', group: '力量', iconLabel: '力', iconPath: '/assets/exercise-icons/strength.png', color: '#586377', builtIn: true },
  { id: 'hiit', name: 'HIIT', group: '力量', iconLabel: '高', iconPath: '/assets/exercise-icons/hiit.png', color: '#6a5d75', builtIn: true },
  { id: 'yoga', name: '瑜伽', group: '身心', iconLabel: '瑜', iconPath: '/assets/exercise-icons/yoga.png', color: '#596f6b', builtIn: true },
  { id: 'pilates', name: '普拉提', group: '身心', iconLabel: '普', iconPath: '/assets/exercise-icons/pilates.png', color: '#64716a', builtIn: true },
  { id: 'stretch', name: '拉伸', group: '恢复', iconLabel: '伸', iconPath: '/assets/exercise-icons/stretch.png', color: '#6c7480', builtIn: true },
  { id: 'soccer', name: '足球', group: '球类', iconLabel: '足', iconPath: '/assets/exercise-icons/soccer.png', color: '#526d5d', builtIn: true },
  { id: 'basketball', name: '篮球', group: '球类', iconLabel: '篮', iconPath: '/assets/exercise-icons/basketball.png', color: '#705f53', builtIn: true },
  { id: 'tennis', name: '网球', group: '球类', iconLabel: '网', iconPath: '/assets/exercise-icons/tennis.png', color: '#626f4f', builtIn: true },
  { id: 'functional', name: '综合体能', group: '力量', iconLabel: '综', iconPath: '/assets/exercise-icons/functional.png', color: '#5c6274', builtIn: true },
  { id: 'core', name: '核心训练', group: '力量', iconLabel: '核', iconPath: '/assets/exercise-icons/core.png', color: '#5c6274', builtIn: true },
  { id: 'elliptical', name: '椭圆机', group: '器械', iconLabel: '椭', iconPath: '/assets/exercise-icons/elliptical.png', color: '#52677c', builtIn: true },
  { id: 'rowing', name: '划船机', group: '器械', iconLabel: '划', iconPath: '/assets/exercise-icons/rowing.png', color: '#536b78', builtIn: true },
  { id: 'stairs', name: '爬楼梯', group: '器械', iconLabel: '梯', iconPath: '/assets/exercise-icons/stairs.png', color: '#647085', builtIn: true },
  { id: 'dance', name: '舞蹈', group: '有氧', iconLabel: '舞', iconPath: '/assets/exercise-icons/dance.png', color: '#6c6478', builtIn: true },
  { id: 'aerobics', name: '有氧操', group: '有氧', iconLabel: '操', iconPath: '/assets/exercise-icons/aerobics.png', color: '#6a6876', builtIn: true },
  { id: 'climb', name: '攀岩', group: '户外', iconLabel: '攀', iconPath: '/assets/exercise-icons/climb.png', color: '#5e6f60', builtIn: true },
  { id: 'outdoor', name: '户外运动', group: '户外', iconLabel: '野', iconPath: '/assets/exercise-icons/outdoor.png', color: '#5d705d', builtIn: true },
  { id: 'other', name: '其他', group: '自定义', iconLabel: '其', iconPath: '/assets/exercise-icons/other.png', color: '#74777d', builtIn: true }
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
      iconPath: category.iconPath,
      color: category.color
    };
  }

  return {
    categoryName: category.name,
    iconLabel: category.iconLabel,
    iconPath: category.iconPath,
    color: category.color
  };
}

module.exports = {
  EXERCISE_CATEGORIES,
  getCategoryById,
  getCategoryDisplay
};
