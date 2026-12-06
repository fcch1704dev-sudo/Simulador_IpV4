import { SubnetMask } from '../valueObjects/SubnetMask.js';
import { AddressTable, TABLE_MODE } from '../services/AddressTable.js';
import { describeMask } from '../services/NetworkAnalysisService.js';

/**
 * Patrón Strategy: las tres formas de subnetear (por subredes, por hosts, combinado)
 * comparten esta interfaz. El controlador pide una estrategia y llama a calculate()
 * sin saber cuál es: agregar una cuarta forma no obliga a tocar a las demás (Open/Closed).
 */
export class SubnettingStrategy {
  constructor(classifier) {
    this.classifier = classifier;
  }

  /** @abstract  Cada estrategia concreta implementa su propio cálculo. */
  calculate(_networkText, _request) {
    throw new Error(`${this.constructor.name} debe implementar calculate()`);
  }

  /** Paso común a las tres: con los bits prestados se arma la máscara, sus datos y la tabla. */
  buildPlan(classification, borrowedBits, tableTotal, tableMode = TABLE_MODE.SUMMARY) {
    const mask = SubnetMask.fromPrefix(classification.defaultMask.prefix + borrowedBits);
    return {
      ...describeMask(classification, mask),
      network: classification.network,
      table: new AddressTable(classification.network, mask, tableTotal, tableMode),
    };
  }
}
