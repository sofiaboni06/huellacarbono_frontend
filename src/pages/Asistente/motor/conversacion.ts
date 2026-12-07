import { buscarFuente, fuentesDe, infoEntidad, textoPara } from './conocimiento.ts'
import { fusionarDetecciones, interpretar } from './interprete.ts'
import type {
  Actor,
  AjusteFuente,
  Caracterizacion,
  DefinicionFuente,
  EventoTraza,
  Pregunta,
  TipoEntidad,
} from './tipos.ts'

/**
 * Conversación progresiva y adaptativa.
 *
 * Todo es puro: la siguiente pregunta se calcula a partir del estado
 * (`Caracterizacion`), así se puede volver atrás, corregir una respuesta y
 * retomar la sesión sin guardar una «cola» aparte.
 */

const OPCION_NO_SE = 'no_se'
const OPCION_NO_APLICA = 'no_aplica'

function ahoraIso(ahora: Date): string {
  return ahora.toISOString()
}

function evento(ahora: Date, actor: Actor, accion: string, detalle: string): EventoTraza {
  return { t: ahoraIso(ahora), actor, accion, detalle }
}

function idUnico(ahora: Date): string {
  return `car-${ahora.getTime().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function nuevaCaracterizacion(tipo: TipoEntidad, ahora = new Date()): Caracterizacion {
  return {
    id: idUnico(ahora),
    version: 1,
    tipo,
    descripcion: '',
    detectadas: [],
    respuestas: {},
    pila: [],
    ajustes: {},
    bitacora: [evento(ahora, 'usuario', 'inicio', `Eligió «${infoEntidad(tipo).titulo}».`)],
    paso: 'conversacion',
    organizacionId: '',
    creada: ahoraIso(ahora),
    actualizada: ahoraIso(ahora),
  }
}

/** Fuentes que se implican por una respuesta (p. ej. «planta propia» → combustibles). */
export function fuentesImplicadas(c: Caracterizacion): Map<string, { desde: string; razon: string }> {
  const mapa = new Map<string, { desde: string; razon: string }>()
  for (const [id, respuesta] of Object.entries(c.respuestas)) {
    if (!respuesta.control) continue
    const def = buscarFuente(id)
    const opcion = def?.control.opciones.find((item) => item.id === respuesta.control)
    if (def && opcion?.deriva) mapa.set(opcion.deriva, { desde: def.nombre, razon: opcion.razon })
  }
  return mapa
}

function omitida(def: DefinicionFuente, c: Caracterizacion): boolean {
  return (def.omitirSi ?? []).some((regla) => c.respuestas[regla.fuenteId]?.existe === regla.existe)
}

/** Orden en que se atienden las fuentes: primero lo que el usuario mencionó. */
function ordenDeFuentes(c: Caracterizacion): string[] {
  const aplicables = fuentesDe(c.tipo)
  const idsAplicables = new Set(aplicables.map((item) => item.id))
  const mencionadas = c.detectadas
    .filter((item) => idsAplicables.has(item.fuenteId))
    .sort((a, b) => a.posicion - b.posicion)
    .map((item) => item.fuenteId)
  const prioridad = aplicables
    .filter((item) => c.respuestas[item.id]?.existe === 'no' && item.siNoPregunta)
    .map((item) => item.siNoPregunta as string)
    .filter((id) => idsAplicables.has(id))
  return [...new Set([...mencionadas, ...prioridad, ...aplicables.map((item) => item.id)])]
}

function preguntaControl(def: DefinicionFuente, c: Caracterizacion, mencionada: string | null): Pregunta {
  const opciones = def.control.opciones.map((item) => ({ id: item.id, etiqueta: item.etiqueta, detalle: item.detalle }))
  if (mencionada) {
    opciones.push({ id: OPCION_NO_APLICA, etiqueta: 'En realidad no aplica', detalle: 'Lo descartamos del inventario.' })
  }
  opciones.push({ id: OPCION_NO_SE, etiqueta: 'Todavía no lo sé', detalle: 'Lo dejamos como pendiente por confirmar.' })
  return {
    clave: `${def.id}:control`,
    fuenteId: def.id,
    fase: 'control',
    texto: textoPara(def.control.pregunta, c.tipo),
    porQue: def.control.porQue,
    intro: mencionada ? `Mencionaste «${mencionada}». Eso apunta a ${def.nombre.toLowerCase()}.` : undefined,
    opciones,
  }
}

function preguntaExistencia(def: DefinicionFuente, c: Caracterizacion): Pregunta {
  return {
    clave: `${def.id}:existencia`,
    fuenteId: def.id,
    fase: 'existencia',
    texto: textoPara(def.pregunta, c.tipo),
    porQue: def.porQue,
    opciones: [
      { id: 'si', etiqueta: 'Sí' },
      { id: 'no', etiqueta: 'No' },
      { id: OPCION_NO_SE, etiqueta: 'No lo sé', detalle: 'Lo dejamos como pendiente por confirmar.' },
    ],
  }
}

/** Siguiente pregunta según lo que ya se sabe; `null` si no queda ninguna. */
export function siguientePregunta(c: Caracterizacion): Pregunta | null {
  const implicadas = fuentesImplicadas(c)
  for (const id of ordenDeFuentes(c)) {
    const def = buscarFuente(id)
    if (!def || implicadas.has(id) || omitida(def, c)) continue
    const respuesta = c.respuestas[id]
    if (respuesta?.existe === 'no' || respuesta?.existe === OPCION_NO_SE || respuesta?.control) continue
    const mencion = c.detectadas.find((item) => item.fuenteId === id)
    if (!respuesta?.existe) {
      return mencion ? preguntaControl(def, c, mencion.evidencia) : preguntaExistencia(def, c)
    }
    return preguntaControl(def, c, null)
  }
  return null
}

/** Cuántas fuentes se han atendido y cuántas se atenderán en total. */
export function progreso(c: Caracterizacion): { atendidas: number; total: number } {
  const implicadas = fuentesImplicadas(c)
  const ids = ordenDeFuentes(c).filter((id) => {
    const def = buscarFuente(id)
    return def && !implicadas.has(id) && !omitida(def, c)
  })
  const atendidas = ids.filter((id) => {
    const respuesta = c.respuestas[id]
    return respuesta?.existe === 'no' || respuesta?.existe === OPCION_NO_SE || Boolean(respuesta?.control)
  }).length
  return { atendidas, total: ids.length }
}

export function responder(c: Caracterizacion, pregunta: Pregunta, opcionId: string, ahora = new Date()): Caracterizacion {
  const def = buscarFuente(pregunta.fuenteId)
  if (!def) return c
  const etiqueta = pregunta.opciones.find((item) => item.id === opcionId)?.etiqueta ?? opcionId
  const bitacora = [...c.bitacora, evento(ahora, 'usuario', 'respuesta', `${pregunta.texto} → ${etiqueta}`)]
  const anterior = c.respuestas[def.id] ?? {}
  let siguiente = anterior

  if (pregunta.fase === 'existencia') {
    siguiente = { ...anterior, existe: opcionId as 'si' | 'no' | 'no_se' }
    if (opcionId === 'no' && def.siNoPregunta) {
      const destino = buscarFuente(def.siNoPregunta)
      if (destino) {
        bitacora.push(
          evento(ahora, 'reglas', 'adaptacion', `Como no hay «${def.nombre}», se pregunta enseguida por «${destino.nombre}».`),
        )
      }
    }
  } else if (opcionId === OPCION_NO_APLICA) {
    siguiente = { existe: 'no' }
  } else {
    siguiente = { existe: 'si', control: opcionId }
    const opcion = def.control.opciones.find((item) => item.id === opcionId)
    if (opcion?.deriva) {
      const destino = buscarFuente(opcion.deriva)
      if (destino) {
        bitacora.push(
          evento(ahora, 'reglas', 'derivacion', `«${def.nombre}» se contabiliza en «${destino.nombre}»: ${opcion.razon}`),
        )
      }
    }
  }

  return {
    ...c,
    respuestas: { ...c.respuestas, [def.id]: siguiente },
    pila: [...c.pila.filter((id) => id !== def.id), def.id],
    bitacora,
    actualizada: ahoraIso(ahora),
  }
}

/** Borra la respuesta de una fuente para volver a preguntarla. */
export function reabrir(c: Caracterizacion, fuenteId: string, ahora = new Date()): Caracterizacion {
  if (!c.respuestas[fuenteId]) return c
  const { [fuenteId]: _quitada, ...resto } = c.respuestas
  void _quitada
  const nombre = buscarFuente(fuenteId)?.nombre ?? fuenteId
  return {
    ...c,
    respuestas: resto,
    pila: c.pila.filter((id) => id !== fuenteId),
    bitacora: [...c.bitacora, evento(ahora, 'usuario', 'modificacion', `Volvió a responder sobre «${nombre}».`)],
    actualizada: ahoraIso(ahora),
  }
}

export function deshacerUltima(c: Caracterizacion, ahora = new Date()): Caracterizacion {
  const ultima = c.pila[c.pila.length - 1]
  return ultima ? reabrir(c, ultima, ahora) : c
}

/** Interpreta una descripción libre y suma las fuentes que reconoce. */
export function agregarDescripcion(c: Caracterizacion, texto: string, ahora = new Date()): Caracterizacion {
  const limpio = texto.trim()
  if (!limpio) return c
  const desplazamiento = c.descripcion ? c.descripcion.length + 1 : 0
  const nuevas = interpretar(limpio, c.tipo)
  const detectadas = fusionarDetecciones(c.detectadas, nuevas, desplazamiento)
  const reconocidas = nuevas
    .map((item) => buscarFuente(item.fuenteId)?.nombre)
    .filter((nombre): nombre is string => Boolean(nombre))
  const bitacora = [
    ...c.bitacora,
    evento(ahora, 'usuario', 'descripcion', limpio),
    evento(
      ahora,
      'asistente',
      'interpretacion',
      reconocidas.length
        ? `Identificó posibles fuentes: ${reconocidas.join(', ')}.`
        : 'No reconoció fuentes en el texto; se preguntará con opciones guiadas.',
    ),
  ]
  return {
    ...c,
    descripcion: c.descripcion ? `${c.descripcion} ${limpio}` : limpio,
    detectadas,
    bitacora,
    actualizada: ahoraIso(ahora),
  }
}

export function ajustarFuente(
  c: Caracterizacion,
  fuenteId: string,
  cambio: AjusteFuente,
  detalle: string,
  ahora = new Date(),
): Caracterizacion {
  return {
    ...c,
    ajustes: { ...c.ajustes, [fuenteId]: { ...c.ajustes[fuenteId], ...cambio } },
    bitacora: [...c.bitacora, evento(ahora, 'usuario', 'ajuste', detalle)],
    actualizada: ahoraIso(ahora),
  }
}

export function registrarEvento(
  c: Caracterizacion,
  actor: Actor,
  accion: string,
  detalle: string,
  ahora = new Date(),
): Caracterizacion {
  return {
    ...c,
    bitacora: [...c.bitacora, evento(ahora, actor, accion, detalle)],
    actualizada: ahoraIso(ahora),
  }
}
