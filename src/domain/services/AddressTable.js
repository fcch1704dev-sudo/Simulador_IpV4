import { Subnet } from '../entities/Subnet.js';

export const TABLE_MODE = Object.freeze({ SUMMARY: 'summary', ALL: 'all' });

const HEAD_ROWS = 5;
const TAIL_ROWS = 2;

/**
 * Requerimiento 22: tabla de direccionamiento.
 * Modo resumen = primeras 5 + "⋮" + últimas 2, como en el banco; así una red con
 * miles de subredes no congela la pantalla. Modo todas = cada subred.
 */
export class AddressTable {
  constructor(baseNetwork, mask, total, defaultMode = TABLE_MODE.SUMMARY) {
    this.baseNetwork = baseNetwork;
    this.mask = mask;
    this.total = total;
    this.defaultMode = defaultMode;
    Object.freeze(this);
  }

  /** Devuelve objetos Subnet; el hueco del resumen es { gap: true, from, to } (ordinales ocultos). */
  rows(mode = this.defaultMode) {
    const showAll = mode === TABLE_MODE.ALL || this.total <= HEAD_ROWS + TAIL_ROWS;
    if (showAll) return this.#range(0, this.total);

    const tailStart = this.total - TAIL_ROWS;
    return [
      ...this.#range(0, HEAD_ROWS),
      { gap: true, from: HEAD_ROWS + 1, to: tailStart },
      ...this.#range(tailStart, this.total),
    ];
  }

  /** Las primeras `count` subredes: "Ver todas" pagina para no crear millones de filas de golpe. */
  firstRows(count) {
    return this.#range(0, Math.min(count, this.total));
  }

  #range(from, to) {
    return Array.from({ length: to - from }, (_, i) => Subnet.at(this.baseNetwork, this.mask, from + i));
  }
}
