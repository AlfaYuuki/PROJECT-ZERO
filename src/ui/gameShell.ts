export type GameStatus =
  | { kind: 'loading'; message: string }
  | { kind: 'ready'; message: string }
  | { kind: 'error'; message: string; detail: string };

export interface GameShell {
  viewport: HTMLElement;
  setStatus: (status: GameStatus) => void;
}

export function createGameShell(root: HTMLElement): GameShell {
  root.innerHTML = `
    <main class="game-frame" aria-label="Project Zero prototype">
      <section class="game-viewport" aria-label="Game viewport">
        <div class="loading-state" role="status" aria-live="polite">
          <span class="loading-mark" aria-hidden="true"></span>
          <span class="loading-copy">Preparing the world…</span>
        </div>
        <div class="error-state" role="alert" hidden></div>
        <header class="game-brand" aria-label="Project Zero">
          <div class="brand-kicker">THE WORLD THAT REMEMBERS</div>
          <h1>PROJECT <span>ZERO</span></h1>
        </header>
        <div class="world-status" aria-live="polite">
          <span class="status-dot" aria-hidden="true"></span><span class="world-status-copy">CONNECTING TO WORLD</span>
        </div>
        <footer class="game-hints">
          <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> MOVE</span>
          <span><kbd>SPACE</kbd> JUMP</span>
          <span><kbd>DRAG</kbd> LOOK</span>
          <span><kbd>SCROLL</kbd> ZOOM</span>
        </footer>
        <div class="vignette" aria-hidden="true"></div>
      </section>
    </main>
  `;

  const viewport = root.querySelector<HTMLElement>('.game-viewport');
  const loading = root.querySelector<HTMLElement>('.loading-state');
  const loadingCopy = root.querySelector<HTMLElement>('.loading-copy');
  const error = root.querySelector<HTMLElement>('.error-state');
  const statusCopy = root.querySelector<HTMLElement>('.world-status-copy');
  const statusDot = root.querySelector<HTMLElement>('.status-dot');
  if (!viewport || !loading || !loadingCopy || !error || !statusCopy || !statusDot) {
    throw new Error('Unable to create the game interface.');
  }

  return {
    viewport,
    setStatus(status) {
      loading.hidden = status.kind !== 'loading';
      error.hidden = status.kind !== 'error';
      statusDot.classList.toggle('is-error', status.kind === 'error');
      if (status.kind === 'loading') {
        loadingCopy.textContent = status.message;
        statusCopy.textContent = 'CONNECTING TO WORLD';
      } else if (status.kind === 'ready') {
        statusCopy.textContent = 'MEMORY SIGNAL · STABLE';
      } else {
        statusCopy.textContent = 'WORLD SIGNAL · LOST';
        error.innerHTML = `<strong>${escapeHtml(status.message)}</strong><span>${escapeHtml(status.detail)}</span><small>Check WebGL support and reload the page.</small>`;
      }
    },
  };
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character] ?? character);
}
