import { buscarFuente } from './conocimiento.ts'
import { normalizar } from './interprete.ts'
import type { TipoEntidad } from './tipos.ts'

/**
 * Ayuda contextual: glosario con respuestas cortas, claras y con ejemplos de la
 * actividad que la persona está describiendo. Solo responde lo que está en este
 * glosario; si la pregunta no encaja, lo dice y ofrece las preguntas frecuentes
 * en lugar de inventar una respuesta.
 */

export interface ContextoAyuda {
  tipo: TipoEntidad
  fuenteId?: string
}

export interface RespuestaAyuda {
  id: string
  titulo: string
  texto: string
  ejemplo?: string
}

interface EntradaGlosario {
  id: string
  titulo: string
  /** Expresiones sobre el texto sin tildes; cada coincidencia suma puntos. */
  patrones: RegExp[]
  texto: string
  ejemplo?: (contexto: ContextoAyuda) => string | undefined
}

export const PREGUNTAS_FRECUENTES: { id: string; texto: string }[] = [
  { id: 'alcance1', texto: '¿Qué es el alcance 1?' },
  { id: 'alcance2', texto: '¿Qué es el alcance 2?' },
  { id: 'alcance3', texto: '¿Qué es el alcance 3?' },
  { id: 'factor', texto: '¿Qué es un factor de emisión?' },
  { id: 'para-factor', texto: '¿Para qué sirve el factor de emisión?' },
  { id: 'actividad-fuente', texto: '¿Qué diferencia hay entre actividad y fuente de emisión?' },
  { id: 'unidad', texto: '¿Qué unidad debo utilizar?' },
  { id: 'por-que', texto: '¿Por qué necesito registrar esta información?' },
]

function conFuente(contexto: ContextoAyuda) {
  return contexto.fuenteId ? buscarFuente(contexto.fuenteId) : undefined
}

