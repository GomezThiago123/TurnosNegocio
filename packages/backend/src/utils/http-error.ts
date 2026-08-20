/**
 * Error "de negocio" con un status HTTP asociado. Los controllers hacen
 * `throw new HttpError(404, 'Servicio no encontrado')` y el middleware
 * `errorHandler` se encarga de convertirlo en la respuesta JSON adecuada.
 *
 * `motivo` es un código corto opcional (ej. "SUPERPUESTO_CON_OTRO_TURNO") que
 * el frontend puede usar para mostrar un mensaje específico sin tener que
 * parsear el texto libre de `message`.
 */
export class HttpError extends Error {
  status: number;
  motivo?: string;

  constructor(status: number, message: string, motivo?: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.motivo = motivo;
  }
}
