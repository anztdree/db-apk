
'use strict';
/* User.loginGame — masuk pertama (FASE 2 #13). Field respons 1:1 probe live 16 Des:
   {loginToken, userId, nickName, headerImage, isCreated, errorCode, errorMessage, channelCode}
   Mod: auto-register, TANPA pembatasan channel (asli menolak channel asing → errorCode 103). */
var store = require('../../data/store.js');
module.exports = function (msg, ctx) {
  var userId = String((msg && msg.userId) || '').trim();
  if (!userId) return W.ok({ errorCode: 401, errorMessage: 'userId kosong' });
  var user = store.load(userId) || store.create(userId, msg || {});
  user.lastLogin = new Date().toISOString();
  user.channel = String((msg && msg.fromChannel) || user.channel || '');
  user.subChannel = String((msg && msg.subChannel) || user.subChannel || '');
  store.save(user);
  return W.ok({
    loginToken: 'mod-' + userId + '-' + Date.now().toString(36),
    userId: user.userId,
    nickName: user.nickName,
    headerImage: user.headerImage || '',
    isCreated: !!user.isCreated,
    errorCode: 0,
    errorMessage: '',
    channelCode: user.channel || ''
  });
};
