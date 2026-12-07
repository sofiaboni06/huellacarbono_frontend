import test from 'node:test'
import assert from 'node:assert/strict'
import { agregarDescripcion, deshacerUltima, nuevaCaracterizacion, progreso, reabrir, responder, siguientePregunta } from '../src/pages/Asistente/motor/conversacion.ts'
import { derivarFuentes, resumirDiagnostico } from '../src/pages/Asistente/motor/diagnostico.ts'
import { interpretar, usarLexico } from '../src/pages/Asistente/motor/interprete.ts'
import { terminosValidos } from '../src/pages/Asistente/motor/lexico.ts'
import { responderAyuda } from '../src/pages/Asistente/motor/ayuda.ts'
import { validarClasificacion } from '../src/pages/Asistente/motor/reglas.ts'
import { buscarFuente } from '../src/pages/Asistente/motor/conocimiento.ts'
import { mapearACatalogo } from '../src/pages/Asistente/motor/catalogo.ts'
import type { Caracterizacion, Pregunta } from '../src/pages/Asistente/motor/tipos.ts'

const MUEBLES =
  'Tenemos una empresa dedicada a fabricar muebles. Utilizamos maquinaria eléctrica, vehículos para transportar productos y madera como materia prima.'

function responderOpcion(c: Caracterizacion, opcion: string): Caracterizacion {
  const pregunta = siguientePregunta(c) as Pregunta
  assert.ok(pregunta, 'debía haber una pregunta')
  return responder(c, pregunta, opcion)
}

test('interpreta la descripción de una fábrica de muebles', () => {
  const ids = interpretar(MUEBLES, 'empresa').map((item) => item.fuenteId)
  assert.deepEqual(new Set(ids), new Set(['electricidad', 'vehiculos', 'compras']))
})

test('«maquinaria eléctrica» no se confunde con combustibles y «vehículos» no pide transporte contratado', () => {
  const ids = interpretar(MUEBLES, 'empresa').map((item) => item.fuenteId)
  assert.ok(!ids.includes('combustion_fija'))
  assert.ok(!ids.includes('transporte_contratado'))
})

test('maquinaria sola es ambigua: se sugiere con confianza media', () => {
  const [deteccion] = interpretar('Usamos maquinaria pesada en la planta', 'empresa')
  assert.equal(deteccion.fuenteId, 'combustion_fija')
  assert.equal(deteccion.confianza, 'media')
})

test('respeta las negaciones', () => {
  const ids = interpretar('No tenemos vehículos, pero sí consumimos electricidad', 'empresa').map((item) => item.fuenteId)
  assert.ok(!ids.includes('vehiculos'))
  assert.ok(ids.includes('electricidad'))
})

test('no reconoce una fuente que no aplica al tipo de entidad', () => {
  const ids = interpretar('Hicimos un evento con catering y asistentes', 'empresa').map((item) => item.fuenteId)
  assert.ok(!ids.includes('asistentes'))
  assert.ok(!ids.includes('alimentacion'))
})

test('«moto» no se activa con «motor»', () => {
  assert.deepEqual(interpretar('El motor y el motivo del cambio', 'empresa').map((item) => item.fuenteId), [])
})

test('la conversación empieza por lo que la persona mencionó y pregunta el control', () => {
  let c = nuevaCaracterizacion('empresa')
  c = agregarDescripcion(c, MUEBLES)
  const primera = siguientePregunta(c) as Pregunta
  assert.equal(primera.fase, 'control')
  assert.ok(primera.intro?.includes('Mencionaste'))
  assert.ok(['electricidad', 'vehiculos', 'compras'].includes(primera.fuenteId))
})

test('sin descripción pregunta por existencia, una a la vez', () => {
  const c = nuevaCaracterizacion('empresa')
  const primera = siguientePregunta(c) as Pregunta
  assert.equal(primera.fase, 'existencia')
  assert.equal(primera.fuenteId, 'electricidad')
  assert.equal(primera.opciones.length, 3)
})

