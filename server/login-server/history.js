'use strict';
/* history.js — catatan server terakhir per user (server/data/userData/<id>.history.json) */
var store = require('../data/store.js');
module.exports = {
  get: function (userId) {
    var u = store.load(userId);
    return (u && u.history) || null;
  },
  set: function (userId, serverId) {
    var u = store.load(userId) || store.create(userId, {});
    u.history = String(serverId);
    return store.save(u);
  }
};
