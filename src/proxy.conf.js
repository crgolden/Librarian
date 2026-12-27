const { env } = require('node:process');

const DEFAULT_TARGET = 'https://localhost:7135';

function proxyTarget() {
  if (env.ASPNETCORE_HTTPS_PORT) {
    return `https://localhost:${env.ASPNETCORE_HTTPS_PORT}`;
  }
  if (env.ASPNETCORE_URLS) {
    return env.ASPNETCORE_URLS.split(';')[0];
  }
  return DEFAULT_TARGET;
}

const target = proxyTarget();

const PROXY_CONFIG = [
  {
    context: ['/bff', '/curator/api'],
    target,
    secure: false
  }
];

module.exports = PROXY_CONFIG;
