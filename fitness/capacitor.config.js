const m = require('./marca.js');
module.exports = { appId: m.appId, appName: m.nome, webDir: 'www',
  loggingBehavior: 'none' }; // o registro do aparelho não recebe o conteúdo das chamadas (o peso não aparece nele)
