import { View } from './View.js';
import { escapeHtml } from './components.js';
import { stateKey } from '../app/state.js';

/** Encabezado del módulo, opciones y formulario. Solo reescribe los campos cuando cambia el módulo o se carga un ejemplo, para no borrar lo que el usuario escribe. */
export class FormView extends View {
  #signature = '';

  constructor(root, actions, modules) {
    super(root, actions, { clearForm: () => this.#clear() });
    this.modules = modules;
    root.addEventListener('submit', (event) => {
      event.preventDefault();
      this.actions.submit(Object.fromEntries(new FormData(event.target)));
    });
  }

  render(state) {
    const module = this.modules.find((m) => m.id === state.moduleId);
    const signature = `${state.moduleId}|${state.option}|${state.formVersion}`;
    if (signature !== this.#signature) {
      this.#signature = signature;
      this.root.innerHTML = this.#template(module, state);
    }
    this.#showFeedback(state);
  }

  #template(module, state) {
    const number = this.modules.indexOf(module) + 1;
    const values = state.values[stateKey(state.moduleId, state.option)] ?? {};
    const options = module.options.length
      ? `<div class="seg" role="group" aria-label="Tipo de cálculo">${module.options.map((o) =>
        `<button data-action="selectOption" data-arg="${o.id}" aria-pressed="${o.id === state.option}">${escapeHtml(o.label)}</button>`).join('')}</div>`
      : '';
    const fields = module.fields(state.option).map((f) => `
      <label class="field ${f.size}" data-accepts="${f.accepts.join(' ')}"><span>${escapeHtml(f.label)}</span>
        <input name="${f.name}" value="${escapeHtml(values[f.name] ?? '')}" placeholder="${escapeHtml(f.placeholder)}" autocomplete="off" spellcheck="false"></label>`).join('');
    return `
      <div class="eyebrow">Módulo ${number} · Requerimientos ${escapeHtml(module.requirements)}</div>
      <h1>${escapeHtml(module.title)}</h1>
      ${options}
      <form class="form" novalidate>${fields}
        <button class="btn" type="submit">Calcular</button>
        <button class="btn ghost" type="button" data-action="clearForm">Limpiar</button>
      </form>
      <p class="hint" id="exampleHint"></p>
      <p class="err" id="formError" role="alert" hidden></p>`;
  }

  /** El error aparece bajo el formulario y marca el campo que lo causó. */
  #showFeedback(state) {
    const errorEl = this.root.querySelector('#formError');
    errorEl.hidden = !state.error;
    errorEl.textContent = state.error?.message ?? '';
    this.root.querySelectorAll('.field').forEach((field) => {
      const invalid = Boolean(state.error?.field && field.dataset.accepts.split(' ').includes(state.error.field));
      field.querySelector('input').setAttribute('aria-invalid', String(invalid));
    });
    const label = state.exampleLabels[stateKey(state.moduleId, state.option)];
    this.root.querySelector('#exampleHint').textContent = label ? `Ejemplo cargado: ${label}` : '';
  }

  #clear() {
    this.root.querySelectorAll('input').forEach((input) => { input.value = ''; });
    this.root.querySelector('input')?.focus();
  }
}
