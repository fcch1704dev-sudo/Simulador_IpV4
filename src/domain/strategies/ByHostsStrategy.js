import { SubnettingStrategy } from './SubnettingStrategy.js';
import { bitsForHosts } from '../services/bitCalculator.js';
import { parseCount, formatCount } from '../validation/parseCount.js';
import { InvalidInputError } from '../errors/InvalidInputError.js';

/** Requerimiento 9: subnetting a partir de los hosts que necesita cada subred. */
export class ByHostsStrategy extends SubnettingStrategy {
  calculate(networkText, { hosts }) {
    const classification = this.classifier.classifyForSubnetting(networkText);
    const maxHosts = 2 ** (classification.hostBits - 1) - 2;   // debe quedar al menos 1 bit de subred
    const required = parseCount(hosts, 'La cantidad de hosts', 1, maxHosts);

    const { bits, attempts } = bitsForHosts(required);
    const borrowedBits = classification.hostBits - bits;
    if (borrowedBits < 1) {
      throw new InvalidInputError(`${formatCount(required)} hosts necesitan ${bits} bits: no queda ningún bit para subredes.`, 'count');
    }
    const plan = this.buildPlan(classification, borrowedBits, 2 ** borrowedBits);
    return { kind: 'hosts', required, attempts, spareAddresses: plan.usableHosts - required, ...plan };
  }
}
