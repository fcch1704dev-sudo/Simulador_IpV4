/**
 * Búsqueda de bits "por tanteo", igual que se hace en el cuaderno.
 * Devuelve también los intentos para mostrarlos en el procedimiento.
 */

/** Menor s tal que 2^s ≥ subredes pedidas (mínimo 1 bit prestado). */
export function bitsForSubnets(required) {
  const attempts = [];
  let bits = 1;
  while (2 ** bits < required) {
    attempts.push({ bits, value: 2 ** bits, ok: false });
    bits++;
  }
  attempts.push({ bits, value: 2 ** bits, ok: true });
  return { bits, attempts };
}

/** Menor h tal que 2^h − 2 ≥ hosts pedidos (se restan red y broadcast). */
export function bitsForHosts(required) {
  const attempts = [];
  let bits = 2;
  while (2 ** bits - 2 < required) {
    attempts.push({ bits, value: 2 ** bits - 2, ok: false });
    bits++;
  }
  attempts.push({ bits, value: 2 ** bits - 2, ok: true });
  return { bits, attempts };
}