test('las preguntas se adaptan al tipo de entidad', () => {
  const hogar = siguientePregunta(nuevaCaracterizacion('hogar')) as Pregunta
  assert.ok(hogar.texto.includes('hogar'))
  const evento = nuevaCaracterizacion('proyecto')
  assert.ok(buscarFuente('asistentes')?.aplicaA.includes(evento.tipo))
  assert.ok(!buscarFuente('asistentes')?.aplicaA.includes('hogar'))
})

test('sin vehículos propios se pregunta enseguida por transporte contratado', () => {
  let c = nuevaCaracterizacion('empresa')
  c = responderOpcion(c, 'si') // electricidad existe
  c = responderOpcion(c, 'red')
  const vehiculos = siguientePregunta(c) as Pregunta
  assert.equal(vehiculos.fuenteId, 'vehiculos')
  c = responder(c, vehiculos, 'no')
  assert.equal((siguientePregunta(c) as Pregunta).fuenteId, 'transporte_contratado')
})

test('vehículos contratados se derivan a transporte contratado (Alcance 3)', () => {
  let c = nuevaCaracterizacion('empresa')
  c = agregarDescripcion(c, 'Usamos camiones para repartir')
  const control = siguientePregunta(c) as Pregunta
  assert.equal(control.fuenteId, 'vehiculos')
  c = responder(c, control, 'contratados')
  const fuentes = derivarFuentes(c)
  assert.ok(!fuentes.some((item) => item.id === 'vehiculos'))
  const transporte = fuentes.find((item) => item.id === 'transporte_contratado')
  assert.equal(transporte?.alcance, 3)
  assert.equal(transporte?.origen, 'reglas')
  assert.equal(transporte?.estado, 'sugerida')
  assert.ok(c.bitacora.some((item) => item.actor === 'reglas' && item.accion === 'derivacion'))
})

test('electricidad de planta propia se contabiliza como combustible (Alcance 1)', () => {
  let c = nuevaCaracterizacion('empresa')
  c = responderOpcion(c, 'si')
  c = responderOpcion(c, 'planta')
  const fuentes = derivarFuentes(c)
  assert.ok(!fuentes.some((item) => item.id === 'electricidad'))
  assert.equal(fuentes.find((item) => item.id === 'combustion_fija')?.alcance, 1)
})

test('la electricidad solar propia no genera una fuente activa', () => {
  let c = nuevaCaracterizacion('empresa')
  c = responderOpcion(c, 'si')
  c = responderOpcion(c, 'solar')
  const fuente = derivarFuentes(c).find((item) => item.id === 'electricidad')
  assert.equal(fuente?.estado, 'descartada')
  assert.equal(fuente?.alcance, null)
})

test('electricidad de red queda confirmada en Alcance 2 con su razón', () => {
  let c = nuevaCaracterizacion('empresa')
  c = responderOpcion(c, 'si')
  c = responderOpcion(c, 'red')
  const fuente = derivarFuentes(c).find((item) => item.id === 'electricidad')
  assert.equal(fuente?.alcance, 2)
  assert.equal(fuente?.estado, 'confirmada')
  assert.equal(fuente?.origen, 'usuario')
  assert.ok(fuente?.razon.includes('Alcance 2'))
})

test('«no lo sé» deja la fuente sugerida, por confirmar y con información pendiente', () => {
  let c = nuevaCaracterizacion('empresa')
  c = responderOpcion(c, 'si')
  c = responderOpcion(c, 'no_se')
  const fuente = derivarFuentes(c).find((item) => item.id === 'electricidad')
  assert.equal(fuente?.estado, 'sugerida')
  assert.equal(fuente?.requiereConfirmacion, true)
  assert.ok((fuente?.pendientes.length ?? 0) > 0)
})

