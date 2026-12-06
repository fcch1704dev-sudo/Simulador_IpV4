import { View } from './View.js';
import { escapeHtml } from './components.js';
import { isLocked, progress } from './selectors.js';

/** Barra lateral tipo curso: los 5 módulos; el activo muestra sus pasos con su avance. */
export class SidebarView extends View {
  constructor(root, actions, modules) {
    super(root, actions);
    this.modules = modules;
  }

  render(state) {
    const active = this.modules.find((m) => m.id === state.moduleId);
    const pct = progress(state);
    this.root.innerHTML = `
      <h2>${escapeHtml(active.name)}</h2>
      <div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
      <div class="pct">${pct}% completado</div>
      <nav aria-label="Módulos">${this.modules.map((m, i) => this.#module(m, i, state)).join('')}</nav>`;
  }

  #module(module, index, state) {
    const isActive = module.id === state.moduleId;
    const steps = isActive && state.lesson ? `<ul>${state.lesson.steps.map((step, j) => this.#step(step, j, state)).join('')}</ul>` : '';
    return `<div class="mod ${isActive ? 'active' : ''}">
      <button data-action="selectModule" data-arg="${module.id}" aria-current="${isActive}">${index + 1}. ${escapeHtml(module.name)}
        <span>${isActive ? '⌃' : '⌄'}</span></button>${steps}</div>`;
  }

  #step(step, index, state) {
    const done = index < state.step && !isLocked(state, index);
    const classes = [index === state.step && 'on', done && 'done'].filter(Boolean).join(' ');
    return `<li><button class="${classes}" data-action="goToStep" data-arg="${index}">
      <span class="sn">${step.final ? '★' : index + 1}</span>${escapeHtml(step.title)}<span class="ck">${done ? '✓' : ''}</span></button></li>`;
  }
}
