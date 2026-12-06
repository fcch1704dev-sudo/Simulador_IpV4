/**
 * Error de dato ingresado por el usuario (no un fallo del programa).
 * La vista lo distingue de otros errores para mostrar el mensaje junto al campo.
 */
export class InvalidInputError extends Error {
  constructor(message, field = null) {
    super(message);
    this.name = 'InvalidInputError';
    this.field = field;
  }
}
