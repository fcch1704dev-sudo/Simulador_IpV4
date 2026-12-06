SIMULADOR DE DIRECCIONAMIENTO IPv4 Y SUBNETTING FLSM
Comunicación de Datos I · UPLA · 2026-II
Autor: @ChavezFabrizio  (código: __________)
Desarrollo asistido por IA (Claude), declarado en el Registro de Prompts.

------------------------------------------------------------------
1. CÓMO ABRIRLO
------------------------------------------------------------------
Doble clic en  index.html.  No necesita instalar nada ni servidor.
Funciona en Chrome, Edge y Firefox actuales.
Funciona sin internet: la fuente IBM Plex Mono va incluida (licencia OFL,
src/styles/fonts/OFL.txt).
Versión web: https://simulador-ipv4.fcch1704dev.workers.dev/

------------------------------------------------------------------
2. QUÉ HACE  (5 módulos · 24 requerimientos)
------------------------------------------------------------------
 1. Conversión ........ decimal ↔ binario (req. 1–2)
 2. Clases ............ clase, tipo de IP, máscara y red por defecto (req. 3–5)
 3. Máscara y red ..... máscara modificada, bits R/S/H, salto, red, broadcast,
                        rango y hosts (req. 6, 7, 11–17)
 4. Subnetting ........ por subredes, por hosts y combinado, con demostración
                        y propuesta si no es viable; tabla de direcciones
                        (req. 8–10, 22)
 5. Localizar ......... número de host, IP de un host, subred de un host y
                        red/broadcast de la subred N (req. 18–21)
 Validación de entradas inválidas y requerimientos inviables (req. 23) y
 representación visual: tablero de 32 bits con colores R/S/H, procedimiento
 paso a paso y tablas (req. 24).

 Extras: modo claro/oscuro, botón "Cargar ejemplo del banco", copiar
 resultados, navegación con flechas ← →, y Modo práctica (PLUS).

------------------------------------------------------------------
3. ARQUITECTURA  (MVC + Clean Architecture)
------------------------------------------------------------------
 src/domain/          MODELO: reglas de IPv4. No conoce la pantalla.
   valueObjects/      IPv4Address, SubnetMask (inmutables, validan al crearse)
   entities/          Subnet
   services/          Conversion, Classifier, NetworkAnalysis, HostLocator,
                      AddressTable, bitCalculator
   strategies/        Patrón Strategy + Factory del subnetting
 src/controllers/     CONTROLADORES: AppController y un controlador por módulo
                      que traduce el resultado del dominio a pasos
 src/views/           VISTAS: dibujan el estado (barra lateral, formulario,
                      paso actual, riel de resultados)
 src/app/             Store (patrón Observer) y forma del estado
 src/infrastructure/  localStorage y portapapeles
 src/compositionRoot.js  Inyección de dependencias (se arma todo aquí)

 Patrones: Value Object, Strategy, Factory, Observer, Inyección de dependencias.

------------------------------------------------------------------
4. PARA DESARROLLADORES  (requiere Node.js 18+)
------------------------------------------------------------------
 npm test            33 pruebas: los 100 ejercicios del banco, los 4 ejemplos
                     del documento, casos inválidos y las lecciones
 npm run test:legacy motor de la Fase 1 (119/119), conservado como referencia
 npm run build       regenera index.html a partir de src/ (un solo archivo)
                     y dist/index.html, la carpeta que se publica en la web
 dev.html            versión con módulos ES (abrir con un servidor local)

 docs/               bitácora de decisiones y prototipos de diseño
 legacy/             primer motor de cálculo (Fase 1)
 tests/              pruebas automáticas y casos del banco
