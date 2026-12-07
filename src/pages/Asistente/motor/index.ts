import { responderAyuda } from './ayuda.ts'
import type { ContextoAyuda, RespuestaAyuda } from './ayuda.ts'
import { agregarDescripcion, responder, siguientePregunta } from './conversacion.ts'
import { derivarFuentes } from './diagnostico.ts'
import { interpretar } from './interprete.ts'
import type { Caracterizacion, Deteccion, FuenteCandidata, Pregunta, TipoEntidad } from './tipos.ts'

/**
 * Punto único de acceso al asistente.
 *
 * `MotorAsistente` es el contrato entre la interfaz y la «inteligencia». Hoy lo
 * cumple una implementación local (léxico + reglas). Si el backend publica un
 * servicio de lenguaje, basta con otra implementación de esta interfaz:
 *   - La IA interpreta, pregunta, explica y propone.
 *   - `reglas.ts` valida siempre la clasificación, venga de donde venga.
 *   - `catalogo.ts` y el motor de cálculo son los únicos que tocan datos oficiales.
 */
export interface MotorAsistente {
  interpretar(texto: string, tipo: TipoEntidad): Deteccion[]
  describir(caracterizacion: Caracterizacion, texto: string): Caracterizacion
  siguientePregunta(caracterizacion: Caracterizacion): Pregunta | null
  responder(caracterizacion: Caracterizacion, pregunta: Pregunta, opcionId: string): Caracterizacion
  fuentes(caracterizacion: Caracterizacion): FuenteCandidata[]
  ayuda(pregunta: string, contexto: ContextoAyuda): RespuestaAyuda | null
}

export const motorLocal: MotorAsistente = {
  interpretar,
  describir: (caracterizacion, texto) => agregarDescripcion(caracterizacion, texto),
  siguientePregunta,
  responder: (caracterizacion, pregunta, opcionId) => responder(caracterizacion, pregunta, opcionId),
  fuentes: derivarFuentes,
  ayuda: responderAyuda,
}

export const motorAsistente: MotorAsistente = motorLocal
