import { IPv4Address } from '../valueObjects/IPv4Address.js';
import { InvalidInputError } from '../errors/InvalidInputError.js';

const POSITIONAL_VALUES = [128, 64, 32, 16, 8, 4, 2, 1];
const DOTTED_BINARY = /^[01]{8}(\.[01]{8}){3}$/;

/** Requerimientos 1 y 2: conversión decimal ↔ binario mostrando el procedimiento. */
export class ConversionService {
  decimalToBinary(text) {
    const address = IPv4Address.fromString(text);
    const octets = address.octets().map((decimal) => {
      const binary = decimal.toString(2).padStart(8, '0');
      return {
        decimal,
        binary,
        divisions: successiveDivisions(decimal),
        positionalSum: onesValues(binary),
      };
    });
    return { decimal: address.toString(), binary: address.toBinary(), octets, address };
  }

  binaryToDecimal(text) {
    const clean = String(text ?? '').trim();
    if (!DOTTED_BINARY.test(clean)) {
      throw new InvalidInputError('Ingrese 32 bits en 4 grupos de 8 separados por puntos (ej. 11000000.10101000.00000001.00010100).', 'binary');
    }
    const octets = clean.split('.').map((binary) => {
      const positionalSum = onesValues(binary);
      return { binary, positionalSum, decimal: positionalSum.reduce((sum, v) => sum + v, 0) };
    });
    const address = IPv4Address.fromOctets(octets.map((o) => o.decimal));
    return { binary: clean, decimal: address.toString(), octets, address };
  }

  /** Detecta si el texto está en binario o en decimal, para un único campo de entrada. */
  convert(text) {
    return DOTTED_BINARY.test(String(text ?? '').trim())
      ? { direction: 'binaryToDecimal', ...this.binaryToDecimal(text) }
      : { direction: 'decimalToBinary', ...this.decimalToBinary(text) };
  }
}

/** Divisiones sucesivas entre 2; los restos leídos de abajo hacia arriba forman el binario. */
export function successiveDivisions(number) {
  if (number === 0) return [{ dividend: 0, quotient: 0, remainder: 0 }];
  const rows = [];
  for (let n = number; n > 0; n = Math.floor(n / 2)) {
    rows.push({ dividend: n, quotient: Math.floor(n / 2), remainder: n % 2 });
  }
  return rows;
}

function onesValues(binary) {
  return POSITIONAL_VALUES.filter((_, i) => binary[i] === '1');
}
