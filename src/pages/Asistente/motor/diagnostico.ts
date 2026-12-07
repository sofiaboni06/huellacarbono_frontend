import { FUENTES } from './conocimiento.ts'
import { fuentesImplicadas } from './conversacion.ts'
import { validarClasificacion } from './reglas.ts'
import type { Alcance, Caracterizacion, DefinicionFuente, EstadoFuente, FuenteCandidata } from './tipos.ts'

/**
 * Convierte las respuestas en fuentes candidatas con su alcance.
 * Se calcula siempre desde el estado: si el usuario cambia una respuesta, el
 * diagnóstico se actualiza solo y conserva sus confirmaciones y ediciones.
 */
export function derivarFuentes(c: Caracterizacion): FuenteCandidata[] {
  const implicadas = fuentesImplicadas(c)
  const lista: FuenteCandidata[] = []

  for (const def of FUENTES) {
    const respuesta = c.respuestas[def.id]
    const mencion = c.detectadas.find((item) => item.fuenteId === def.id)
    const implicada = implicadas.get(def.id)
    if (!respuesta && !mencion && !implicada) continue
    if (respuesta?.existe === 'no' && !implicada) continue

    const opcion = respuesta?.control ? def.control.opciones.find((item) => item.id === respuesta.control) : undefined
    if (opcion?.deriva) continue

    const candidata = construir(def, c, { respuesta, mencion, implicada, opcion })
    if (candidata) lista.push(candidata)
  }

  return lista
}

interface Contexto {
  respuesta: Caracterizacion['respuestas'][string] | undefined
  mencion: Caracterizacion['detectadas'][number] | undefined
  implicada: { desde: string; razon: string } | undefined
  opcion: DefinicionFuente['control']['opciones'][number] | undefined
}

function construir(def: DefinicionFuente, c: Caracterizacion, contexto: Contexto): FuenteCandidata | null {
  const { respuesta, mencion, implicada, opcion } = contexto
  const ajuste = c.ajustes[def.id]
  let alcance: Alcance | null = def.alcanceBase
  let estado: EstadoFuente = 'sugerida'
  let origen: FuenteCandidata['origen'] = 'asistente'
  let razon = def.explicacion
  let requiere = true
  const pendientes: string[] = []
  let soloExistencia = false

  if (opcion) {
    const resultado = validarClasificacion(def, opcion)
    alcance = resultado.alcance
    razon = resultado.razones.join(' ')
    origen = 'usuario'
    if (resultado.estado === 'no_aplica') {
      estado = 'descartada'
      origen = 'reglas'
      requiere = false
    } else if (resultado.estado === 'valida') {
      estado = 'confirmada'
      requiere = false
    }
    if (opcion.pendiente) pendientes.push(opcion.pendiente)
  } else if (implicada) {
    origen = 'reglas'
    razon = `Se suma porque «${implicada.desde}» se contabiliza aquí. ${implicada.razon}`
    pendientes.push('Confirmar que esta fuente aplica y a qué equipos corresponde.')
  } else if (respuesta?.control === 'no_se') {
    origen = 'usuario'
    pendientes.push(def.control.pendienteSiNoSabe)
  } else if (respuesta?.existe === 'no_se') {
    origen = 'usuario'
    pendientes.push(`Confirmar si aplica: ${def.pregunta.base}`)
  } else if (respuesta?.existe === 'si') {
    origen = 'usuario'
    pendientes.push('Falta indicar el origen o la propiedad de la fuente para cerrar el alcance.')
  } else {
    soloExistencia = true
    pendientes.push('Confirma que esta fuente existe y quién la controla.')
  }

  const estadoFinal = ajuste?.estado ?? estado
  if (soloExistencia && estadoFinal !== 'sugerida') {
    pendientes.length = 0
    if (estadoFinal === 'confirmada') {
      pendientes.push('Indica quién controla esta fuente para validar su alcance; mientras tanto se muestra el alcance habitual.')
    }
  }
  const descripcionBase = opcion?.etiqueta ?? mencion?.evidencia ?? ''

  return {
    id: def.id,
    nombre: def.nombre,
    icono: def.icono,
    alcance,
    estado: estadoFinal,
    origen,
    evidencia: mencion?.evidencia,
    descripcion: ajuste?.descripcion ?? descripcionBase,
    razon,
    requiereConfirmacion: requiere && estadoFinal !== 'confirmada' && estadoFinal !== 'descartada',
    pendientes,
    datos: def.datos,
    unidades: def.unidades,
    explicacion: def.explicacion,
    ajustada: Boolean(ajuste?.estado || ajuste?.descripcion),
  }
}

export interface ResumenDiagnostico {
  porAlcance: Record<Alcance, number>
  sinAlcance: number
  confirmadas: number
  sugeridas: number
  descartadas: number
  /** Información que el usuario debe reunir antes de registrar. */
  pendientes: { fuenteId: string; fuente: string; texto: string }[]
}

export function resumirDiagnostico(fuentes: FuenteCandidata[]): ResumenDiagnostico {
  const resumen: ResumenDiagnostico = {
    porAlcance: { 1: 0, 2: 0, 3: 0 },
    sinAlcance: 0,
    confirmadas: 0,
    sugeridas: 0,
    descartadas: 0,
    pendientes: [],
  }
  for (const fuente of fuentes) {
    if (fuente.estado === 'descartada') {
      resumen.descartadas += 1
      continue
    }
    if (fuente.estado === 'confirmada') resumen.confirmadas += 1
    else resumen.sugeridas += 1
    if (fuente.alcance) resumen.porAlcance[fuente.alcance] += 1
    else resumen.sinAlcance += 1
    for (const texto of fuente.pendientes) {
      resumen.pendientes.push({ fuenteId: fuente.id, fuente: fuente.nombre, texto })
    }
  }
  return resumen
}
