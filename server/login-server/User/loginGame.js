
'use strict';
/* User.loginGame — first entry (FASE 2 #13). Response fields 1:1 with the live probe (16 Des):
   {loginToken, userId, nickName, headerImage, isCreated, errorCode, errorMessage, channelCode}
   Local behavior: auto-register, no channel restriction (the live server rejects foreign
   channels → errorCode 103). */
var store = require('../../sdk-server/data/store.js');
function token() { var h = '', i, c = '0123456789abcdef'; for (i = 0; i < 32; i++) h += c[Math.floor(Math.random() * 16)]; return h; }
module.exports = function (msg, ctx) {
  var userId = String((msg && msg.userId) || '').trim();
  if (!userId) return W.ok({ errorCode: 401, errorMessage: 'userId is empty' });
  var user = store.load(userId) || store.create(userId, msg || {});
  user.lastLogin = new Date().toISOString();
  user.channel = String((msg && msg.fromChannel) || user.channel || '');
  user.subChannel = String((msg && msg.subChannel) || user.subChannel || '');
  store.save(user);
  return W.ok({
    loginToken: token(),
    userId: user.userId,
    nickName: user.nickName,
    headerImage: user.headerImage || '',
    isCreated: !!user.isCreated,
    errorCode: 0,
    errorMessage: '',
    channelCode: user.channel || ''
  });
};
