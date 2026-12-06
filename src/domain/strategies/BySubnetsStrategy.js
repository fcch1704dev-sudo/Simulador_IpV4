import { SubnettingStrategy } from './SubnettingStrategy.js';
import { bitsForSubnets } from '../services/bitCalculator.js';
import { parseCount } from '../validation/parseCount.js';

const MIN_HOST_BITS = 2;

/** Requerimiento 8: subnetting a partir de la cantidad de subredes. */
export class BySubnetsStrategy extends SubnettingStrategy {
  calculate(networkText, { subnets }) {
    const classification = this.classifier.classifyForSubnetting(networkText);
    const availableBits = classification.hostBits - MIN_HOST_BITS;
    const required = parseCount(subnets, 'La cantidad de subredes', 1, 2 ** availableBits);

    const { bits, attempts } = bitsForSubnets(required);
    const plan = this.buildPlan(classification, bits, 2 ** bits);
    return { kind: 'subnets', required, attempts, spareSubnets: plan.subnets - required, ...plan };
  }
}