test('vehículos arrendados requieren confirmar el control operativo', () => {
  let c = nuevaCaracterizacion('empresa')
  c = agregarDescripcion(c, 'Tenemos camiones arrendados')
  c = responderOpcion(c, 'arrendados')
  const fuente = derivarFuentes(c).find((item) => item.id === 'vehiculos')
  assert.equal(fuente?.alcance, 1)
  assert.equal(fuente?.estado, 'sugerida')
  assert.equal(fuente?.requiereConfirmacion, true)
})

test('los ajustes del usuario sobreviven a recalcular el diagnóstico', () => {
  let c = nuevaCaracterizacion('empresa')
  c = responderOpcion(c, 'si')
  c = responderOpcion(c, 'no_se')
  c = { ...c, ajustes: { electricidad: { estado: 'confirmada', descripcion: 'Dos contadores' } } }
  const fuente = derivarFuentes(c).find((item) => item.id === 'electricidad')
  assert.equal(fuente?.estado, 'confirmada')
  assert.equal(fuente?.descripcion, 'Dos contadores')
  assert.equal(fuente?.ajustada, true)
  assert.equal(fuente?.requiereConfirmacion, false)
})

test('se puede volver atrás y cambiar una respuesta', () => {
  let c = nuevaCaracterizacion('empresa')
  c = responderOpcion(c, 'si')
  c = responderOpcion(c, 'red')
  const antes = progreso(c).atendidas
  c = deshacerUltima(c)
  assert.equal(progreso(c).atendidas, antes - 1)
  assert.equal((siguientePregunta(c) as Pregunta).fuenteId, 'electricidad')
  c = reabrir(c, 'electricidad')
  assert.equal(c.respuestas.electricidad, undefined)
})

test('una conversación completa termina y registra la traza de decisiones', () => {
  let c = nuevaCaracterizacion('hogar')
  let giros = 0
  for (let pregunta = siguientePregunta(c); pregunta && giros < 40; pregunta = siguientePregunta(c)) {
    c = responder(c, pregunta, pregunta.fase === 'existencia' ? 'si' : pregunta.opciones[0].id)
    giros += 1
  }
  assert.equal(siguientePregunta(c), null)
  assert.ok(giros > 0 && giros < 20)
  assert.ok(c.bitacora.filter((item) => item.actor === 'usuario' && item.accion === 'respuesta').length >= giros)
  const resumen = resumirDiagnostico(derivarFuentes(c))
  assert.ok(resumen.confirmadas + resumen.sugeridas > 0)
})

test('el motor de reglas no admite Alcance 2 fuera de la energía comprada', () => {
  const vehiculos = buscarFuente('vehiculos')!
  const resultado = validarClasificacion(vehiculos, {
    id: 'x',
    etiqueta: 'x',
    alcance: 2,
    razon: 'forzada',
  })
  assert.equal(resultado.estado, 'requiere_confirmacion')
  assert.ok(resultado.razones.some((texto) => texto.includes('solo aplica a energía comprada')))
})

test('ninguna opción de control de la base de conocimiento rompe las reglas', () => {
  for (const id of ['electricidad', 'vehiculos', 'combustion_fija', 'refrigerantes', 'calor_vapor', 'residuos', 'compras']) {
    const def = buscarFuente(id)!
    for (const opcion of def.control.opciones) {
      const resultado = validarClasificacion(def, opcion)
      if (opcion.alcance !== null && !opcion.requiereConfirmacion) {
        assert.equal(resultado.estado, 'valida', `${id}/${opcion.id}`)
      }
    }
  }
})

