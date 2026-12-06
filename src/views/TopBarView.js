import { View } from './View.js';

/** Barra superior: modo práctica, ejemplo del banco y tema claro / oscuro. */
export class TopBarView extends View {
  render(state) {
    document.documentElement.dataset.theme = state.theme;
    this.root.innerHTML = `
      <div class="logo" aria-hidden="true">IP</div><b class="brand">Simulador IPv4 · FLSM</b>
      <div class="sp"></div>
      <button class="toggle ${state.practice ? 'on' : ''}" data-action="togglePractice" aria-pressed="${state.practice}">
        <span class="sw"></span>Modo práctica <span class="plus">PLUS</span></button>
      <button class="link" data-action="loadExample">Cargar ejemplo del banco</button>
      <button class="link" data-action="toggleTheme">${state.theme === 'dark' ? '◑ Claro' : '◐ Oscuro'}</button>`;
  }
}
