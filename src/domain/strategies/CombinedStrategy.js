import { SubnettingStrategy } from './SubnettingStrategy.js';
import { bitsForSubnets, bitsForHosts } from '../services/bitCalculator.js';
import { parseCount } from '../validation/parseCount.js';
import { TABLE_MODE } from '../services/AddressTable.js';

/** Sin VLSM, si la red no alcanza se propone una red privada más grande (con sus bits de host). */
const LARGER_PRIVATE_NETWORKS = {
  C: [{ network: '172.16.0.0', hostBits: 16 }, { network: '10.0.0.0', hostBits: 24 }],
  B: [{ network: '10.0.0.0', hostBits: 24 }],
  A: [],
};

/**
 * Requerimiento 10: subredes y hosts a la vez.
 * Es viable solo si s + h ≤ bits de host de la clase; si no, se demuestra por qué y se propone otra red.
 */
export class CombinedStrategy extends SubnettingStrategy {
  calculate(networkText, request) {
    const classification = this.classifier.classifyForSubnetting(networkText);
    const requiredSubnets = parseCount(request.subnets, 'La cantidad de subredes', 1);
    const requiredHosts = parseCount(request.hosts, 'La cantidad de hosts', 1);

    const s = bitsForSubnets(requiredSubnets);
    const h = bitsForHosts(requiredHosts);
    const neededBits = s.bits + h.bits;
    const availableBits = classification.hostBits;
    const base = {
      kind: 'combined', classification, requiredSubnets, requiredHosts,
      subnetBits: s.bits, hostBitsNeeded: h.bits, subnetAttempts: s.attempts, hostAttempts: h.attempts,
      neededBits, availableBits, viable: neededBits <= availableBits,
    };

    if (!base.viable) {
      return { ...base, proof: this.#proof(availableBits, s.bits, h.bits), proposal: this.#proposal(classification, neededBits, request) };
    }
    const plan = this.buildPlan(classification, s.bits, requiredSubnets, TABLE_MODE.ALL);
    return { ...base, ...plan, spareSubnets: plan.subnets - requiredSubnets, spareAddresses: plan.usableHosts - requiredHosts };
  }

  /** Demostración: si se priorizan las subredes faltan hosts, y viceversa. */
  #proof(available, subnetBits, hostBits) {
    return {
      keepingSubnets: { hostBits: available - subnetBits, hosts: 2 ** (available - subnetBits) - 2 },
      keepingHosts: { subnetBits: available - hostBits, subnets: 2 ** (available - hostBits) },
    };
  }

  /** Primera red privada mayor en la que sí caben s + h bits; null si ninguna alcanza. */
  #proposal(classification, neededBits, request) {
    const candidate = LARGER_PRIVATE_NETWORKS[classification.ipClass.letter].find((c) => c.hostBits >= neededBits);
    return candidate ? this.calculate(candidate.network, request) : null;
  }
}
