import { View } from './View.js';
import { escapeHtml } from './components.js';
import { revealedKeys } from './selectors.js';

/** Riel derecho: cada resultado aparece cuando el paso que lo calcula ya se mostró. */
export class RailView extends View {
  constructor(root, actions) {
    super(root, actions, {
      copy: async (text, button) => {
        await actions.copy(text);
        button.textContent = '✓';
        setTimeout(() => { button.textContent = '⧉'; }, 1200);
      },
    });
  }

  render(state) {
    if (!state.lesson) {
      this.root.innerHTML = '<h4>Resultado</h4><p class="pending">—</p>';
      return;
    }
    const seen = revealedKeys(state);
    const fresh = new Set(state.lesson.steps[state.step].reveals);
    const items = state.lesson.results.map((r) => (seen.has(r.key)
      ? `<dt>${escapeHtml(r.label)}</dt><dd class="${fresh.has(r.key) ? 'fresh' : ''}"><span>${escapeHtml(r.value)}</span>
          ${r.value === '—' ? '' : `<button class="cp" data-action="copy" data-arg="${escapeHtml(r.value)}" title="Copiar" aria-label="Copiar ${escapeHtml(r.label)}">⧉</button>`}</dd>`
      : `<dt>${escapeHtml(r.label)}</dt><dd class="pending">—</dd>`)).join('');
    this.root.innerHTML = `<h4>Resultado</h4><dl>${items}</dl>
      <div class="chips">${state.lesson.chips.map(escapeHtml).join(' · ')}</div>`;
  }
}
