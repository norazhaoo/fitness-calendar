function getCustomNavBarStyle(wxApi = typeof wx !== 'undefined' ? wx : null) {
  if (!wxApi || !wxApi.getSystemInfoSync) {
    return '';
  }

  try {
    const systemInfo = wxApi.getSystemInfoSync();
    const statusBarHeight = Math.max(0, Number(systemInfo.statusBarHeight) || 0);
    let contentHeight = 44;

    if (wxApi.getMenuButtonBoundingClientRect) {
      const menuButton = wxApi.getMenuButtonBoundingClientRect();
      const menuTop = Number(menuButton.top);
      const menuHeight = Number(menuButton.height);

      if (Number.isFinite(menuTop) && Number.isFinite(menuHeight) && menuHeight > 0) {
        contentHeight = menuHeight + Math.max(0, menuTop - statusBarHeight) * 2;
      }
    }

    return `height: ${Math.ceil(statusBarHeight + contentHeight)}px; padding-top: ${Math.ceil(statusBarHeight)}px;`;
  } catch (error) {
    return '';
  }
}

module.exports = {
  getCustomNavBarStyle
};
