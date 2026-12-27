
import { readFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { createOidcApp } from './oidc.js';
import { OIDC_TLS_CERT_PATH, OIDC_TLS_KEY_PATH } from './oidc-tls-paths.js';
import { MOCK_OIDC_ORIGIN } from './mock-endpoints.js';
import e2eSettings from '../e2e-settings.json';


createOidcApp(MOCK_OIDC_ORIGIN).then(app => {
  const key = readFileSync(OIDC_TLS_KEY_PATH);
  const cert = readFileSync(OIDC_TLS_CERT_PATH);
  createServer({ key, cert }, app).listen(e2eSettings.ports.mockOidc);
});
