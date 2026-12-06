# Simulador de direccionamiento IPv4 y subnetting FLSM

Comunicación de Datos I · UPLA · 2026-II · **@ChavezFabrizio**

Aplicación web que resuelve y **enseña paso a paso** el direccionamiento IPv4 y el subnetting FLSM: tablero de 32 bits con colores R/S/H, el porqué de cada dato, resumen final y modo práctica.

## Uso
- **Versión web:** https://simulador-ipv4.fcch1704dev.workers.dev/
- **Sin instalar:** doble clic en `index.html` (funciona sin internet).

## Módulos (24 requerimientos)
| Módulo | Requerimientos |
|---|---|
| 1. Conversión decimal ↔ binario | 1–2 |
| 2. Clases y tipo de IP | 3–5 |
| 3. Máscara, red, broadcast, rango y hosts | 6, 7, 11–17 |
| 4. Subnetting por subredes, por hosts y combinado + tabla | 8–10, 22 |
| 5. Localizar host / subred | 18–21 |
| Validación y representación visual | 23, 24 |

## Arquitectura
MVC + Clean Architecture: `src/domain` (modelo), `src/controllers`, `src/views`, `src/app` (Store/Observer), `src/infrastructure`.
Patrones: Value Object, Strategy, Factory, Observer, inyección de dependencias.

## Desarrollo (Node.js 18+)
```bash
npm test             # 33 pruebas: 100 ejercicios del banco, 4 ejemplos del documento, casos inválidos
npm run test:legacy  # motor de la Fase 1 (119/119)
npm run build        # genera index.html y dist/index.html (carpeta que publica Cloudflare)
```

Desarrollo asistido por IA (Claude), declarado en el Registro de Prompts y en `docs/bitacora_decisiones.md`.
Fuente IBM Plex Mono bajo licencia SIL OFL 1.1 (`src/styles/fonts/OFL.txt`).
