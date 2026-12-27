
import { createCuratorApp } from './curator.js';
import e2eSettings from '../e2e-settings.json';

const app = createCuratorApp();

app.listen(e2eSettings.ports.mockCurator);
