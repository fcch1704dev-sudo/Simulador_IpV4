import { IPv4Address } from '../valueObjects/IPv4Address.js';
import { SubnetMask } from '../valueObjects/SubnetMask.js';
import { InvalidInputError } from '../errors/InvalidInputError.js';
import { Subnet } from '../entities/Subnet.js';
import { describeMask } from './NetworkAnalysisService.js';
import { successiveDivisions } from './ConversionService.js';
import { parseCount } from '../validation/parseCount.js';

/**
 * Requerimientos 18–21 (documento "Obtener el número o dirección IP de un host o subred").
 * La idea común: separar los 32 bits en porciones y leer una porción como número decimal.
 */
export class HostLocatorService {
  #classifier;

  constructor(classifier) {
    this.#classifier = classifier;
  }

  /** 18. Número de host: la porción de host leída en decimal. */
  hostNumber(ipText, maskText) {
    const address = IPv4Address.fromString(ipText);
    const mask = requireHosts(SubnetMask.fromString(maskText));
    const bits = address.bits();
    const hostPortion = bits.slice(mask.prefix);
    const values = positionalValues(hostPortion);
    const number = values.reduce((sum, v) => sum + v.value, 0);

    if (number === 0) throw new InvalidInputError(`${address} /${mask.prefix} es la dirección de red (host en ceros), no un host.`, 'ip');
    if (number === mask.blockSize - 1) throw new InvalidInputError(`${address} /${mask.prefix} es el broadcast (host en unos), no un host.`, 'ip');
    return { address, mask, networkPortion: bits.slice(0, mask.prefix), hostPortion, values, number, network: address.and(mask) };
  }

  /** 19. IP de un host: el número pasa a binario, se completa con ceros y se suma a la red. */
  ipFromHostNumber(networkText, maskText, numberText) {
    const mask = requireHosts(SubnetMask.fromString(maskText));
    const network = IPv4Address.fromString(networkText).and(mask);
    const number = parseCount(numberText, 'El número de host', 1, mask.blockSize - 2);
    const binary = number.toString(2);
    return {
      network, mask, number, binary,
      divisions: successiveDivisions(number),
      padding: mask.hostBits - binary.length,
      hostPortion: binary.padStart(mask.hostBits, '0'),
      address: network.plus(number),
    };
  }

  /** 20. Subred de un host: los bits de subred leídos en decimal dan el índice; N.° = índice + 1. */
  subnetOfHost(ipText, maskText) {
    const { classification, mask, borrowedBits } = this.#subnettingContext(ipText, maskText);
    const address = IPv4Address.fromString(ipText);
    const bits = address.bits();
    const classPrefix = classification.defaultMask.prefix;
    const subnetBits = bits.slice(classPrefix, mask.prefix);
    const values = positionalValues(subnetBits);
    const index = values.reduce((sum, v) => sum + v.value, 0);
    return {
      classification, mask, address, borrowedBits, values, index,
      ordinal: index + 1,
      networkBits: bits.slice(0, classPrefix),
      subnetBits,
      hostBits: bits.slice(mask.prefix),
      subnet: new Subnet({ index, network: address.and(mask), mask }),
    };
  }

  /** 21. Red y broadcast de la subred N: índice = N − 1, en binario dentro de los bits de subred. */
  locateSubnet(networkText, maskText, ordinalText) {
    const { classification, mask, borrowedBits, subnets } = this.#subnettingContext(networkText, maskText);
    const ordinal = parseCount(ordinalText, 'El número de subred', 1, subnets);
    const index = ordinal - 1;
    return {
      classification, mask, borrowedBits, ordinal, index,
      divisions: successiveDivisions(index),
      subnetBits: index.toString(2).padStart(borrowedBits, '0'),
      subnet: Subnet.at(classification.network, mask, index),
    };
  }

  #subnettingContext(ipText, maskText) {
    const classification = this.#classifier.classifyForSubnetting(ipText);
    const details = describeMask(classification, SubnetMask.fromString(maskText));
    if (details.borrowedBits === 0) {
      throw new InvalidInputError(`Con /${details.mask.prefix} no hay bits de subred: es la máscara de la clase ${classification.ipClass.letter}.`, 'mask');
    }
    return details;
  }
}

function requireHosts(mask) {
  if (mask.hostBits < 2) throw new InvalidInputError(`/${mask.prefix} no deja hosts utilizables: use como máximo /30.`, 'mask');
  return mask;
}

/** Bits en 1 de una porción con su valor según la posición (de derecha a izquierda, desde 1). */
function positionalValues(bits) {
  const length = bits.length;
  return [...bits].flatMap((bit, i) => (bit === '1' ? [{ position: length - i, value: 2 ** (length - 1 - i) }] : []));
}
