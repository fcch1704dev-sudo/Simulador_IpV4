/** Forma del estado de la pantalla, en un solo lugar. */

/** Cada módulo y opción guarda sus propios valores: al volver a un módulo se recupera lo escrito. */
export const stateKey = (moduleId, option) => `${moduleId}:${option ?? ''}`;

export function initialState() {
  return {
    moduleId: null,
    option: null,
    options: {},          // opción elegida por módulo (p. ej. subnetting → "hosts")
    values: {},           // valores del formulario por stateKey
    exampleIndex: {},     // qué ejemplo del banco se cargó por stateKey
    exampleLabels: {},
    formVersion: 0,       // sube cuando hay que reescribir los campos
    lesson: null,         // la lección calculada (pasos + resultados)
    step: 0,
    error: null,
    practice: false,
    solved: new Set(),    // pasos respondidos en modo práctica
    quizFeedback: null,
    theme: 'light',
    tableAll: false,
    tableLimit: 256,
  };
}
