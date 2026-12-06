/**
 * Base de todas las vistas (la V de MVC). Una vista solo dibuja el estado y traduce
 * los clics a acciones: un botón con data-action="nextStep" llama a controller.nextStep().
 * `localActions` son acciones que solo afectan a la vista (p. ej. limpiar campos).
 */
export class View {
  constructor(root, actions, localActions = {}) {
    this.root = root;
    this.actions = actions;
    root.addEventListener('click', (event) => {
      const target = event.target.closest('[data-action]');
      if (!target || !root.contains(target)) return;
      const name = target.dataset.action;
      const handler = localActions[name] ?? (typeof actions[name] === 'function' ? actions[name].bind(actions) : null);
      if (!handler) return;
      event.preventDefault();
      handler(target.dataset.arg, target);
    });
  }

  /** @abstract */
  render(_state) {}
}
