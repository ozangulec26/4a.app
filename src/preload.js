'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const call = (name, ...a) => ipcRenderer.invoke(name, ...a);
contextBridge.exposeInMainWorld('studyo', {
  platform: process.platform,
  version: () => call('app:version'),
  db: { all: () => call('db:all'), set: (k, v) => call('db:set', k, v), delete: k => call('db:delete', k) },
  blob: { add: (bytes, type) => call('blob:add', bytes, type), delete: id => call('blob:delete', id) },
  save: (name, bytes) => call('file:save', name, bytes),
  account: { get: () => call('account:get'), connect: (kind, k, n) => call('account:connect', kind, k, n), use: kind => call('account:use', kind), rename: (k, n) => call('account:rename', k, n), onChange: f => ipcRenderer.on('account:change', (_e, a) => f(a)), model: (kind, id) => call('account:model', kind, id), disconnect: kind => call('account:disconnect', kind), keys: kind => call('account:keys', kind) },
  d5: { open: () => call('d5:open'), logout: () => call('d5:logout') },
  storage: { info: () => call('storage:info'), open: id => call('storage:open', id), clear: () => call('storage:clear'), folder: () => call('storage:folder'), blobs: () => call('storage:blobs'), backup: () => call('storage:backup') },
  prefs: { get: () => call('prefs:get'), set: (k, v) => call('prefs:set', k, v) },
  update: { check: () => call('update:check'), apply: () => call('update:apply'), onState: f => ipcRenderer.on('update:state', (_e, st, x) => f(st, x)) },
  claude: {
    send: (id, body) => call('claude:send', id, body),
    abort: id => call('claude:abort', id),
    onText: f => ipcRenderer.on('claude:text', (_e, id, text) => f(id, text)),
  },
});
