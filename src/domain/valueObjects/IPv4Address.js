import { InvalidInputError } from '../errors/InvalidInputError.js';

const BITS = 32;
const OCTET_MAX = 255;
const DOTTED_DECIMAL = /^\d{1,3}(\.\d{1,3}){3}$/;

/**
 * Value Object: una dirección IPv4 válida e inmutable.
 * Se guarda como entero sin signo de 32 bits para operar con AND / OR directamente.
 */
export class IPv4Address {
  #value;

  constructor(value) {
    this.#value = value >>> 0;   // >>> 0 fuerza "sin signo": evita negativos en direcciones ≥ 128.0.0.0
    Object.freeze(this);
  }

  static fromString(text) {
    const clean = String(text ?? '').trim();
    if (!DOTTED_DECIMAL.test(clean)) {
      throw new InvalidInputError(`"${clean}" no es una IPv4: deben ser 4 números separados por puntos.`, 'ip');
    }
    const octets = clean.split('.').map(Number);
    const tooBig = octets.findIndex((octet) => octet > OCTET_MAX);
    if (tooBig !== -1) {
      throw new InvalidInputError(`El octeto ${tooBig + 1} (${octets[tooBig]}) es mayor que 255.`, 'ip');
    }
    return IPv4Address.fromOctets(octets);
  }

  static fromOctets([a, b, c, d]) {
    return new IPv4Address(a * 2 ** 24 + b * 2 ** 16 + c * 2 ** 8 + d);
  }

  static fromInteger(value) {
    return new IPv4Address(value);
  }

  toInteger() {
    return this.#value;
  }

  octets() {
    const v = this.#value;
    return [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
  }

  toString() {
    return this.octets().join('.');
  }

  toBinary() {
    return this.octets().map((octet) => octet.toString(2).padStart(8, '0')).join('.');
  }

  bits() {
    return this.#value.toString(2).padStart(BITS, '0');
  }

  firstOctet() {
    return this.octets()[0];
  }

  and(mask) {
    return new IPv4Address(this.#value & mask.toInteger());
  }

  or(mask) {
    return new IPv4Address(this.#value | mask.toInteger());
  }

  plus(offset) {
    return new IPv4Address(this.#value + offset);
  }

  equals(other) {
    return other instanceof IPv4Address && other.toInteger() === this.#value;
  }
}