test('ayuda: responde conceptos y contextualiza con la fuente', () => {
  const respuesta = responderAyuda('¿Qué es el alcance 1?', { tipo: 'hogar' })
  assert.equal(respuesta?.id, 'alcance1')
  assert.ok(respuesta?.ejemplo?.includes('estufa'))
  const unidad = responderAyuda('¿Qué unidad debo utilizar?', { tipo: 'empresa', fuenteId: 'electricidad' })
  assert.ok(unidad?.ejemplo?.includes('kWh'))
  assert.equal(responderAyuda('¿Para qué sirve el factor de emisión?', { tipo: 'empresa' })?.id, 'para-factor')
  assert.equal(responderAyuda('¿Qué es un factor de emisión?', { tipo: 'empresa' })?.id, 'factor')
  assert.equal(responderAyuda('¿Qué diferencia hay entre actividad y fuente de emisión?', { tipo: 'empresa' })?.id, 'actividad-fuente')
})

test('ayuda: no inventa respuestas fuera del glosario', () => {
  assert.equal(responderAyuda('¿Cuál es el mejor restaurante de la ciudad?', { tipo: 'empresa' }), null)
})

test('cruce con el catálogo: solo usa lo que existe y avisa si el alcance difiere', () => {
  let c = nuevaCaracterizacion('empresa')
  c = responderOpcion(c, 'si')
  c = responderOpcion(c, 'red')
  const fuentes = derivarFuentes(c)
  const opciones = {
    actividades: [],
    fuentes: [
      { id: '10', codigo: 'B1-01', nombre: 'Electricidad S/N', requisitos: null, seleccionCombustible: null, camposParametros: [] },
    ],
    alcances: [
      { id: '1', nombre: 'Alcance 1', detalle: 'ALC1' },
      { id: '2', nombre: 'Alcance 2', detalle: 'ALC2' },
    ],
    unidades: [],
    actividadesEmision: [{ id: '5', codigo: 'B1', nombre: 'Electricidad', alcanceId: '2', alcanceCodigo: 'ALC2' }],
    subcategorias: [],
    vinculos: [{ actividadEmisionId: '5', fuenteEmisionId: '10', subcategoriaEmisionId: '' }],
  }
  const [coincidencia] = mapearACatalogo(fuentes, opciones)
  assert.equal(coincidencia.estado, 'lista')
  assert.equal(coincidencia.actividades[0].codigo, 'B1')
  assert.equal(coincidencia.fuentes[0].codigo, 'B1-01')

  const distinto = mapearACatalogo(fuentes, { ...opciones, actividadesEmision: [{ ...opciones.actividadesEmision[0], alcanceCodigo: 'ALC1' }] })
  assert.equal(distinto[0].estado, 'revisar_alcance')

  const vacio = mapearACatalogo(fuentes, { ...opciones, actividadesEmision: [], fuentes: [], vinculos: [] })
  assert.equal(vacio[0].estado, 'sin_coincidencia')
})

function fuentesDetectadas(texto: string, tipo: Parameters<typeof interpretar>[1]): Set<string> {
  return new Set(interpretar(texto, tipo).map((item) => item.fuenteId))
}

test('vocabulario: electrodomésticos del hogar apuntan a electricidad, aun escritos de forma coloquial', () => {
  assert.ok(fuentesDetectadas('Tengo una tele y una nevera', 'hogar').has('electricidad'))
  assert.ok(fuentesDetectadas('Vemos televisión todos los días', 'hogar').has('electricidad'))
  assert.ok(fuentesDetectadas('un TV, lavadora y microondas', 'hogar').has('electricidad'))
})

test('vocabulario: la nevera de una casa no se sugiere como fuente de refrigerantes', () => {
  assert.ok(!fuentesDetectadas('Tengo una nevera y un televisor', 'hogar').has('refrigerantes'))
  assert.ok(fuentesDetectadas('Tenemos cuartos fríos y neveras industriales', 'empresa').has('refrigerantes'))
})

test('vocabulario: se compara por palabra completa, no por prefijo', () => {
  const colegio = fuentesDetectadas('Queremos medir la huella de carbono de un lote de 300 metros cuadrados con cargadores', 'organizacion')
  assert.ok(!colegio.has('combustion_fija'), 'carbono no es carbón')
  assert.ok(!colegio.has('desplazamiento'), 'metros no es metro')
})

