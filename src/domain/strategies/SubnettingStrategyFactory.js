import { BySubnetsStrategy } from './BySubnetsStrategy.js';
import { ByHostsStrategy } from './ByHostsStrategy.js';
import { CombinedStrategy } from './CombinedStrategy.js';

/** Registro de estrategias: una cuarta forma de subnetear se agrega con una línea. */
const STRATEGIES = {
  subnets: BySubnetsStrategy,
  hosts: ByHostsStrategy,
  combined: CombinedStrategy,
};

/** Patrón Factory: el controlador pide "subnets", "hosts" o "combined" y recibe la estrategia lista. */
export class SubnettingStrategyFactory {
  #classifier;

  constructor(classifier) {
    this.#classifier = classifier;
  }

  create(kind) {
    const Strategy = STRATEGIES[kind];
    if (!Strategy) throw new Error(`Tipo de subnetting desconocido: "${kind}"`);
    return new Strategy(this.#classifier);
  }

  static get kinds() {
    return Object.keys(STRATEGIES);
  }
}
