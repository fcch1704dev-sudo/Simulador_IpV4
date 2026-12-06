import { ConversionService } from './domain/services/ConversionService.js';
import { ClassifierService } from './domain/services/ClassifierService.js';
import { NetworkAnalysisService } from './domain/services/NetworkAnalysisService.js';
import { HostLocatorService } from './domain/services/HostLocatorService.js';
import { SubnettingStrategyFactory } from './domain/strategies/SubnettingStrategyFactory.js';
import { ConversionController } from './controllers/modules/ConversionController.js';
import { ClassController } from './controllers/modules/ClassController.js';
import { MaskController } from './controllers/modules/MaskController.js';
import { SubnettingController } from './controllers/modules/SubnettingController.js';
import { LocatorController } from './controllers/modules/LocatorController.js';

/**
 * Raíz de composición: el único lugar donde se crean los objetos y se conectan
 * (inyección de dependencias). Ninguna clase crea sus propias dependencias.
 * No toca el DOM, por eso las pruebas de Node también la usan.
 */
export function createModules() {
  const classifier = new ClassifierService();
  return [
    new ConversionController(new ConversionService()),
    new ClassController(classifier),
    new MaskController(new NetworkAnalysisService(classifier)),
    new SubnettingController(new SubnettingStrategyFactory(classifier)),
    new LocatorController(new HostLocatorService(classifier)),
  ];
}
