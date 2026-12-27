import { LOCAL_HOST } from '../../src/shared/local-host';
import e2eSettings from '../e2e-settings.json';

export const SSR_ORIGIN = `http://${LOCAL_HOST}:${e2eSettings.ports.ssr}`;

export const MOCK_CURATOR_ORIGIN = `http://${LOCAL_HOST}:${e2eSettings.ports.mockCurator}`;

export const MOCK_OIDC_ORIGIN = `https://${LOCAL_HOST}:${e2eSettings.ports.mockOidc}`;

export const MOCK_OIDC_COOKIE_URL = `http://${LOCAL_HOST}:${e2eSettings.ports.mockOidc}`;
