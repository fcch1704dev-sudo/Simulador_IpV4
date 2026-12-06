import { IPv4Address } from '../valueObjects/IPv4Address.js';
import { SubnetMask } from '../valueObjects/SubnetMask.js';
import { InvalidInputError } from '../errors/InvalidInputError.js';
import { Subnet } from '../entities/Subnet.js';

const MAX_SUBNETTING_PREFIX = 30;   // /31 y /32 no dejan hosts utilizables

/**
 * Requerimientos 6, 7 y 11–17: máscara modificada, bits R/S/H, salto,
 * y red / broadcast / rango de una IP.
 * El clasificador se recibe por constructor (inyección de dependencias).
 */
export class NetworkAnalysisService {
  #classifier;

  constructor(classifier) {
    this.#classifier = classifier;
  }

  /** Lo que depende solo de la clase y del prefijo nuevo (req. 6, 7, 11–13). */
  maskDetails(ipText, maskText) {
    const classification = this.#classifier.classifyForSubnetting(ipText);
    const mask = SubnetMask.fromString(maskText);
    return describeMask(classification, mask);
  }

  /** Red, broadcast, primera y última de la IP dada (req. 14–17). */
  analyze(ipText, maskText) {
    const details = this.maskDetails(ipText, maskText);
    const address = IPv4Address.fromString(ipText);
    const { mask, classification } = details;

    const network = address.and(mask);
    const index = (network.toInteger() - classification.network.toInteger()) / mask.blockSize;
    const subnet = new Subnet({ index, network, mask });

    return {
      ...details,
      address,
      subnet,
      wildcard: mask.wildcard(),
      hostNumber: address.toInteger() - network.toInteger(),   // posición del host dentro de su subred
      isNetworkAddress: address.equals(network),
      isBroadcastAddress: address.equals(subnet.broadcast),
    };
  }
}

/** Compartido con las estrategias de subnetting: un solo lugar calcula los datos de una máscara. */
export function describeMask(classification, mask) {
  const classPrefix = classification.defaultMask.prefix;
  if (mask.prefix < classPrefix) {
    throw new InvalidInputError(
      `/${mask.prefix} es menor que la máscara de la clase ${classification.ipClass.letter} (/${classPrefix}): eso sería superneteo, no subnetting.`, 'mask');
  }
  if (mask.prefix > MAX_SUBNETTING_PREFIX) {
    throw new InvalidInputError(`/${mask.prefix} no deja hosts utilizables: use como máximo /${MAX_SUBNETTING_PREFIX}.`, 'mask');
  }
  const borrowedBits = mask.prefix - classPrefix;
  return {
    classification,
    mask,
    networkBits: classPrefix,
    borrowedBits,
    hostBits: mask.hostBits,
    subnets: 2 ** borrowedBits,
    addressesPerSubnet: mask.blockSize,
    usableHosts: mask.blockSize - 2,
    jump: mask.jump(),
    distribution: Array.from({ length: 32 }, (_, i) => (i < classPrefix ? 'R' : i < mask.prefix ? 'S' : 'H')),
  };
}