const GLOSARIO: EntradaGlosario[] = [
  {
    id: 'alcance1',
    titulo: 'Alcance 1: emisiones directas',
    patrones: [/alcance\s*(1|uno)\b/, /\bdirectas?\b/],
    texto:
      'Son las emisiones que salen de fuentes que son tuyas o que controlas: lo que quemas en tus vehículos, calderas, hornos o plantas eléctricas, y los gases que se fugan de tus equipos de refrigeración.',
    ejemplo: (contexto) => {
      const fuente = conFuente(contexto)
      if (fuente) return `En tu caso, «${fuente.nombre}» se acerca al Alcance 1 solo si la fuente es tuya o la controlas.`
      return contexto.tipo === 'hogar'
        ? 'Por ejemplo: la estufa a gas de tu casa o el carro que es tuyo.'
        : 'Por ejemplo: el combustible del camión de la empresa o el gas de la caldera.'
    },
  },
  {
    id: 'alcance2',
    titulo: 'Alcance 2: energía comprada',
    patrones: [/alcance\s*(2|dos)\b/, /energia\s+(comprada|adquirida)/],
    texto:
      'Son las emisiones de generar la energía que compras: electricidad, vapor, calor o refrigeración. Tú no las produces en tus instalaciones, pero tu consumo las causa.',
    ejemplo: (contexto) => {
      const fuente = conFuente(contexto)
      if (fuente?.id === 'electricidad') return 'En tu caso: los kWh de la factura de luz son Alcance 2.'
      return 'Por ejemplo: los kWh de tu factura de energía.'
    },
  },
  {
    id: 'alcance3',
    titulo: 'Alcance 3: el resto de la cadena',
    patrones: [/alcance\s*(3|tres)\b/, /cadena de valor/],
    texto:
      'Son las emisiones indirectas que ocurren por tu actividad pero en empresas que no controlas: lo que compras, el transporte que contratas, los viajes de trabajo y los residuos que entregas.',
    ejemplo: (contexto) => {
      const fuente = conFuente(contexto)
      if (fuente) return `En tu caso, «${fuente.nombre}» suele ser Alcance 3 cuando lo hace otra organización.`
      return 'Por ejemplo: la madera que compra una fábrica de muebles o el flete que paga a una transportadora.'
    },
  },
  {
    id: 'para-factor',
    titulo: 'Para qué sirve el factor de emisión',
    patrones: [/para que sirve.*factor/, /factor.*para que/, /\bpara que.*factor/],
    texto:
      'Sirve para convertir lo que consumes en emisiones. Tú aportas el dato (por ejemplo, kWh o litros) y la plataforma lo multiplica por el factor oficial para obtener kg de CO₂e. Tú nunca escribes el factor a mano.',
    ejemplo: (contexto) => {
      const fuente = conFuente(contexto)
      return fuente ? `Para «${fuente.nombre}» registras ${fuente.unidades}; el factor las convierte a CO₂e.` : undefined
    },
  },
  {
    id: 'factor',
    titulo: 'Qué es un factor de emisión',
    patrones: [/factor(es)?( de)? emision/, /\bfactor\b/],
    texto:
      'Es un valor oficial que indica cuánto CO₂e se emite por cada unidad de actividad: por cada kWh, litro o kilómetro. Lo publican entidades como la UPME o el IPCC y tiene vigencia por años. La plataforma guarda los factores y sus versiones.',
    ejemplo: () => 'Si registras 100 kWh, el factor de electricidad vigente los convierte en kg de CO₂e.',
  },
  {
    id: 'actividad-fuente',
    titulo: 'Actividad y fuente de emisión',
    patrones: [/diferencia.*(actividad|fuente)/, /actividad.*fuente/, /fuente.*actividad/],
    texto:
      'La actividad es el tipo de cosa que hace tu organización y que emite (por ejemplo, consumir electricidad). La fuente es el origen concreto de la emisión dentro de esa actividad (por ejemplo, la electricidad comprada a la red). El dato de actividad es la cantidad que mides.',
    ejemplo: (contexto) => {
      const fuente = conFuente(contexto)
      return fuente
        ? `En tu caso: la fuente es «${fuente.nombre}» y el dato de actividad es ${fuente.unidades}.`
        : 'Actividad: transporte de productos. Fuente: camión propio a diésel. Dato: 300 galones.'
    },
  },
  {
    id: 'unidad',
    titulo: 'Qué unidad utilizar',
    patrones: [/\bunidad(es)?\b/, /en que (mido|medir|registro)/],
    texto:
      'Usa la unidad en la que tienes el dato (la de la factura o el medidor). La unidad exacta la define el factor del catálogo; si registras otra compatible, la plataforma la convierte. No conviertas tú mismo.',
    ejemplo: (contexto) => {
      const fuente = conFuente(contexto)
      return fuente ? `Para «${fuente.nombre}» lo habitual es ${fuente.unidades}.` : undefined
    },
  },
  {
    id: 'por-que',
    titulo: 'Por qué se pide esta información',
    patrones: [/por que (necesito|debo|piden|se pide)/, /para que (registro|necesito)/],
    texto:
      'Cada dato se convierte en emisiones con un factor oficial. Sin el dato de actividad no hay cálculo, y sin saber quién controla la fuente no se puede asignar el alcance correcto.',
    ejemplo: (contexto) => {
      const fuente = conFuente(contexto)
      return fuente ? `Para «${fuente.nombre}» necesitamos: ${fuente.datos.join('; ')}.` : undefined
    },
  },
  {
    id: 'co2e',
    titulo: 'Qué significa CO₂e',
    patrones: [/co2e/, /co2 equivalente/, /dioxido de carbono equivalente/],
    texto:
      'CO₂e significa dióxido de carbono equivalente. Sirve para sumar gases distintos (CO₂, metano, refrigerantes) en una sola unidad, según cuánto calientan el planeta comparados con el CO₂.',
  },
  {
    id: 'periodo',
    titulo: 'Qué es el periodo',
    patrones: [/\bperiodo\b/],
    texto:
      'Es el intervalo de tiempo del inventario, normalmente un año. Todos los datos que registres deben corresponder a ese periodo.',
  },
  {
    id: 'inventario',
    titulo: 'Qué es el inventario',
    patrones: [/inventario/, /\bhuella\b/],
    texto:
      'Es el listado de tus fuentes de emisión con sus datos de actividad. La huella de carbono es el resultado de aplicar los factores oficiales a ese inventario.',
  },
]

export function responderAyuda(pregunta: string, contexto: ContextoAyuda): RespuestaAyuda | null {
  const limpia = normalizar(pregunta).trim()
  if (limpia.length < 3) return null

  let mejor: { entrada: EntradaGlosario; puntos: number } | null = null
  for (const entrada of GLOSARIO) {
    const puntos = entrada.patrones.reduce((suma, patron) => suma + (patron.test(limpia) ? 1 : 0), 0)
    if (puntos > 0 && (!mejor || puntos > mejor.puntos)) mejor = { entrada, puntos }
  }
  if (!mejor) return null

  return {
    id: mejor.entrada.id,
    titulo: mejor.entrada.titulo,
    texto: mejor.entrada.texto,
    ejemplo: mejor.entrada.ejemplo?.(contexto),
  }
}

/** Respuesta de una pregunta frecuente por su identificador. */
export function respuestaFrecuente(id: string, contexto: ContextoAyuda): RespuestaAyuda | null {
  const pregunta = PREGUNTAS_FRECUENTES.find((item) => item.id === id)
  return pregunta ? responderAyuda(pregunta.texto, contexto) : null
}
