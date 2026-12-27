
import { writeFileSync } from 'node:fs';
import { generate } from 'selfsigned';
import { OIDC_TLS_CERT_PATH, OIDC_TLS_KEY_PATH } from './oidc-tls-paths.js';
import { SELFSIGNED_CONSTANTS } from './selfsigned-constants.js';
import { LOCAL_HOST } from '../../src/shared/local-host';

generate([{ name: SELFSIGNED_CONSTANTS.commonNameAttribute, value: LOCAL_HOST }], { algorithm: SELFSIGNED_CONSTANTS.sha256 }).then(pems => {
  writeFileSync(OIDC_TLS_CERT_PATH, pems.cert);
  writeFileSync(OIDC_TLS_KEY_PATH, pems.private);
});
