'use strict';
/* serverItem.js — daftar server otak (sumber tunggal GetServerList).
   urlInner memakai pola asli port+10 (bukti probe 2115/2115 live, 16 Des). */
module.exports = {
  list: function () {
    var cfg = require('../config.json');
    var main = cfg['main-server'] || { port: 9002 };
    return [{
      serverId: '1',
      url: 'http://127.0.0.1:' + main.port,
      new: false, hot: true,
      name: 'Server Mod 1',
      online: true,
      openDate: new Date().toISOString(),
      offlineReason: '',
      merge: false, mergeTo: '',
      urlInner: 'http://127.0.0.1:' + (main.port + 10),
      chatInner: ''
    }];
  }
};
