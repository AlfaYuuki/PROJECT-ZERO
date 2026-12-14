import './styles.css';
import { GameApplication } from './core/GameApplication';
import { createGameShell } from './ui/gameShell';

const root = document.querySelector<HTMLDivElement>('#app');

if (!root) {
  throw new Error('The game root element #app was not found.');
}

const shell = createGameShell(root);
const application = new GameApplication(shell.viewport, shell.setStatus);

void application.start().catch((error: unknown) => {
  shell.setStatus({
    kind: 'error',
    message: 'The 3D scene could not start.',
    detail: error instanceof Error ? error.message : 'An unknown startup error occurred.',
  });
});

window.addEventListener('pagehide', () => application.dispose(), { once: true });
