import { InvalidInputError } from '../errors/InvalidInputError.js';

/** 131072 → "131 072" (separador de miles con espacio, como en el banco). */
export function formatCount(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** Valida cantidades escritas por el usuario (subredes, hosts, número de host…). */
export function parseCount(text, label, min, max = Infinity) {
  const clean = String(text ?? '').trim().replace(/[\s.,]/g, '');
  if (!/^\d+$/.test(clean)) throw new InvalidInputError(`${label} debe ser un número entero positivo.`, 'count');
  const value = Number(clean);
  if (value < min) throw new InvalidInputError(`${label} debe ser al menos ${formatCount(min)}.`, 'count');
  if (value > max) throw new InvalidInputError(`${label} no puede ser mayor que ${formatCount(max)}.`, 'count');
  return value;
}
