// shim.js — MESIN (R3): hook Module._load agar require('socket.io')/require('lz-string')
// di seluruh otak terhubung ke deps.js (bundel esbuild). Tanpa logika lain.
var Module = require('module');
var P = require('path');
var deps = require(P.join(__dirname, 'deps.js'));
var origLoad = Module._load;
Module._load = function (request, parent, isMain) {
    if (request === 'socket.io') return deps.socketio;
    if (request === 'lz-string') return deps.lzstring;
    return origLoad.apply(this, arguments);
};
