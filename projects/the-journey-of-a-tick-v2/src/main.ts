import '@fontsource-variable/source-serif-4/opsz.css';
import '@fontsource-variable/source-serif-4/opsz-italic.css';
import '@fontsource-variable/mulish';
import './styles.css';
import { App } from './app/app';

const root = document.getElementById('root')!;
const app = new App(root);
// Handle used by the browser tests and the benchmark.
Object.assign(window, { journey: app });
void app.start();
