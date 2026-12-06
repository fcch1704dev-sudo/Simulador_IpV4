import { InvalidInputError } from '../errors/InvalidInputError.js';
import { IPv4Address } from './IPv4Address.js';

const BITS = 32;
const PREFIX_ONLY = /^\/?\d{1,2}$/;
const CONTIGUOUS_ONES = /^1*0*$/;

/**
 * Value Object: máscara de subred válida (unos contiguos seguidos de ceros).
 * Acepta tres formas de escritura: "/26", "26" o "255.255.255.192".
 */
export class SubnetMask {
  #prefix;

  constructor(prefix) {
    if (!Number.isInteger(prefix) || prefix < 0 || prefix > BITS) {
      throw new InvalidInputError(`El prefijo /${prefix} no existe: debe estar entre /0 y /32.`, 'mask');
    }
    this.#prefix = prefix;
    Object.freeze(this);
  }

  static fromPrefix(prefix) {
    return new SubnetMask(prefix);
  }

  static fromString(text) {
    const clean = String(text ?? '').trim();
    if (PREFIX_ONLY.test(clean)) return new SubnetMask(Number(clean.replace('/', '')));

    const asAddress = IPv4Address.fromString(clean);
    const bits = asAddress.bits();
    if (!CONTIGUOUS_ONES.test(bits)) {
      throw new InvalidInputError(`La máscara ${clean} no es válida: los unos deben ir seguidos (${asAddress.toBinary()}).`, 'mask');
    }
    return new SubnetMask(bits.indexOf('0') === -1 ? BITS : bits.indexOf('0'));
  }

  get prefix() {
    return this.#prefix;
  }

  get hostBits() {
    return BITS - this.#prefix;
  }

  /** Cantidad de direcciones por subred (tamaño del bloque) = 2^bits de host. */
  get blockSize() {
    return 2 ** this.hostBits;
  }

  toInteger() {
    return this.#prefix === 0 ? 0 : (0xFFFFFFFF << this.hostBits) >>> 0;
  }

  /** Complemento de la máscara: los bits de host en 1. Sirve para obtener el broadcast. */
  wildcard() {
    return IPv4Address.fromInteger(~this.toInteger() >>> 0);
  }

  toAddress() {
    return IPv4Address.fromInteger(this.toInteger());
  }

  toString() {
    return this.toAddress().toString();
  }

  toBinary() {
    return this.toAddress().toBinary();
  }

  /** Octeto (1–4) donde termina la máscara y salto entre subredes en ese octeto. */
  jump() {
    const octet = this.#prefix === 0 ? 1 : Math.ceil(this.#prefix / 8);
    const value = this.toAddress().octets()[octet - 1];
    return { octet, value, size: 256 - value };
  }

  equals(other) {
    return other instanceof SubnetMask && other.prefix === this.#prefix;
  }
}
