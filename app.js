const storage = require('./utils/storage');

App({
  globalData: {
    state: storage.loadState()
  },

  getState() {
    return this.globalData.state;
  },

  setState(nextState) {
    this.globalData.state = nextState;
    storage.saveState(nextState);
  },

  onHide() {
    storage.flushState(this.globalData.state);
  }
});
