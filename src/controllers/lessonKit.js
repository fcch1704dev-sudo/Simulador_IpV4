import { formatCount } from '../domain/validation/parseCount.js';

/**
 * Piezas comunes para armar una "lección" (el modelo de vista que dibuja la pantalla).
 * Marcado en los textos de cálculo:  [[resaltado]]  y  ((tenue)).  La vista lo escapa y lo convierte.
 */
export const hl = (text) => `[[${text}]]`;
export const mute = (text) => `((${text}))`;
export const fmt = formatCount;
export const bin8 = (n) => n.toString(2).padStart(8, '0');

/** Zonas de color de los 32 bits: R = red de la clase, S = subred, H = host, N = neutro. */
export function zonesFor(classPrefix, prefix = classPrefix) {
  return Array.from({ length: 32 }, (_, i) => (i < classPrefix ? 'R' : i < prefix ? 'S' : 'H'));
}
export const NEUTRAL = Array(32).fill('N');

/** Una fila del tablero de 32 bits. `hiddenOctets` (1–4) se muestran como puntos. */
export function boardRow(label, address, zones, hiddenOctets = []) {
  return { label, bits: address.bits(), decimal: address.toString(), zones, hiddenOctets };
}

export function legend({ R, S, H } = {}) {
  return [
    R !== undefined && { zone: 'R', text: `R red (${R})` },
    S !== undefined && { zone: 'S', text: `S subred (${S})` },
    H !== undefined && { zone: 'H', text: `H host (${H})` },
  ].filter(Boolean);
}

export function summaryRow(label, value, address = null, zones = null) {
  return { label, value, bits: address ? address.bits() : null, zones };
}

/** Líneas de divisiones sucesivas (se usan en conversión y en localizar). */
export function divisionLines(divisions) {
  return divisions.map((d) => `${String(d.dividend).padStart(7)} ÷ 2 = ${String(d.quotient).padEnd(7)} resto ${hl(d.remainder)}`);
}

/** Intentos 2^n hasta que alcanza (procedimiento del cuaderno). */
export function attemptLines(attempts, { minusTwo = false, target }) {
  return attempts.map((a) => {
    const formula = minusTwo ? `2^${a.bits} − 2 = ${fmt(a.value)}` : `2^${a.bits} = ${fmt(a.value)}`;
    return a.ok ? `${formula.padEnd(22)} ≥ ${fmt(target)}  ${hl('✓ alcanza')}` : mute(`${formula.padEnd(22)} < ${fmt(target)}  ✗`);
  });
}

/** Una lección siempre cierra con su resumen completo. */
export function summaryStep(rows, why = 'Todos los datos juntos. En los bits, la parte de subred (S) va resaltada.') {
  return { title: 'Resumen', why, summary: rows, final: true, reveals: [] };
}