test('vocabulario: cubre el trabajo de una empresa, un colegio y un evento', () => {
  const taller = fuentesDetectadas('Usamos pipetas de gas, un montacargas y enviamos con una transportadora', 'empresa')
  assert.ok(taller.has('combustion_fija') && taller.has('vehiculos') && taller.has('transporte_contratado'))

  const colegio = fuentesDetectadas('Colegio con buses escolares, 800 estudiantes, salas de cómputo y un laboratorio', 'organizacion')
  assert.ok(colegio.has('vehiculos') && colegio.has('desplazamiento') && colegio.has('electricidad'))

  const congreso = fuentesDetectadas('Congreso de 400 asistentes con catering, hotel y tarima con luces y sonido', 'proyecto')
  assert.ok(congreso.has('asistentes') && congreso.has('alimentacion') && congreso.has('alojamiento') && congreso.has('electricidad'))
})

test('vocabulario: respeta la negación también con términos del CSV', () => {
  assert.ok(!fuentesDetectadas('No tenemos aire acondicionado ni nevera industrial', 'empresa').has('refrigerantes'))
})

test('vocabulario: no sugiere fuentes que no aplican al tipo de entidad', () => {
  assert.ok(!fuentesDetectadas('Hacemos cemento y acero', 'hogar').has('procesos'))
})

test('vocabulario ampliado: reconoce palabras coloquiales de la casa, la industria y los viajes', () => {
  const casa = fuentesDetectadas('En la casa hay un secador de pelo, una arrocera, cocinamos con gas y llevamos a los ninos al colegio', 'hogar')
  assert.ok(casa.has('electricidad') && casa.has('combustion_fija'))

  const industria = fuentesDetectadas('Tenemos una inyectora, una caldera de biomasa, camiones refrigerados y envios con servientrega', 'empresa')
  assert.ok(industria.has('electricidad') && industria.has('combustion_fija') && industria.has('refrigerantes') && industria.has('transporte_contratado'))

  const viajes = fuentesDetectadas('Los directivos toman vuelos nacionales con avianca y se hospedan en hoteles contratados', 'proyecto')
  assert.ok(viajes.has('viajes') && viajes.has('alojamiento'))
})

test('léxico externo: terminosValidos descarta fuentes desconocidas y filas mal formadas', () => {
  const validos = terminosValidos([
    { termino: 'zumbador', fuenteId: 'electricidad', entidades: null, confianza: 'alta' },
    { termino: 'otro', fuenteId: 'inexistente', entidades: null, confianza: 'alta' },
    { termino: 'malo', fuenteId: 'electricidad', entidades: ['fabrica'], confianza: 'alta' },
    { termino: 'sin confianza', fuenteId: 'electricidad', entidades: null, confianza: 'quizas' },
    { termino: '  ', fuenteId: 'electricidad', entidades: null, confianza: 'alta' },
    null,
  ])
  assert.deepEqual(validos.map((item) => item.termino), ['zumbador'])
  assert.deepEqual(terminosValidos('no es una lista'), [])
})

test('léxico externo: usarLexico reemplaza el vocabulario y se puede restablecer', () => {
  const texto = 'Dejamos el zumbador encendido toda la noche'
  assert.ok(!fuentesDetectadas(texto, 'empresa').has('electricidad'))
  try {
    usarLexico([{ termino: 'zumbador', fuenteId: 'electricidad', entidades: null, confianza: 'alta' }])
    assert.ok(fuentesDetectadas(texto, 'empresa').has('electricidad'))
    assert.ok(!fuentesDetectadas('El ultracongelador del laboratorio', 'organizacion').has('refrigerantes'), 'el léxico externo sustituye al incluido')
  } finally {
    usarLexico(null)
  }
  assert.ok(fuentesDetectadas('El ultracongelador del laboratorio', 'organizacion').has('refrigerantes'))
})
