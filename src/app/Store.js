/**
 * Patrón Observer: guarda el estado de la pantalla y avisa a las vistas suscritas
 * cada vez que cambia. Las vistas nunca se llaman entre sí; solo escuchan al Store.
 */
export class Store {
  #state;
  #listeners = new Set();

  constructor(initialState) {
    this.#state = initialState;
  }

  get state() {
    return this.#state;
  }

  update(patch) {
    this.#state = { ...this.#state, ...patch };
    this.#listeners.forEach((listener) => listener(this.#state));
  }

  subscribe(listener) {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }
}
