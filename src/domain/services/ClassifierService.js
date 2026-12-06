import { IPv4Address } from '../valueObjects/IPv4Address.js';
import { SubnetMask } from '../valueObjects/SubnetMask.js';
import { InvalidInputError } from '../errors/InvalidInputError.js';

/** Reglas de clase como datos: agregar una regla no obliga a modificar la lógica (Open/Closed). */
const CLASS_RULES = [
  { letter: 'A', maxFirstOctet: 127, defaultPrefix: 8, leadingBits: '0', range: '1 – 127' },
  { letter: 'B', maxFirstOctet: 191, defaultPrefix: 16, leadingBits: '10', range: '128 – 191' },
  { letter: 'C', maxFirstOctet: 223, defaultPrefix: 24, leadingBits: '110', range: '192 – 223' },
  { letter: 'D', maxFirstOctet: 239, defaultPrefix: null, leadingBits: '1110', range: '224 – 239 (multicast)' },
  { letter: 'E', maxFirstOctet: 255, defaultPrefix: null, leadingBits: '1111', range: '240 – 255 (experimental)' },
];

/** Bloques privados y de uso especial; el primero que contiene la IP define su tipo. */
const SPECIAL_BLOCKS = [
  { network: '10.0.0.0', prefix: 8, kind: 'Privada', reason: 'está en el rango privado 10.0.0.0 – 10.255.255.255' },
  { network: '172.16.0.0', prefix: 12, kind: 'Privada', reason: 'está en el rango privado 172.16.0.0 – 172.31.255.255' },
  { network: '192.168.0.0', prefix: 16, kind: 'Privada', reason: 'está en el rango privado 192.168.0.0 – 192.168.255.255' },
  { network: '127.0.0.0', prefix: 8, kind: 'Uso especial', reason: 'loopback: pruebas dentro del propio equipo' },
  { network: '0.0.0.0', prefix: 8, kind: 'Uso especial', reason: '"esta red": no se asigna a hosts' },
  { network: '169.254.0.0', prefix: 16, kind: 'Uso especial', reason: 'enlace local (APIPA)' },
  { network: '224.0.0.0', prefix: 3, kind: 'Uso especial', reason: 'clases D y E: multicast y experimental, no se usan para hosts' },
].map((block) => ({ ...block, mask: SubnetMask.fromPrefix(block.prefix), base: IPv4Address.fromString(block.network) }));

/** Requerimientos 3, 4 y 5: clase, tipo de dirección y máscara original. */
export class ClassifierService {
  classify(text) {
    const address = IPv4Address.fromString(text);
    const rule = CLASS_RULES.find((r) => address.firstOctet() <= r.maxFirstOctet);
    const result = {
      address,
      firstOctetBinary: address.toBinary().slice(0, 8),
      ipClass: rule,
      type: this.#addressType(address),
    };
    if (rule.defaultPrefix === null) return result;

    const defaultMask = SubnetMask.fromPrefix(rule.defaultPrefix);
    return {
      ...result,
      defaultMask,
      network: address.and(defaultMask),
      networkBits: defaultMask.prefix,
      hostBits: defaultMask.hostBits,
    };
  }

  /** El subnetting clásico (FLSM) parte de la máscara de clase: solo A, B y C la tienen. */
  classifyForSubnetting(text) {
    const result = this.classify(text);
    if (!result.defaultMask) {
      throw new InvalidInputError(`${result.address} es clase ${result.ipClass.letter}; el subnetting solo usa clases A, B y C.`, 'ip');
    }
    return result;
  }

  #addressType(address) {
    const block = SPECIAL_BLOCKS.find((b) => address.and(b.mask).equals(b.base));
    return block
      ? { kind: block.kind, reason: block.reason }
      : { kind: 'Pública', reason: 'no pertenece a ningún rango privado ni de uso especial' };
  }
}
