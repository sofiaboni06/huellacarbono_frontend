import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, FileText, Info, Plus, Trash2, Upload } from 'lucide-react'
import Button from '../../../components/common/Button'
import { useAviso } from '../../../components/layout/PlantillaVista'
import { ErrorApi } from '../../../services/api'
import { consultarCoberturaFactores, factoresDisponibles } from '../../../services/calculosService'
import { clasificarFactores, mensajeFactores } from '../clasificacionFactores'
import EquivalenciaUnidad from './EquivalenciaUnidad'
import GuiaCaracterizacion from './GuiaCaracterizacion'
import type { Caracterizacion } from '../../Asistente/motor/tipos'
import type { CoberturaFuenteFecha, FactorDisponible } from '../../../services/calculosService'
import type { CalculoCarbono as ResultadoCalculo } from '../../../services/calculosService'
import {
  conversionPersistida,
  crearPapel,
  descargarSoportePapel,
  listarPapeles,
  opcionesPapel,
  rechazarPapel,
  subirSoportePapel,
} from '../../../services/papelesService'
import type {
  EstadoMetodologico,
  FuentePapel,
  OpcionesPapel,
  PapelCarbono,
  ParametrosCalculo,
} from '../../../services/papelesService'
import { listarUnidades } from '../../../services/unidadesMedidaService'

interface Props {
  organizacionId: string
  periodoId: string
  fechaInicio: string
  fechaFin: string
  abierto: boolean
  versionId: string
  versionNombre: string
  /** Último resultado persistido; sus conversiones provienen del factor aplicado. */
  resultadoTrazable?: ResultadoCalculo | null
  errorConsultaTraza?: boolean
  onPapelesCambio?: (cantidadActivos: number) => void
  /** Caracterización de la guía (asistente) desde la que se llegó; opcional. */
  guia?: Caracterizacion | null
}

const VACIO = {
  alcanceId: '',
  actividadEmisionId: '',
  subcategoriaId: '',
  fuenteId: '',
  actividadId: '',
  unidadId: '',
  cantidad: '',
  fechaDato: '',
  documento: '',
  observacion: '',
}

const PARAMETROS_VACIOS = {
  consumoEspecifico: '',
  unidadConsumoId: '',
  unidadDistanciaId: '',
  densidad: '',
  unidadDensidadId: '',
  poderCalorifico: '',
  unidadPoderCalorificoId: '',
  purezaProducto: '',
  tipoCarbonato: '',
  tipoPlantaNitrica: '',
  abatimiento: '',
  purezaAcido: '',
  purezaCarbonato: '',
  cargaOrganica: '',
  concentracion: '',
  b0: '',
  mcf: '',
  tipoProcesoAcero: '',
  combustible: '',
  fraccionBiocombustible: '',
  procesoAmoniaco: '',
  recuperacionCo2: '',
  ureaProducida: '',
  co2Recuperado: '',
}

type Formulario = typeof VACIO
type Parametros = typeof PARAMETROS_VACIOS
type DecisionFactor = '' | 'USAR_ULTIMO' | 'VALOR_PROPIO'

function textoValorFactor(valor: string) {
  if (!valor.trim()) return ''
  const [entero, fraccion = ''] = valor.trim().split('.')
  const limpia = fraccion.replace(/0+$/, '')
  return limpia ? `${entero}.${limpia}` : entero
}

function factorMasReciente(factores: FactorDisponible[]) {
  if (!factores.length) return null
  const ordenados = [...factores].sort((a, b) => {
    const anio = (b.anioAplicacion ?? 0) - (a.anioAplicacion ?? 0)
    if (anio !== 0) return anio
    return b.fechaInicioVigencia.localeCompare(a.fechaInicioVigencia)
  })
  const cabeza = ordenados[0]
  const delAnio = ordenados.filter(
    (item) => item.anioAplicacion === cabeza.anioAplicacion && item.variante === cabeza.variante,
  )
  return delAnio.find((item) => item.gas === 'CO2E')
    ?? delAnio.find((item) => item.gas === 'CO2')
    ?? cabeza
}

/** Formatos exactos que valida el backend (dato_actividad_carbono validator). */
const RE_CANTIDAD = /^(?:0|[1-9]\d{0,15})(?:\.\d{1,8})?$/
const RE_PARAMETRO = /^(?:0|[1-9]\d{0,11})(?:\.\d{1,12})?$/
const RE_CONSUMO = /^(?:0|[1-9]\d{0,15})(?:\.\d{1,12})?$/
const RE_FRACCION = /^(?:0?\.\d{1,12}|1(?:\.0{1,12})?)$/
/** Fracción de biocombustible en una mezcla: 0 ≤ x < 1. */
const RE_FRACCION_BIO = /^(?:0(?:\.\d{1,12})?|\.\d{1,12})$/

/** IPCC 2006 Vol. 3 Cap. 3 Tabla 3.1 (A3-11). */
const PROCESOS_AMONIACO = [
  { valor: 'EU_REFORMADO_CONVENCIONAL_GN', texto: 'Planta moderna – reformado convencional, gas natural (1,694 t CO₂/t)' },
  { valor: 'EU_REFORMADO_EXCESO_AIRE_GN', texto: 'Planta moderna – reformado con exceso de aire, gas natural (1,666 t CO₂/t)' },
  { valor: 'EU_REFORMADO_AUTOTERMICO_GN', texto: 'Planta moderna – reformado autotérmico, gas natural (1,694 t CO₂/t)' },
  { valor: 'EU_OXIDACION_PARCIAL', texto: 'Planta moderna – oxidación parcial (2,772 t CO₂/t)' },
  { valor: 'PROMEDIO_GN', texto: 'Promedio – gas natural, plantas modernas y antiguas (2,104 t CO₂/t)' },
  {
    valor: 'PROMEDIO_OXIDACION_PARCIAL',
    texto: 'Promedio – oxidación parcial; usar si no se conoce el proceso (3,273 t CO₂/t)',
  },
]

const PROCESOS_ACERO = [
  { valor: 'BOF', texto: 'Convertidor básico al oxígeno (BOF)' },
  { valor: 'EAF_CHATARRA', texto: 'Horno de arco eléctrico con chatarra (EAF)' },
  { valor: 'OHF', texto: 'Horno de hogar abierto (OHF)' },
]

const ESTADOS_FUENTE: Record<EstadoMetodologico, { texto: string; calcula: boolean }> = {
  EJECUTABLE: { texto: 'Método implementado', calcula: true },
  PENDIENTE_DATOS: { texto: 'Pendiente de datos', calcula: false },
  PENDIENTE_METODOLOGIA: { texto: 'Pendiente de metodología', calcula: false },
  PENDIENTE_DECISION: { texto: 'Pendiente de decisión técnica', calcula: false },
  NO_APLICA: { texto: 'No aplica', calcula: false },
  BLOQUEADA: { texto: 'Bloqueada', calcula: false },
}

const PLANTAS_NITRICAS = [
  { valor: 'L_L', texto: 'Baja presión (L/L)' },
  { valor: 'L_M', texto: 'Combinada baja/media (L/M)' },
  { valor: 'M_M', texto: 'Media presión (M/M)' },
  { valor: 'M_H', texto: 'Combinada media/alta (M/H)' },
  { valor: 'H_H', texto: 'Alta presión (H/H)' },
]

/**
 * Magnitudes entre las que el backend convierte con densidad o poder calorífico.
 * El metro cúbico estándar (m³st) es volumen: 1 m³st = 1 m³.
 */
const MAGNITUDES_ENERGETICAS = ['masa', 'volumen', 'energia']
const FUENTES_AGUA_RESIDUAL = ['A4-17', 'A4-18', 'A4-19', 'A4-20']

function normalizar(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase()
}

function etiquetaEstado(estado: string): { texto: string; clase: string } {
  const normalizado = estado.toUpperCase()
  if (normalizado === 'RECHAZADO') return { texto: 'Quitado', clase: 'revision' }
  if (normalizado === 'VALIDADO' || normalizado === 'ACTIVO' || normalizado === 'APROBADO') {
    return { texto: 'Validado', clase: 'ok' }
  }
  return { texto: estado.charAt(0).toUpperCase() + estado.slice(1).toLowerCase(), clase: 'ok' }
}

function estadoFuente(fuente: FuentePapel | undefined) {
  if (!fuente?.requisitos) return null
  const estado = ESTADOS_FUENTE[fuente.requisitos.estado] ?? null
  return estado
}

type EstadoFactores =
  | { tipo: 'sin-version' }
  | { tipo: 'cargando' }
  | { tipo: 'listo'; factores: FactorDisponible[] }
  | { tipo: 'no-disponible' }

/** Encabezado numerado de cada fase del formulario (el número lo pone un contador CSS). */
function FaseCabecera({ titulo, ayuda }: { titulo: string; ayuda: string }) {
  return (
    <header className="cal-fase-cab">
      <span className="cal-fase-num" aria-hidden="true" />
      <div>
        <h3>{titulo}</h3>
        <p>{ayuda}</p>
      </div>
    </header>
  )
}

export default function PapelesCarbono({
  organizacionId,
  periodoId,
  fechaInicio,
  fechaFin,
  abierto,
  versionId,
  versionNombre,
  resultadoTrazable = null,
  errorConsultaTraza = false,
  onPapelesCambio,
  guia = null,
}: Props) {
  const avisar = useAviso()
  const [opciones, setOpciones] = useState<OpcionesPapel | null>(null)
  const [errorOpciones, setErrorOpciones] = useState('')
  /** id de unidad → magnitud normalizada; `null` si el usuario no puede consultar unidades. */
  const [magnitudes, setMagnitudes] = useState<Map<string, string> | null>(null)
  const [papeles, setPapeles] = useState<PapelCarbono[]>([])
  const [formulario, setFormulario] = useState<Formulario>(VACIO)
  const [parametros, setParametros] = useState<Parametros>(PARAMETROS_VACIOS)
  const [decisionFactor, setDecisionFactor] = useState<DecisionFactor>('')
  /** True solo cuando la persona eligió una unidad distinta a la del factor. */
  const [unidadManual, setUnidadManual] = useState(false)
  const [valorFactorPropio, setValorFactorPropio] = useState('')
  const [errorGuardar, setErrorGuardar] = useState('')
  const [guardando, setGuardando] = useState(false)
  /** PDF de factura/soporte pendiente de subir al guardar el papel. */
  const [archivoSoporte, setArchivoSoporte] = useState<File | null>(null)
  const [cargandoLista, setCargandoLista] = useState(true)
  const [factores, setFactores] = useState<EstadoFactores>({ tipo: 'sin-version' })
  const [coberturaFuente, setCoberturaFuente] = useState<CoberturaFuenteFecha | null>(null)
  const [cargandoCobertura, setCargandoCobertura] = useState(false)
  const [errorCobertura, setErrorCobertura] = useState(false)
  /** Parámetros declarados por el backend para la fuente (camposParametros). */
  const [extras, setExtras] = useState<Record<string, string | boolean>>({})

  useEffect(() => {
    let activo = true
    void opcionesPapel(organizacionId)
      .then((datos) => {
        if (activo) setOpciones(datos)
      })
      .catch((error: unknown) => {
        if (!activo) return
        const mensaje =
          error instanceof ErrorApi ? error.message : 'No se pudieron cargar las listas del registro.'
        setErrorOpciones(mensaje)
        avisar(mensaje, 'error')
      })
    void listarUnidades()
      .then((lista) => {
        if (!activo) return
        setMagnitudes(new Map(lista.map((unidad) => [String(unidad.id), normalizar(unidad.magnitude ?? '')])))
      })
      .catch(() => {
        // Sin permiso unidad_medida.ver: el formulario muestra todas las unidades
        // y el backend valida la compatibilidad al calcular.
        if (activo) setMagnitudes(null)
      })
    return () => {
      activo = false
    }
  }, [organizacionId, avisar])

  useEffect(() => {
    let activo = true
    void listarPapeles(organizacionId, periodoId)
      .then((lista) => {
        if (!activo) return
        setPapeles(lista)
        onPapelesCambio?.(lista.filter((item) => item.estadoRegistro !== 'RECHAZADO').length)
      })
      .catch((error: unknown) => {
        if (activo) {
          avisar(error instanceof ErrorApi ? error.message : 'No se pudieron cargar los registros del periodo.', 'error')
        }
      })
      .finally(() => {
        if (activo) setCargandoLista(false)
      })
    return () => {
      activo = false
    }
  }, [organizacionId, periodoId, avisar, onPapelesCambio])

  // Factores de la fuente en la metodología elegida: solo orientan la unidad.
  useEffect(() => {
    if (!formulario.fuenteId || !versionId) return
    let activo = true
    void factoresDisponibles(versionId, formulario.fuenteId)
      .then((lista) => {
        if (activo) setFactores({ tipo: 'listo', factores: lista })
      })
      .catch(() => {
        if (activo) setFactores({ tipo: 'no-disponible' })
      })
    return () => {
      activo = false
    }
  }, [formulario.fuenteId, versionId])

  /* ---------- Cascada alcance → actividad → subcategoría → fuente ---------- */

  const actividadesDelAlcance = useMemo(
    () => (opciones?.actividadesEmision ?? []).filter((item) => item.alcanceId === formulario.alcanceId),
    [opciones, formulario.alcanceId],
  )
  const actividadEmision = useMemo(
    () => opciones?.actividadesEmision.find((item) => item.id === formulario.actividadEmisionId),
    [opciones, formulario.actividadEmisionId],
  )
  const vinculosActividad = useMemo(
    () => (opciones?.vinculos ?? []).filter((item) => item.actividadEmisionId === formulario.actividadEmisionId),
    [opciones, formulario.actividadEmisionId],
  )
  const subcategorias = useMemo(
    () =>
      (opciones?.subcategorias ?? []).filter(
        (item) =>
          item.actividadEmisionId === formulario.actividadEmisionId &&
          vinculosActividad.some((vinculo) => vinculo.subcategoriaEmisionId === item.id),
      ),
    [opciones, formulario.actividadEmisionId, vinculosActividad],
  )
  const hayFuentesGenerales = vinculosActividad.some((item) => !item.subcategoriaEmisionId)
  const subcategoriaObligatoria = subcategorias.length > 0 && !hayFuentesGenerales
  const fuentesDisponibles = useMemo(
    () =>
      (opciones?.fuentes ?? []).filter((fuente) =>
        vinculosActividad.some(
          (vinculo) =>
            vinculo.fuenteEmisionId === fuente.id &&
            vinculo.subcategoriaEmisionId === formulario.subcategoriaId,
        ),
      ),
    [opciones, vinculosActividad, formulario.subcategoriaId],
  )
  const fuente = opciones?.fuentes.find((item) => item.id === formulario.fuenteId)
  const estadoDeFuente = estadoFuente(fuente)
  const seleccion = fuente?.seleccionCombustible ?? null
  const opcionCombustible = seleccion?.opciones.find((item) => item.codigo === parametros.combustible) ?? null
  const esElectricidad = parametros.combustible === 'ELECTRICIDAD_SIN'
  const esMovil = actividadEmision?.codigo === 'A2' || seleccion?.aplicacion === 'MOVIL'
  const esCombustion = (actividadEmision?.codigo === 'A1' || esMovil || Boolean(seleccion)) && !esElectricidad

  useEffect(() => {
    if (!formulario.fuenteId || !fuente || !versionId || !fechaInicio || !fechaFin) {
      return
    }
    let activo = true
    const desde = formulario.fechaDato || fechaInicio
    const hasta = formulario.fechaDato || fechaFin
    setCargandoCobertura(true)
    setErrorCobertura(false)
    void consultarCoberturaFactores(versionId, desde, hasta, organizacionId)
      .then((filas) => {
        if (activo) setCoberturaFuente(filas.find((fila) => fila.fuenteCodigo === fuente.codigo) ?? null)
      })
      .catch((error: unknown) => {
        console.error('No fue posible consultar la cobertura preliminar de factores', error)
        if (activo) {
          setCoberturaFuente(null)
          setErrorCobertura(true)
        }
      })
      .finally(() => { if (activo) setCargandoCobertura(false) })
    return () => { activo = false }
  }, [formulario.fuenteId, formulario.fechaDato, fuente, versionId, fechaInicio, fechaFin, organizacionId])

  /* ---------- Unidades compatibles ---------- */

  const unidades = opciones?.unidades ?? []
  const magnitudDe = (id: string) => magnitudes?.get(id) ?? ''
  const unidadesPorMagnitud = (lista: string[]) =>
    magnitudes ? unidades.filter((item) => lista.includes(magnitudDe(item.id))) : unidades

  // Con combustible declarado, solo cuentan los factores de ese combustible (o sus componentes).
  const variantesElegidas = new Set(
    esElectricidad
      ? ['ELECTRICIDAD_SIN']
      : parametros.combustible === 'DIESEL_BIODIESEL'
        ? ['DIESEL', 'BIODIESEL_PALMA']
        : parametros.combustible === 'GASOLINA_ETANOL'
          ? ['GASOLINA_MOTOR', 'ETANOL_ANHIDRO']
          : [parametros.combustible],
  )
  const campos = fuente?.camposParametros ?? []
  const opcionFactor = typeof extras.opcionFactor === 'string' ? extras.opcionFactor : ''
  const opcionProceso = typeof extras.opcionProceso === 'string' ? extras.opcionProceso : ''
  // Con fecha del dato se evalúa esa fecha; sin ella, el periodo completo (igual que el motor).
  const referenciaVigencia = {
    desde: formulario.fechaDato || fechaInicio,
    hasta: formulario.fechaDato || fechaFin,
  }
  const referenciaTexto = formulario.fechaDato
    ? `la fecha del dato ${formulario.fechaDato}`
    : `el periodo completo ${fechaInicio} a ${fechaFin}`
  const clasificacion =
    versionId && factores.tipo === 'listo'
      ? clasificarFactores(
          factores.factores,
          referenciaVigencia,
          (item) =>
            (!seleccion || !parametros.combustible || variantesElegidas.has(item.variante)) &&
            (!opcionFactor || item.variante === opcionFactor) &&
            (!opcionProceso || item.variante.startsWith(`${opcionProceso}_`)),
        )
      : null
  const factorUltimo =
    clasificacion?.caso === 'APROBADO_FUERA_DE_VIGENCIA'
      ? factorMasReciente(clasificacion.aprobadosFueraDeVigencia)
      : null
  const gasesDelUltimoAnio = factorUltimo
    ? [
        ...new Set(
          (clasificacion?.aprobadosFueraDeVigencia ?? [])
            .filter(
              (item) =>
                item.anioAplicacion === factorUltimo.anioAplicacion &&
                item.variante === factorUltimo.variante,
            )
            .map((item) => item.gas)
            .filter(Boolean),
        ),
      ]
    : []
  // Solo los aprobados Y vigentes orientan las unidades; guardar no depende de ellos.
  const factoresAprobados = clasificacion?.aprobadosVigentes ?? []
  const factorDeUnidad =
    factorUltimo ??
    (() => {
      const ids = [...new Set(factoresAprobados.map((item) => item.unidadEntradaId).filter(Boolean))]
      if (ids.length !== 1) return null
      return factoresAprobados.find((item) => item.unidadEntradaId === ids[0]) ?? null
    })()
  const unidadDelFactorId = factorDeUnidad?.unidadEntradaId ?? ''
  const unidadParaGuardar = formulario.unidadId || unidadDelFactorId
  const simboloUnidad =
    unidades.find((item) => item.id === unidadParaGuardar)?.nombre || factorDeUnidad?.unidadEntradaSimbolo || ''

  useEffect(() => {
    if (unidadManual || !unidadDelFactorId) return
    setFormulario((actual) =>
      actual.unidadId === unidadDelFactorId ? actual : { ...actual, unidadId: unidadDelFactorId },
    )
  }, [unidadDelFactorId, unidadManual])
  // Unidades de factores con vigencia compatible con la fecha o periodo del dato.
  const unidadesFactor = [
    ...new Map(
      factoresAprobados.map((item) => [
        item.unidadEntradaId,
        { id: item.unidadEntradaId, simbolo: item.unidadEntradaSimbolo },
      ]),
    ).values(),
  ]
  const magnitudesFactor = new Set(factoresAprobados.map((item) => magnitudDe(item.unidadEntradaId)).filter(Boolean))
  const filtrarUnidades = Boolean(magnitudes && magnitudesFactor.size)

  // Fuentes cuyo dato se registra en unidades vendidas y piden el consumo por unidad (C11-02).
  const porUnidadVendida = campos.some((campo) => campo.campo === 'unidadConsumoId')
  const unidadesDirectas = filtrarUnidades
    ? unidades.filter(
        (item) =>
          magnitudesFactor.has(magnitudDe(item.id)) || (porUnidadVendida && magnitudDe(item.id) === 'produccion'),
      )
    : unidades
  const unidadesConvertibles =
    filtrarUnidades && esCombustion && [...magnitudesFactor].some((m) => MAGNITUDES_ENERGETICAS.includes(m))
      ? unidades.filter((item) => {
          const magnitud = magnitudDe(item.id)
          return MAGNITUDES_ENERGETICAS.includes(magnitud) && !magnitudesFactor.has(magnitud)
        })
      : []
  const unidadesDistancia = filtrarUnidades && esMovil ? unidadesPorMagnitud(['distancia']) : []

  const magnitudElegida = magnitudDe(formulario.unidadId)
  const porDistancia = esMovil && magnitudElegida === 'distancia'
  const requiereConversion = unidadesConvertibles.some((item) => item.id === formulario.unidadId)
  const esAguaResidual = FUENTES_AGUA_RESIDUAL.includes(fuente?.codigo ?? '')
  const factorEnEnergia = magnitudesFactor.has('energia')
  const factorEnMasa = magnitudesFactor.has('masa')
  const factorEnVolumen = magnitudesFactor.has('volumen')
  const volumenAMasa = requiereConversion && magnitudElegida === 'volumen' && factorEnMasa && !factorEnVolumen
  const volumenAEnergia =
    requiereConversion && magnitudElegida === 'volumen' && factorEnEnergia && !factorEnVolumen
  const masaAEnergia = requiereConversion && magnitudElegida === 'masa' && factorEnEnergia && !factorEnMasa

  /* ---------- Cambios con limpieza de dependientes ---------- */

  function cambiar(campo: keyof Formulario, valor: string) {
    setErrorGuardar('')
    setFormulario((actual) => {
      const siguiente = { ...actual, [campo]: valor }
      if (campo === 'alcanceId') {
        siguiente.actividadEmisionId = ''
        siguiente.subcategoriaId = ''
        siguiente.fuenteId = ''
        siguiente.unidadId = ''
      }
      if (campo === 'actividadEmisionId') {
        siguiente.subcategoriaId = ''
        siguiente.fuenteId = ''
        siguiente.unidadId = ''
      }
      if (campo === 'subcategoriaId') {
        siguiente.fuenteId = ''
        siguiente.unidadId = ''
      }
      if (campo === 'fuenteId') siguiente.unidadId = ''
      return siguiente
    })
    if (campo === 'alcanceId' || campo === 'actividadEmisionId' || campo === 'subcategoriaId' || campo === 'fuenteId') {
      setUnidadManual(false)
    }
    if (campo === 'fuenteId') {
      setFactores(valor && versionId ? { tipo: 'cargando' } : { tipo: 'sin-version' })
      setDecisionFactor('')
      setValorFactorPropio('')
    }
    if (['alcanceId', 'actividadEmisionId', 'subcategoriaId', 'fuenteId'].includes(campo)) {
      const sugerido =
        campo === 'fuenteId'
          ? (opciones?.fuentes.find((item) => item.id === valor)?.seleccionCombustible?.sugerido ?? '')
          : ''
      setParametros({ ...PARAMETROS_VACIOS, combustible: sugerido })
      setExtras({})
    }
  }

  function cambiarExtra(campo: string, valor: string | boolean) {
    setErrorGuardar('')
    setExtras((actual) => ({ ...actual, [campo]: valor }))
    if (campo === 'opcionFactor' || campo === 'opcionProceso') {
      setUnidadManual(false)
      setFormulario((actual) => ({ ...actual, unidadId: '' }))
    }
  }

  function cambiarUnidad(valor: string) {
    if (!valor || valor === unidadDelFactorId) {
      setUnidadManual(false)
      cambiar('unidadId', unidadDelFactorId)
      return
    }
    setUnidadManual(true)
    cambiar('unidadId', valor)
  }

  function cambiarParametro(campo: keyof Parametros, valor: string) {
    setErrorGuardar('')
    setParametros((actual) => ({ ...actual, [campo]: valor }))
    // Cambiar de combustible puede cambiar la unidad del factor.
    if (campo === 'combustible') {
      setUnidadManual(false)
      setFormulario((actual) => ({ ...actual, unidadId: '' }))
    }
  }

  /* ---------- Validación ---------- */

  function validar(): string {
    if (!formulario.alcanceId) return 'Selecciona el alcance.'
    if (!formulario.actividadEmisionId) return 'Selecciona la actividad de emisión.'
    if (subcategoriaObligatoria && !formulario.subcategoriaId) return 'Selecciona la subcategoría.'
    if (!formulario.fuenteId) return 'Selecciona la fuente de emisión.'
    if (!formulario.actividadId) return 'Selecciona la actividad o proceso de la organización.'
    if (!formulario.cantidad.trim()) return 'Indica la cantidad consumida.'
    if (!RE_CANTIDAD.test(formulario.cantidad.trim())) {
      return 'La cantidad debe ser un número con punto decimal y máximo 8 decimales (ej. 2500.5).'
    }
    if (!/[1-9]/.test(formulario.cantidad)) return 'La cantidad debe ser mayor que cero.'
    if (!unidadParaGuardar) return 'Selecciona la unidad del dato.'
    if (formulario.fechaDato && (formulario.fechaDato < fechaInicio || formulario.fechaDato > fechaFin)) {
      return `La fecha del dato debe estar entre ${fechaInicio} y ${fechaFin}.`
    }

    if (porDistancia) {
      if (!RE_CONSUMO.test(parametros.consumoEspecifico.trim()) || !/[1-9]/.test(parametros.consumoEspecifico)) {
        return 'Por distancia, indica el consumo específico (rendimiento) como número positivo.'
      }
      if (!parametros.unidadConsumoId || !parametros.unidadDistanciaId) {
        return 'Indica la unidad de combustible y la unidad de distancia del consumo específico.'
      }
    }

    const pares: [string, string, string][] = [
      ['densidad', parametros.densidad, parametros.unidadDensidadId],
      ['poder calorífico', parametros.poderCalorifico, parametros.unidadPoderCalorificoId],
    ]
    for (const [nombre, valor, unidad] of pares) {
      if (!valor && !unidad) continue
      if (!valor || !unidad) return `El parámetro ${nombre} requiere valor y unidad.`
      if (!RE_PARAMETRO.test(valor.trim()) || !/[1-9]/.test(valor)) {
        return `El parámetro ${nombre} debe ser un decimal mayor que cero (hasta 12 decimales).`
      }
    }
    if (parametros.densidad.trim() && magnitudDe(unidadParaGuardar) !== 'volumen') {
      return `La cantidad está en ${simboloUnidad || 'kilogramos'}. La densidad convierte litros, galones o m³ a kilogramos. Cambia la unidad del dato a L · Litro.`
    }
    const magnitudPoder = magnitudDe(parametros.unidadPoderCalorificoId)
    if (volumenAEnergia) {
      const conPoderVolumetrico =
        magnitudPoder === 'poder calorifico volumetrico' && parametros.poderCalorifico.trim()
      const conCadena =
        parametros.densidad.trim() &&
        parametros.unidadDensidadId &&
        parametros.poderCalorifico.trim() &&
        magnitudPoder === 'poder calorifico masico'
      if (!conPoderVolumetrico && !conCadena) {
        return 'El factor está en energía y el dato en volumen. Escribe la densidad y el poder calorífico en MJ/kg. Si el poder calorífico ya viene en MJ/m³, basta con ese.'
      }
    } else if (volumenAMasa && (!parametros.densidad.trim() || !parametros.unidadDensidadId)) {
      return 'El factor está en kilogramos y el dato en volumen. Escribe la densidad del combustible.'
    } else if (
      masaAEnergia &&
      (!parametros.poderCalorifico.trim() || magnitudPoder !== 'poder calorifico masico')
    ) {
      return 'El factor está en energía y el dato en kilogramos. Escribe el poder calorífico en MJ/kg.'
    } else if (requiereConversion && !parametros.densidad && !parametros.poderCalorifico) {
      return 'Esta unidad no coincide con la del factor: registra la densidad o el poder calorífico documentado.'
    }
    if (esAguaResidual) {
      if (parametros.cargaOrganica !== 'DQO' && parametros.cargaOrganica !== 'DBO') {
        return 'Indica si la carga orgánica es DQO o DBO.'
      }
      if (!RE_PARAMETRO.test(parametros.concentracion.trim()) || !/[1-9]/.test(parametros.concentracion)) {
        return 'La concentración debe ser un decimal mayor que cero, en mg/L.'
      }
      if (!RE_PARAMETRO.test(parametros.b0.trim()) || !/[1-9]/.test(parametros.b0)) {
        return 'B₀ debe ser un decimal mayor que cero.'
      }
      if (!/^(?:0(?:\.\d{1,12})?|1(?:\.0{1,12})?)$/.test(parametros.mcf.trim()) || !/[1-9]/.test(parametros.mcf)) {
        return 'El MCF debe ser una fracción mayor que 0 y hasta 1.'
      }
      if (magnitudElegida && magnitudElegida !== 'volumen') {
        return 'El caudal se registra en una unidad de volumen, por ejemplo m³.'
      }
    }

    for (const campo of campos) {
      const valor = extras[campo.campo]
      const texto = typeof valor === 'string' ? valor.trim() : ''
      if (campo.tipo === 'booleano') continue
      if (!texto) {
        if (campo.requerido) return `Completa «${campo.etiqueta}».`
        continue
      }
      if (campo.tipo === 'decimal' && !RE_PARAMETRO.test(texto)) {
        return `«${campo.etiqueta}» debe ser un número con punto decimal (hasta 12 decimales).`
      }
      if (campo.tipo === 'fraccion' && !/^(?:0(?:\.\d{1,12})?|0?\.\d{1,12}|1(?:\.0{1,12})?)$/.test(texto)) {
        return `«${campo.etiqueta}» debe ser una fracción entre 0 y 1 (ej. 0.25).`
      }
    }
    if (seleccion) {
      if (!opcionCombustible) return 'Selecciona el combustible o tipo de energía consumido.'
      if (opcionCombustible.requiereFraccionBio && !RE_FRACCION_BIO.test(parametros.fraccionBiocombustible.trim())) {
        return 'Indica la fracción de biocombustible de la mezcla (0 a menos de 1, ej. 0.10 para B10/E10).'
      }
    }
    if (fuente?.codigo === 'A3-05') {
      if (!parametros.tipoCarbonato) return 'Indica si el carbonato consumido es caliza o dolomita.'
      if (!RE_FRACCION.test(parametros.purezaCarbonato.trim())) {
        return 'Indica la pureza medida del carbonato como fracción mayor que 0 y hasta 1.'
      }
    }
    if (fuente?.codigo === 'A3-11') {
      if (!parametros.procesoAmoniaco) return 'Selecciona el proceso de producción de amoníaco (Tabla 3.1 IPCC).'
      if (parametros.recuperacionCo2 === 'urea' && !RE_CANTIDAD.test(parametros.ureaProducida.trim())) {
        return 'Indica las toneladas de urea producidas con el CO₂ recuperado.'
      }
      if (parametros.recuperacionCo2 === 'medido' && !RE_CANTIDAD.test(parametros.co2Recuperado.trim())) {
        return 'Indica las toneladas de CO₂ recuperado medidas por la planta.'
      }
    }
    if (fuente?.codigo === 'A3-06' && !parametros.tipoProcesoAcero) {
      return 'Selecciona el proceso de fabricación del acero (un registro por proceso).'
    }
    if (fuente?.codigo === 'A3-14' && !parametros.abatimiento) {
      return 'Indica si hubo abatimiento de N₂O durante el periodo.'
    }
    if (fuente?.codigo === 'A3-15' && !RE_FRACCION.test(parametros.purezaProducto.trim())) {
      return 'Indica la pureza del producto como fracción mayor que 0 y hasta 1 (ej. 0.98).'
    }
    if (fuente?.codigo === 'A5-04' && !parametros.tipoCarbonato) {
      return 'Indica si el material es caliza o dolomita.'
    }
    if (fuente?.codigo === 'A3-13') {
      if (!parametros.tipoPlantaNitrica) return 'Selecciona el tipo de planta de ácido nítrico.'
      if (!parametros.abatimiento) return 'Indica si la planta tiene abatimiento de N₂O activo.'
      if (!RE_FRACCION.test(parametros.purezaAcido.trim())) {
        return 'Indica la pureza del HNO₃ como fracción mayor que 0 y hasta 1.'
      }
    }
    if (decisionFactor === 'VALOR_PROPIO') {
      if (!RE_PARAMETRO.test(valorFactorPropio.trim()) || !/[1-9]/.test(valorFactorPropio)) {
        return 'El valor propio del factor debe ser un decimal mayor que cero, con la misma unidad del factor mostrado.'
      }
    }
    return ''
  }

  function armarParametros(): ParametrosCalculo {
    const salida: ParametrosCalculo = {}
    if (porDistancia) {
      salida.consumoEspecifico = parametros.consumoEspecifico.trim()
      salida.unidadConsumoId = Number(parametros.unidadConsumoId)
      salida.unidadDistanciaId = Number(parametros.unidadDistanciaId)
    }
    if (parametros.densidad && parametros.unidadDensidadId) {
      salida.densidad = parametros.densidad.trim()
      salida.unidadDensidadId = Number(parametros.unidadDensidadId)
    }
    if (parametros.poderCalorifico && parametros.unidadPoderCalorificoId) {
      salida.poderCalorifico = parametros.poderCalorifico.trim()
      salida.unidadPoderCalorificoId = Number(parametros.unidadPoderCalorificoId)
    }
    if (esAguaResidual) {
      salida.cargaOrganica = parametros.cargaOrganica as 'DQO' | 'DBO'
      salida.concentracion = parametros.concentracion.trim()
      salida.b0 = parametros.b0.trim()
      salida.mcf = parametros.mcf.trim()
    }
    for (const campo of campos) {
      const valor = extras[campo.campo]
      if (campo.tipo === 'booleano') {
        if (typeof valor === 'boolean') salida[campo.campo] = valor
      } else if (campo.tipo === 'unidad' && typeof valor === 'string' && valor) {
        salida[campo.campo] = Number(valor)
      } else if (typeof valor === 'string' && valor.trim()) {
        salida[campo.campo] = valor.trim()
      }
    }
    if (factorUltimo && decisionFactor) {
      salida.decisionFactor = decisionFactor
      salida.factorReferenciaId = Number(factorUltimo.id)
      if (decisionFactor === 'VALOR_PROPIO') salida.valorFactorPropio = valorFactorPropio.trim()
    }
    if (seleccion && parametros.combustible) {
      salida.combustible = parametros.combustible
      if (opcionCombustible?.requiereFraccionBio) {
        salida.fraccionBiocombustible = parametros.fraccionBiocombustible.trim()
      }
    }
    if (fuente?.codigo === 'A3-05') {
      salida.tipoCarbonato = parametros.tipoCarbonato as 'CALIZA' | 'DOLOMITA'
      salida.purezaCarbonato = parametros.purezaCarbonato.trim()
    }
    if (fuente?.codigo === 'A3-11') {
      salida.procesoAmoniaco = parametros.procesoAmoniaco
      if (parametros.recuperacionCo2 === 'urea') salida.ureaProducida = parametros.ureaProducida.trim()
      if (parametros.recuperacionCo2 === 'medido') salida.co2Recuperado = parametros.co2Recuperado.trim()
    }
    if (fuente?.codigo === 'A3-06') {
      salida.tipoProcesoAcero = parametros.tipoProcesoAcero as ParametrosCalculo['tipoProcesoAcero']
    }
    if (fuente?.codigo === 'A3-14') {
      salida.abatimientoN2OActivo = parametros.abatimiento === 'si'
    }
    if (fuente?.codigo === 'A3-15') {
      salida.tipoProceso = 'NATURAL_TRONA'
      salida.purezaProducto = parametros.purezaProducto.trim()
    }
    if (fuente?.codigo === 'A5-04') {
      salida.tipoCarbonato = parametros.tipoCarbonato as 'CALIZA' | 'DOLOMITA'
    }
    if (fuente?.codigo === 'A3-13') {
      salida.tipoPlantaNitrica = parametros.tipoPlantaNitrica as ParametrosCalculo['tipoPlantaNitrica']
      salida.abatimientoN2OActivo = parametros.abatimiento === 'si'
      salida.purezaAcido = parametros.purezaAcido.trim()
    }
    return salida
  }

  async function recargar() {
    const actualizados = await listarPapeles(organizacionId, periodoId)
    setPapeles(actualizados)
    onPapelesCambio?.(actualizados.filter((item) => item.estadoRegistro !== 'RECHAZADO').length)
  }

  async function guardar() {
    const error = validar()
    if (error) {
      setErrorGuardar(error)
      return
    }
    setGuardando(true)
    try {
      const creado = await crearPapel({
        actividadId: formulario.actividadId,
        periodoId,
        fuenteEmisionId: formulario.fuenteId,
        alcanceId: formulario.alcanceId,
        actividadEmisionId: formulario.actividadEmisionId,
        subcategoriaEmisionId: formulario.subcategoriaId,
        unidadId: unidadParaGuardar,
        cantidad: formulario.cantidad,
        fechaDato: formulario.fechaDato,
        fuenteDato: formulario.documento || archivoSoporte?.name || '',
        observacion: formulario.observacion,
        parametrosCalculo: armarParametros(),
      })
      let soporteOk = true
      if (archivoSoporte) {
        try {
          await subirSoportePapel(creado.id, archivoSoporte)
        } catch (error) {
          soporteOk = false
          const detalle =
            error instanceof ErrorApi ? error.message : 'No fue posible subir el PDF de soporte'
          setErrorGuardar(detalle)
          avisar(`El papel se guardó, pero el PDF no: ${detalle}`)
        }
      }
      // Se conservan alcance y actividad para cargar varias facturas seguidas.
      setUnidadManual(false)
      setArchivoSoporte(null)
      setFormulario((actual) => ({
        ...VACIO,
        alcanceId: actual.alcanceId,
        actividadEmisionId: actual.actividadEmisionId,
        subcategoriaId: actual.subcategoriaId,
        fuenteId: actual.fuenteId,
        actividadId: actual.actividadId,
      }))
      setParametros((actual) => ({
        ...PARAMETROS_VACIOS,
        combustible: actual.combustible,
        fraccionBiocombustible: actual.fraccionBiocombustible,
      }))
      // Se conservan las elecciones (tipo de factor, proceso) para registrar varios datos seguidos.
      setExtras((actual) =>
        Object.fromEntries(
          Object.entries(actual).filter(([campo]) => campo === 'opcionFactor' || campo === 'opcionProceso'),
        ),
      )
      await recargar()
      if (soporteOk) {
        avisar('Registro guardado. Se incluirá en el cálculo si su fuente tiene metodología y factor aprobados.')
      }
    } catch (error) {
      const mensaje = error instanceof ErrorApi ? error.message : 'No se pudo guardar el registro.'
      setErrorGuardar(mensaje)
      avisar(mensaje, 'error')
    } finally {
      setGuardando(false)
    }
  }

  async function rechazar(id: string) {
    try {
      await rechazarPapel(id)
      await recargar()
      avisar('Registro quitado del periodo.')
    } catch (error) {
      avisar(error instanceof ErrorApi ? error.message : 'No se pudo quitar el registro.', 'error')
    }
  }

  const codigosConDatosExtra = new Set(['A3-05', 'A3-11', 'A3-06', 'A3-14', 'A3-15', 'A5-04', 'A3-13'])
  const pideDatosExtra = Boolean(
    fuente &&
      (campos.length ||
        seleccion ||
        porDistancia ||
        (esCombustion && !porDistancia) ||
        codigosConDatosExtra.has(fuente.codigo)),
  )
  const avisoFactores =
    clasificacion && clasificacion.caso !== 'VIGENTE'
      ? mensajeFactores(clasificacion, { versionNombre, referencia: referenciaTexto })
      : ''
  let estadoLinea: { alerta: boolean; texto: string } | null = null
  if (fuente) {
    if (estadoDeFuente && !estadoDeFuente.calcula) {
      estadoLinea = {
        alerta: true,
        texto: `${estadoDeFuente.texto}. Puedes guardarlo como evidencia; no entra en la suma.`,
      }
    } else if (!versionId) {
      estadoLinea = {
        alerta: false,
        texto: 'Elige la metodología en el paso 1 para ver el factor de esta fuente.',
      }
    } else if (factores.tipo === 'cargando' || cargandoCobertura) {
      estadoLinea = { alerta: false, texto: 'Revisando el factor de esta fuente…' }
    } else if (factores.tipo === 'no-disponible') {
      estadoLinea = {
        alerta: false,
        texto: 'No se pudieron consultar los factores con tu perfil. El cálculo los verificará al sumar.',
      }
    } else if (factorUltimo) {
      const anio = factorUltimo.anioAplicacion ? ` de ${factorUltimo.anioAplicacion}` : ''
      estadoLinea = {
        alerta: true,
        texto: `No hay factor para este periodo. Abajo puedes usar el último oficial${anio}, solo en este registro.`,
      }
    } else if (avisoFactores) {
      estadoLinea = { alerta: true, texto: avisoFactores }
    } else if (clasificacion?.caso === 'VIGENTE') {
      const simbolos = [...new Set(factoresAprobados.map((item) => item.unidadEntradaSimbolo))].filter(Boolean)
      const faltaCombustible = Boolean(seleccion && !parametros.combustible)
      const unidadIncompatible = Boolean(coberturaFuente && !coberturaFuente.unidadesCompatibles)
      estadoLinea = {
        alerta: unidadIncompatible,
        texto: faltaCombustible
          ? `Elige el combustible para ver su factor oficial (${factoresAprobados.length} factores aprobados en ${versionNombre}).`
          : unidadIncompatible
            ? 'Hay factor vigente, pero no se confirmó una unidad compatible.'
            : `${factoresAprobados.length} factor(es) aprobado(s) en ${versionNombre}${simbolos.length ? ` · unidad ${simbolos.join(', ')}` : ''}${magnitudes ? '.' : ' (no se pudo filtrar unidades por magnitud con tu perfil).'}`,
      }
    } else if (errorCobertura) {
      estadoLinea = {
        alerta: true,
        texto:
          'No fue posible consultar la cobertura preliminar. El cálculo seguirá verificando factores, aprobación, vigencia y dimensiones.',
      }
    }
  }

  const activos = papeles.filter((item) => item.estadoRegistro !== 'RECHAZADO')
  const sinCatalogo = Boolean(opciones) && (opciones?.actividadesEmision.length ?? 0) === 0
  const listoBasico =
    abierto &&
    Boolean(
      formulario.alcanceId &&
        formulario.actividadEmisionId &&
        formulario.fuenteId &&
        formulario.actividadId &&
        unidadParaGuardar &&
        formulario.cantidad,
    )

  const opcionUnidad = (item: { id: string; nombre: string; detalle: string }) => (
    <option key={item.id} value={item.id}>
      {item.nombre}
      {item.detalle && item.detalle !== item.nombre ? ` · ${item.detalle}` : ''}
    </option>
  )

  return (
    <div className="cal-papeles">
      <header className="cal-bloque-cabecera cal-bloque-cabecera--fila">
        <div>
          <h2>Datos de actividad</h2>
          <p>Elige la fuente y registra la cantidad. Lo demás aparece solo si esa fuente lo pide.</p>
        </div>
        <span className="cal-historial-contador" aria-live="polite">
          {activos.length} {activos.length === 1 ? 'registro activo' : 'registros activos'}
        </span>
      </header>

      {errorOpciones ? (
        <div className="cal-aviso-caja cal-aviso-caja--alerta" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>{errorOpciones}</span>
        </div>
      ) : null}

      {sinCatalogo ? (
        <div className="cal-aviso-caja cal-aviso-caja--alerta" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>
            El backend no devolvió el catálogo de actividades de emisión (<code>actividadesEmision</code>). Sin él
            no es posible clasificar el dato por alcance y fuente; carga el catálogo antes de registrar consumos.
          </span>
        </div>
      ) : null}

      {guia && abierto && opciones && !sinCatalogo ? (
        <GuiaCaracterizacion
          guia={guia}
          opciones={opciones}
          actividadesRegistradas={new Set(activos.map((item) => item.actividadEmisionCodigo))}
          onAplicar={(alcanceId, actividadId) => {
            cambiar('alcanceId', alcanceId)
            cambiar('actividadEmisionId', actividadId)
          }}
        />
      ) : null}

      {abierto && opciones && !sinCatalogo ? (
        <div className="cal-papeles-form">
          <section className="cal-fase" aria-label="Qué se emite">
          <FaseCabecera titulo="Qué se emite" ayuda="Alcance, actividad y fuente de emisión." />
          {/* 1. Alcance */}
          <fieldset className="cal-alcances">
            <legend>Alcance *</legend>
            <div className="cal-alcances-opciones" role="radiogroup">
              {opciones.alcances.map((alcance) => {
                const cuantas = opciones.actividadesEmision.filter((item) => item.alcanceId === alcance.id).length
                return (
                  <button
                    key={alcance.id}
                    type="button"
                    role="radio"
                    aria-checked={formulario.alcanceId === alcance.id}
                    className={`cal-alcance ${formulario.alcanceId === alcance.id ? 'activo' : ''}`}
                    onClick={() => cambiar('alcanceId', alcance.id)}
                    disabled={cuantas === 0}
                  >
                    <strong>{alcance.nombre}</strong>
                    <span>
                      {cuantas} {cuantas === 1 ? 'actividad' : 'actividades'}
                    </span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          {/* 2. Actividad, subcategoría y fuente */}
          <div className="cal-carbono-campos">
            <div className="vst-campo">
              <label htmlFor="papel-actividad-emision">Actividad de emisión *</label>
              <select
                id="papel-actividad-emision"
                className="vst-select"
                value={formulario.actividadEmisionId}
                onChange={(evento) => cambiar('actividadEmisionId', evento.target.value)}
                disabled={!formulario.alcanceId}
              >
                <option value="">{formulario.alcanceId ? 'Selecciona una actividad' : 'Primero elige el alcance'}</option>
                {actividadesDelAlcance.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.codigo} · {item.nombre}
                  </option>
                ))}
              </select>
            </div>

            {subcategorias.length ? (
              <div className="vst-campo">
                <label htmlFor="papel-subcategoria">Subcategoría {subcategoriaObligatoria ? '*' : ''}</label>
                <select
                  id="papel-subcategoria"
                  className="vst-select"
                  value={formulario.subcategoriaId}
                  onChange={(evento) => cambiar('subcategoriaId', evento.target.value)}
                >
                  <option value="">
                    {subcategoriaObligatoria ? 'Selecciona una subcategoría' : 'Sin subcategoría (fuentes generales)'}
                  </option>
                  {subcategorias.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.codigo} · {item.nombre}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="vst-campo">
              <label htmlFor="papel-fuente">Fuente de emisión *</label>
              <select
                id="papel-fuente"
                className="vst-select"
                value={formulario.fuenteId}
                onChange={(evento) => cambiar('fuenteId', evento.target.value)}
                disabled={!formulario.actividadEmisionId || (subcategoriaObligatoria && !formulario.subcategoriaId)}
              >
                <option value="">
                  {!formulario.actividadEmisionId
                    ? 'Primero elige la actividad'
                    : fuentesDisponibles.length
                      ? 'Selecciona una fuente'
                      : 'Sin fuentes vinculadas'}
                </option>
                {fuentesDisponibles.map((item) => {
                  const estado = estadoFuente(item)
                  return (
                    <option key={item.id} value={item.id}>
                      {item.codigo} · {item.nombre}
                      {estado && !estado.calcula ? ` — ${estado.texto}` : ''}
                    </option>
                  )
                })}
              </select>
            </div>
          </div>
          </section>

          {fuente || factorUltimo ? (
          <section className="cal-fase" aria-label="Factor de emisión">
          <FaseCabecera titulo="Factor de emisión" ayuda="Con qué factor se convierte el dato a CO₂e." />
          {fuente && estadoLinea ? (
            <p
              className={`cal-estado-linea${estadoLinea.alerta ? ' cal-estado-linea--alerta' : ''}`}
              role="status"
              data-caso-factores={clasificacion && clasificacion.caso !== 'VIGENTE' ? clasificacion.caso : undefined}
            >
              {estadoLinea.alerta ? (
                <AlertTriangle size={16} aria-hidden="true" />
              ) : (
                <CheckCircle2 size={16} aria-hidden="true" />
              )}
              <span>{estadoLinea.texto}</span>
            </p>
          ) : null}

          {fuente ? (
            <details className="cal-pliegue">
              <summary>
                Ficha de {fuente.codigo}
                {fuente.requisitos ? ` · ${fuente.requisitos.datos}` : ''}
              </summary>
              <div className="cal-ficha-fuente">
                {fuente.requisitos ? (
                  <dl>
                    <div>
                      <dt>Dato que debes registrar</dt>
                      <dd>{fuente.requisitos.datos}</dd>
                    </div>
                    <div>
                      <dt>Unidades admitidas</dt>
                      <dd>{fuente.requisitos.unidades}</dd>
                    </div>
                    <div>
                      <dt>Método</dt>
                      <dd>{fuente.requisitos.metodologia}</dd>
                    </div>
                    <div>
                      <dt>Factor requerido</dt>
                      <dd>{fuente.requisitos.factor}</dd>
                    </div>
                    {fuente.requisitos.pendiente ? (
                      <div>
                        <dt>{estadoDeFuente?.calcula ? 'Condición' : 'Pendiente'}</dt>
                        <dd>{fuente.requisitos.pendiente}</dd>
                      </div>
                    ) : null}
                  </dl>
                ) : (
                  <span>
                    El backend no informó la ficha metodológica de esta fuente; su viabilidad se confirmará al calcular.
                  </span>
                )}
              </div>
            </details>
          ) : null}

          {factorUltimo ? (
            <fieldset className="cal-parametros">
              <legend>Último factor oficial</legend>
              <p className="cal-ayuda">
                <strong>
                  {textoValorFactor(factorUltimo.valor) || 'sin valor informado'}{' '}
                  {factorUltimo.unidadSalidaSimbolo || 'masa'} CO2e por {factorUltimo.unidadEntradaSimbolo || 'la unidad del factor'}
                </strong>
                {factorUltimo.anioAplicacion ? `, año ${factorUltimo.anioAplicacion}` : ''}{' '}
                ({factorUltimo.fechaInicioVigencia}–{factorUltimo.fechaFinVigencia ?? 'sin fecha final'}).
                {gasesDelUltimoAnio.length > 1 ? ` Incluye ${gasesDelUltimoAnio.join(', ')}.` : ''}
              </p>
              <div className="cal-decision-opciones">
                <label htmlFor="decision-usar-ultimo">
                  <input
                    id="decision-usar-ultimo"
                    type="radio"
                    name="decision-factor"
                    checked={decisionFactor === 'USAR_ULTIMO'}
                    onChange={() => setDecisionFactor('USAR_ULTIMO')}
                  />
                  Usar este valor en este registro
                </label>
                <label htmlFor="decision-valor-propio">
                  <input
                    id="decision-valor-propio"
                    type="radio"
                    name="decision-factor"
                    checked={decisionFactor === 'VALOR_PROPIO'}
                    onChange={() => setDecisionFactor('VALOR_PROPIO')}
                  />
                  Escribir otro valor, solo para este registro
                </label>
              </div>
              {decisionFactor === 'VALOR_PROPIO' ? (
                <div className="vst-campo">
                  <label htmlFor="valor-factor-propio">
                    Valor CO2e por {factorUltimo.unidadEntradaSimbolo || 'unidad'} *
                  </label>
                  <input
                    id="valor-factor-propio"
                    className="vst-input"
                    inputMode="decimal"
                    value={valorFactorPropio}
                    onChange={(evento) => setValorFactorPropio(evento.target.value.replace(',', '.'))}
                    placeholder={textoValorFactor(factorUltimo.valor) || '0.00022'}
                  />
                </div>
              ) : null}
              <p className="cal-ayuda">
                Si no eliges, el dato se guarda y queda fuera del cálculo. Para cambiar el factor de todos, un administrador lo actualiza en Factores de emisión.
              </p>
            </fieldset>
          ) : null}
          </section>
          ) : null}

          {/* 3. Dato de actividad */}
          {fuente ? (
            <section className="cal-fase" aria-label="Dato de actividad">
            <FaseCabecera titulo="Dato de actividad" ayuda="Cuánto se consumió y en qué parte de la organización ocurre." />
            <div className="cal-carbono-campos cal-carbono-campos--dos">
              <div className="vst-campo">
                <label htmlFor="papel-actividad">Actividad o proceso de la organización *</label>
                <select
                  id="papel-actividad"
                  className="vst-select"
                  value={formulario.actividadId}
                  onChange={(evento) => cambiar('actividadId', evento.target.value)}
                >
                  <option value="">
                    {opciones.actividades.length ? 'Selecciona dónde ocurre el consumo' : 'Sin actividades registradas'}
                  </option>
                  {opciones.actividades.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.detalle ? `${item.detalle} · ` : ''}
                      {item.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="vst-campo">
                <label htmlFor="papel-fecha">Fecha del dato (opcional)</label>
                <input
                  id="papel-fecha"
                  className="vst-input"
                  type="date"
                  min={fechaInicio}
                  max={fechaFin}
                  value={formulario.fechaDato}
                  onChange={(evento) => cambiar('fechaDato', evento.target.value)}
                />
              </div>

              <div className="vst-campo">
                <label htmlFor="papel-cantidad">
                  {porDistancia
                    ? 'Distancia recorrida *'
                    : esAguaResidual
                      ? 'Caudal del vertimiento *'
                      : 'Cantidad del dato de actividad *'}
                </label>
                <span className={simboloUnidad ? 'cal-unidad-envoltura' : undefined}>
                  <input
                    id="papel-cantidad"
                    className="vst-input"
                    inputMode="decimal"
                    value={formulario.cantidad}
                    onChange={(evento) => cambiar('cantidad', evento.target.value.replace(',', '.'))}
                    placeholder="Ej. 2500"
                    aria-describedby={unidadDelFactorId ? 'papel-unidad-ayuda' : undefined}
                  />
                  {simboloUnidad ? <span className="cal-unidad">{simboloUnidad}</span> : null}
                </span>
              </div>

              <div className="vst-campo">
                <label htmlFor="papel-unidad">{unidadDelFactorId ? 'Unidad' : 'Unidad *'}</label>
                <select
                  id="papel-unidad"
                  className="vst-select"
                  value={formulario.unidadId}
                  onChange={(evento) => cambiarUnidad(evento.target.value)}
                >
                  <option value="">
                    {unidadDelFactorId
                      ? `Usar la del factor${factorDeUnidad?.unidadEntradaSimbolo ? ` (${factorDeUnidad.unidadEntradaSimbolo})` : ''}`
                      : unidadesDirectas.length
                        ? 'Selecciona la unidad'
                        : 'Sin unidades compatibles'}
                  </option>
                  {filtrarUnidades ? (
                    <>
                      <optgroup label="Compatibles con el factor">{unidadesDirectas.map(opcionUnidad)}</optgroup>
                      {unidadesConvertibles.length ? (
                        <optgroup label="Requieren densidad o poder calorífico">
                          {unidadesConvertibles.map(opcionUnidad)}
                        </optgroup>
                      ) : null}
                      {unidadesDistancia.length && !magnitudesFactor.has('distancia') ? (
                        <optgroup label="Por distancia (requiere consumo específico)">
                          {unidadesDistancia.map(opcionUnidad)}
                        </optgroup>
                      ) : null}
                    </>
                  ) : (
                    unidades.map(opcionUnidad)
                  )}
                </select>
                {unidadDelFactorId ? (
                  <p className="cal-ayuda" id="papel-unidad-ayuda">
                    {unidadManual
                      ? `La cambiaste a mano. El factor está en ${factorDeUnidad?.unidadEntradaSimbolo || 'otra unidad'} y el cálculo convierte si son compatibles.`
                      : `La coloca el factor: ${textoValorFactor(factorDeUnidad?.valor ?? '') || 'su valor'} ${factorDeUnidad?.unidadSalidaSimbolo || 't'} CO2e por ${factorDeUnidad?.unidadEntradaSimbolo || 'su unidad'}. Cámbiala solo si el dato está en otra unidad.`}
                  </p>
                ) : null}
              </div>

              {!porDistancia && !porUnidadVendida ? (
                <div className="vst-campo" style={{ gridColumn: '1 / -1' }}>
                  <EquivalenciaUnidad
                    cantidad={formulario.cantidad}
                    unidadOrigen={
                      unidadParaGuardar
                        ? {
                            id: unidadParaGuardar,
                            simbolo: simboloUnidad,
                          }
                        : null
                    }
                    unidadesFactor={unidadesFactor}
                    parametros={{
                      densidad: parametros.densidad.trim() || undefined,
                      unidadDensidadId: parametros.unidadDensidadId || undefined,
                      poderCalorifico: parametros.poderCalorifico.trim() || undefined,
                      unidadPoderCalorificoId: parametros.unidadPoderCalorificoId || undefined,
                    }}
                  />
                </div>
              ) : null}

            </div>

            <details className="cal-pliegue" open={Boolean(archivoSoporte)}>
              <summary>Soporte y observación</summary>
              <div className="cal-carbono-campos cal-carbono-campos--dos">
                <div className="vst-campo">
                  <label htmlFor="papel-documento">Nombre del documento (opcional)</label>
                  <input
                    id="papel-documento"
                    className="vst-input"
                    maxLength={255}
                    value={formulario.documento}
                    onChange={(evento) => cambiar('documento', evento.target.value)}
                    placeholder="Ej. Factura energía ene 2026"
                  />
                </div>
                <div className="vst-campo">
                  <label htmlFor="papel-observacion">Observación (opcional)</label>
                  <input
                    id="papel-observacion"
                    className="vst-input"
                    maxLength={2000}
                    value={formulario.observacion}
                    onChange={(evento) => cambiar('observacion', evento.target.value)}
                    placeholder="Ej. Lectura del medidor principal"
                  />
                </div>
                <div className="vst-campo cal-campo-ancho">
                  <label htmlFor="papel-soporte-pdf">Factura o soporte en PDF (opcional)</label>
                  <label className="cal-soporte-archivo" htmlFor="papel-soporte-pdf">
                    <Upload size={16} aria-hidden="true" />
                    <span>
                      {archivoSoporte
                        ? archivoSoporte.name
                        : 'Elegir PDF (factura de energía, bitácora, etc.)'}
                    </span>
                    <input
                      id="papel-soporte-pdf"
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={(evento) => {
                        const archivo = evento.target.files?.[0] ?? null
                        const tipo = (archivo?.type || '').toLowerCase()
                        const esPdf =
                          !archivo ||
                          archivo.name.toLowerCase().endsWith('.pdf') ||
                          tipo === 'application/pdf' ||
                          tipo === 'application/x-pdf' ||
                          tipo === 'application/octet-stream' ||
                          tipo === ''
                        if (archivo && !esPdf) {
                          setErrorGuardar('Solo se admiten archivos PDF')
                          setArchivoSoporte(null)
                          evento.target.value = ''
                          return
                        }
                        setErrorGuardar('')
                        setArchivoSoporte(archivo)
                        if (archivo && !formulario.documento.trim()) {
                          cambiar('documento', archivo.name.replace(/\.pdf$/i, ''))
                        }
                      }}
                    />
                  </label>
                  {archivoSoporte ? (
                    <button
                      type="button"
                      className="cal-soporte-quitar"
                      onClick={() => setArchivoSoporte(null)}
                    >
                      Quitar archivo
                    </button>
                  ) : null}
                </div>
              </div>
            </details>
            </section>
          ) : null}

          {pideDatosExtra ? <h3 className="cal-subtitulo">Datos de esta fuente</h3> : null}
          {fuente && campos.length ? (
            <fieldset className="cal-parametros">
              <legend>Parámetros de la metodología de {fuente.codigo}</legend>
              <p className="cal-ayuda">
                Los define el backend según la ecuación de la fuente; los marcados con * son obligatorios.
              </p>
              <div className="cal-carbono-campos cal-carbono-campos--dos">
                {campos.map((campo) => {
                  const id = `par-${campo.campo}`
                  const valor = extras[campo.campo]
                  if (campo.tipo === 'booleano') {
                    return (
                      <div className="vst-campo" key={campo.campo}>
                        <label htmlFor={id}>
                          <input
                            id={id}
                            type="checkbox"
                            checked={valor === true}
                            onChange={(evento) => cambiarExtra(campo.campo, evento.target.checked)}
                          />{' '}
                          {campo.etiqueta}
                        </label>
                        {campo.ayuda ? <span className="cal-ayuda">{campo.ayuda}</span> : null}
                      </div>
                    )
                  }
                  return (
                    <div className="vst-campo" key={campo.campo}>
                      <label htmlFor={id}>
                        {campo.etiqueta}
                        {campo.requerido ? ' *' : ''}
                      </label>
                      {campo.tipo === 'unidad' ? (
                        <select
                          id={id}
                          className="vst-select"
                          value={typeof valor === 'string' ? valor : ''}
                          onChange={(evento) => cambiarExtra(campo.campo, evento.target.value)}
                        >
                          <option value="">Selecciona</option>
                          {unidadesPorMagnitud(campo.magnitudes ?? []).map(opcionUnidad)}
                        </select>
                      ) : campo.tipo === 'seleccion' ? (
                        <select
                          id={id}
                          className="vst-select"
                          value={typeof valor === 'string' ? valor : ''}
                          onChange={(evento) => cambiarExtra(campo.campo, evento.target.value)}
                        >
                          <option value="">Selecciona</option>
                          {(campo.opciones ?? []).map((opcion) => (
                            <option key={opcion.valor} value={opcion.valor}>
                              {opcion.texto}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={id}
                          className="vst-input"
                          inputMode="decimal"
                          value={typeof valor === 'string' ? valor : ''}
                          onChange={(evento) => cambiarExtra(campo.campo, evento.target.value.replace(',', '.'))}
                          placeholder={campo.tipo === 'fraccion' ? 'Ej. 0.25' : 'Ej. 100'}
                        />
                      )}
                      {campo.ayuda ? <span className="cal-ayuda">{campo.ayuda}</span> : null}
                    </div>
                  )
                })}
              </div>
            </fieldset>
          ) : null}
          {fuente && seleccion ? (
            <fieldset className="cal-parametros">
              <legend>Combustible o energía consumido *</legend>
              <p className="cal-ayuda">
                El factor oficial (FECOC 2016 o UPME) se elige por esta declaración; el sistema no supone el combustible.
              </p>
              <div className="cal-carbono-campos cal-carbono-campos--dos">
                <div className="vst-campo">
                  <label htmlFor="par-combustible">Combustible / energía *</label>
                  <select
                    id="par-combustible"
                    className="vst-select"
                    value={parametros.combustible}
                    onChange={(evento) => cambiarParametro('combustible', evento.target.value)}
                  >
                    <option value="">Selecciona</option>
                    {seleccion.opciones.map((item) => (
                      <option key={item.codigo} value={item.codigo}>
                        {item.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                {opcionCombustible?.requiereFraccionBio ? (
                  <div className="vst-campo">
                    <label htmlFor="par-fraccion-bio">Fracción de biocombustible en la mezcla *</label>
                    <input
                      id="par-fraccion-bio"
                      className="vst-input"
                      inputMode="decimal"
                      value={parametros.fraccionBiocombustible}
                      onChange={(evento) =>
                        cambiarParametro('fraccionBiocombustible', evento.target.value.replace(',', '.'))
                      }
                      placeholder="Ej. 0.10 (B10 / E10)"
                    />
                  </div>
                ) : null}
              </div>
            </fieldset>
          ) : null}

          {fuente?.codigo === 'A3-05' ? (
            <fieldset className="cal-parametros">
              <legend>Carbonato consumido *</legend>
              <div className="cal-carbono-campos cal-carbono-campos--dos">
                <div className="vst-campo">
                  <label htmlFor="par-carbonato-ceramica">Tipo de carbonato *</label>
                  <select
                    id="par-carbonato-ceramica"
                    className="vst-select"
                    value={parametros.tipoCarbonato}
                    onChange={(evento) => cambiarParametro('tipoCarbonato', evento.target.value)}
                  >
                    <option value="">Selecciona</option>
                    <option value="CALIZA">Caliza</option>
                    <option value="DOLOMITA">Dolomita</option>
                  </select>
                </div>
                <div className="vst-campo">
                  <label htmlFor="par-pureza-carbonato">Pureza medida (fracción) *</label>
                  <input
                    id="par-pureza-carbonato"
                    className="vst-input"
                    inputMode="decimal"
                    value={parametros.purezaCarbonato}
                    onChange={(evento) => cambiarParametro('purezaCarbonato', evento.target.value.replace(',', '.'))}
                    placeholder="Ej. 0.95"
                  />
                </div>
              </div>
            </fieldset>
          ) : null}

          {fuente?.codigo === 'A3-11' ? (
            <fieldset className="cal-parametros">
              <legend>Producción de amoníaco (IPCC 2006, Ec. 3.1) *</legend>
              <p className="cal-ayuda">
                La cantidad es el amoníaco producido. El CO₂ recuperado para urea (urea × 44/60) o medido para urea o
                almacenamiento se resta del CO₂ generado. Si lo restas, las emisiones del uso de esa urea deben
                contabilizarse en otra parte del inventario.
              </p>
              <div className="cal-carbono-campos cal-carbono-campos--dos">
                <div className="vst-campo">
                  <label htmlFor="par-proceso-amoniaco">Proceso de producción *</label>
                  <select
                    id="par-proceso-amoniaco"
                    className="vst-select"
                    value={parametros.procesoAmoniaco}
                    onChange={(evento) => cambiarParametro('procesoAmoniaco', evento.target.value)}
                  >
                    <option value="">Selecciona</option>
                    {PROCESOS_AMONIACO.map((item) => (
                      <option key={item.valor} value={item.valor}>
                        {item.texto}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="vst-campo">
                  <label htmlFor="par-recuperacion">CO₂ recuperado</label>
                  <select
                    id="par-recuperacion"
                    className="vst-select"
                    value={parametros.recuperacionCo2}
                    onChange={(evento) => cambiarParametro('recuperacionCo2', evento.target.value)}
                  >
                    <option value="">No hubo recuperación (R = 0)</option>
                    <option value="urea">Por urea producida (× 44/60)</option>
                    <option value="medido">CO₂ recuperado medido (urea o CCS)</option>
                  </select>
                </div>
                {parametros.recuperacionCo2 === 'urea' ? (
                  <div className="vst-campo">
                    <label htmlFor="par-urea">Urea producida (t) *</label>
                    <input
                      id="par-urea"
                      className="vst-input"
                      inputMode="decimal"
                      value={parametros.ureaProducida}
                      onChange={(evento) => cambiarParametro('ureaProducida', evento.target.value.replace(',', '.'))}
                      placeholder="Ej. 500"
                    />
                  </div>
                ) : null}
                {parametros.recuperacionCo2 === 'medido' ? (
                  <div className="vst-campo">
                    <label htmlFor="par-co2-recuperado">CO₂ recuperado (t) *</label>
                    <input
                      id="par-co2-recuperado"
                      className="vst-input"
                      inputMode="decimal"
                      value={parametros.co2Recuperado}
                      onChange={(evento) => cambiarParametro('co2Recuperado', evento.target.value.replace(',', '.'))}
                      placeholder="Ej. 350"
                    />
                  </div>
                ) : null}
              </div>
            </fieldset>
          ) : null}

          {fuente?.codigo === 'A3-06' ? (
            <fieldset className="cal-parametros">
              <legend>Proceso de fabricación del acero *</legend>
              <div className="cal-carbono-campos cal-carbono-campos--dos">
                <div className="vst-campo">
                  <label htmlFor="par-acero">Proceso (un registro por proceso) *</label>
                  <select
                    id="par-acero"
                    className="vst-select"
                    value={parametros.tipoProcesoAcero}
                    onChange={(evento) => cambiarParametro('tipoProcesoAcero', evento.target.value)}
                  >
                    <option value="">Selecciona</option>
                    {PROCESOS_ACERO.map((item) => (
                      <option key={item.valor} value={item.valor}>
                        {item.texto}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </fieldset>
          ) : null}

          {fuente?.codigo === 'A3-14' ? (
            <fieldset className="cal-parametros">
              <legend>Abatimiento de N₂O *</legend>
              <div className="cal-carbono-campos cal-carbono-campos--dos">
                <div className="vst-campo">
                  <label htmlFor="par-abatimiento-adipico">¿Hubo abatimiento de N₂O en el periodo? *</label>
                  <select
                    id="par-abatimiento-adipico"
                    className="vst-select"
                    value={parametros.abatimiento}
                    onChange={(evento) => cambiarParametro('abatimiento', evento.target.value)}
                  >
                    <option value="">Selecciona</option>
                    <option value="no">No (se calcula con 300 kg N₂O/t)</option>
                    <option value="si">Sí (requiere datos de planta no modelados)</option>
                  </select>
                </div>
              </div>
            </fieldset>
          ) : null}

          {fuente && porDistancia ? (
            <fieldset className="cal-parametros">
              <legend>Consumo específico del vehículo *</legend>
              <p className="cal-ayuda">
                Por distancia solo se calcula con el rendimiento documentado: cantidad de combustible por unidad de
                distancia (ej. 0.08 L/km).
              </p>
              <div className="cal-carbono-campos">
                <div className="vst-campo">
                  <label htmlFor="par-consumo">Consumo específico *</label>
                  <input
                    id="par-consumo"
                    className="vst-input"
                    inputMode="decimal"
                    value={parametros.consumoEspecifico}
                    onChange={(evento) => cambiarParametro('consumoEspecifico', evento.target.value.replace(',', '.'))}
                    placeholder="Ej. 0.08"
                  />
                </div>
                <div className="vst-campo">
                  <label htmlFor="par-unidad-consumo">Unidad de combustible *</label>
                  <select
                    id="par-unidad-consumo"
                    className="vst-select"
                    value={parametros.unidadConsumoId}
                    onChange={(evento) => cambiarParametro('unidadConsumoId', evento.target.value)}
                  >
                    <option value="">Selecciona</option>
                    {unidadesPorMagnitud(MAGNITUDES_ENERGETICAS).map(opcionUnidad)}
                  </select>
                </div>
                <div className="vst-campo">
                  <label htmlFor="par-unidad-distancia">Por unidad de distancia *</label>
                  <select
                    id="par-unidad-distancia"
                    className="vst-select"
                    value={parametros.unidadDistanciaId}
                    onChange={(evento) => cambiarParametro('unidadDistanciaId', evento.target.value)}
                  >
                    <option value="">Selecciona</option>
                    {unidadesPorMagnitud(['distancia']).map(opcionUnidad)}
                  </select>
                </div>
              </div>
            </fieldset>
          ) : null}

          {fuente && esAguaResidual ? (
            <fieldset className="cal-parametros">
              <legend>Carga orgánica del vertimiento *</legend>
              <p className="cal-ayuda">
                El caudal va en la cantidad, en m³. La concentración (mg/L) lo pasa a kilogramos de DQO o DBO.
                El metano es esa carga × B₀ × MCF. El factor, en kg de CH₄, lo convierte después a CO₂e.
              </p>
              <div className="cal-carbono-campos cal-carbono-campos--cuatro">
                <div className="vst-campo">
                  <label htmlFor="par-carga">Carga orgánica *</label>
                  <select
                    id="par-carga"
                    className="vst-select"
                    value={parametros.cargaOrganica}
                    onChange={(evento) => cambiarParametro('cargaOrganica', evento.target.value)}
                  >
                    <option value="">Selecciona</option>
                    <option value="DQO">DQO</option>
                    <option value="DBO">DBO</option>
                  </select>
                </div>
                <div className="vst-campo">
                  <label htmlFor="par-concentracion">Concentración (mg/L) *</label>
                  <input
                    id="par-concentracion"
                    className="vst-input"
                    inputMode="decimal"
                    value={parametros.concentracion}
                    onChange={(evento) => cambiarParametro('concentracion', evento.target.value.replace(',', '.'))}
                    placeholder="Ej. 1500"
                  />
                </div>
                <div className="vst-campo">
                  <label htmlFor="par-b0">B₀ (kg CH₄ / kg carga) *</label>
                  <input
                    id="par-b0"
                    className="vst-input"
                    inputMode="decimal"
                    value={parametros.b0}
                    onChange={(evento) => cambiarParametro('b0', evento.target.value.replace(',', '.'))}
                    placeholder="Ej. 0.25"
                  />
                </div>
                <div className="vst-campo">
                  <label htmlFor="par-mcf">MCF (0 a 1) *</label>
                  <input
                    id="par-mcf"
                    className="vst-input"
                    inputMode="decimal"
                    value={parametros.mcf}
                    onChange={(evento) => cambiarParametro('mcf', evento.target.value.replace(',', '.'))}
                    placeholder="Ej. 0.8"
                  />
                </div>
              </div>
            </fieldset>
          ) : null}

          {fuente && esCombustion && !porDistancia ? (
            <details
              className="cal-pliegue"
              {...(requiereConversion ||
              (parametros.densidad.trim() && magnitudDe(unidadParaGuardar) !== 'volumen')
                ? { open: true }
                : {})}
            >
              <summary>
                {volumenAEnergia
                  ? 'Densidad y poder calorífico *'
                  : volumenAMasa
                    ? 'Densidad *'
                    : masaAEnergia
                      ? 'Poder calorífico *'
                      : requiereConversion
                        ? 'Conversión de unidad *'
                        : 'Densidad o poder calorífico (opcional)'}
              </summary>
              {parametros.densidad.trim() && magnitudDe(unidadParaGuardar) !== 'volumen' ? (
                <p className="cal-aviso-caja cal-aviso-caja--alerta" role="alert">
                  <AlertTriangle size={18} aria-hidden="true" />
                  <span>
                    La cantidad está en {simboloUnidad || 'kg'}. La densidad convierte litros, galones o m³ a
                    kilogramos. Cambia la unidad del dato a L · Litro.
                  </span>
                </p>
              ) : null}
              <p className="cal-ayuda">
                {volumenAEnergia
                  ? 'El dato está en volumen y el factor en energía. La densidad pasa el volumen a kilogramos y el poder calorífico en MJ/kg pasa esos kilogramos a energía. Si el poder calorífico ya está en MJ/m³, escribe solo ese.'
                  : volumenAMasa
                    ? 'El dato está en litros, galones o m³ y el factor está por kilogramo. La densidad dice cuántos kilogramos pesa cada litro o cada m³.'
                    : masaAEnergia
                      ? 'El dato ya está en kilogramos y el factor está por energía. El poder calorífico en MJ/kg pasa el peso a TJ.'
                      : requiereConversion
                        ? 'La unidad elegida no coincide con la del factor. Registra la densidad o el poder calorífico documentado del combustible.'
                        : 'Solo si cuentas con valores documentados del combustible. Cada parámetro requiere valor y unidad.'}
              </p>
              <div className="cal-carbono-campos cal-carbono-campos--cuatro">
                <div className="vst-campo">
                  <label htmlFor="par-densidad">Densidad</label>
                  <input
                    id="par-densidad"
                    className="vst-input"
                    inputMode="decimal"
                    value={parametros.densidad}
                    onChange={(evento) => cambiarParametro('densidad', evento.target.value.replace(',', '.'))}
                    placeholder="Ej. 0.74"
                  />
                </div>
                <div className="vst-campo">
                  <label htmlFor="par-unidad-densidad">Unidad de densidad</label>
                  <select
                    id="par-unidad-densidad"
                    className="vst-select"
                    value={parametros.unidadDensidadId}
                    onChange={(evento) => cambiarParametro('unidadDensidadId', evento.target.value)}
                  >
                    <option value="">Selecciona</option>
                    {unidadesPorMagnitud(['densidad']).map(opcionUnidad)}
                  </select>
                </div>
                <div className="vst-campo">
                  <label htmlFor="par-pc">Poder calorífico</label>
                  <input
                    id="par-pc"
                    className="vst-input"
                    inputMode="decimal"
                    value={parametros.poderCalorifico}
                    onChange={(evento) => cambiarParametro('poderCalorifico', evento.target.value.replace(',', '.'))}
                    placeholder="Ej. 44.3"
                  />
                </div>
                <div className="vst-campo">
                  <label htmlFor="par-unidad-pc">Unidad de poder calorífico</label>
                  <select
                    id="par-unidad-pc"
                    className="vst-select"
                    value={parametros.unidadPoderCalorificoId}
                    onChange={(evento) => cambiarParametro('unidadPoderCalorificoId', evento.target.value)}
                  >
                    <option value="">Selecciona</option>
                    {unidadesPorMagnitud(['poder calorifico masico', 'poder calorifico volumetrico']).map(opcionUnidad)}
                  </select>
                </div>
              </div>
            </details>
          ) : null}

          {fuente?.codigo === 'A3-15' ? (
            <fieldset className="cal-parametros">
              <legend>Datos del proceso de carbonato de sodio *</legend>
              <div className="cal-carbono-campos cal-carbono-campos--dos">
                <div className="vst-campo">
                  <label htmlFor="par-proceso">Ruta del proceso</label>
                  <select id="par-proceso" className="vst-select" value="NATURAL_TRONA" disabled>
                    <option value="NATURAL_TRONA">Trona natural (única ruta implementada)</option>
                  </select>
                </div>
                <div className="vst-campo">
                  <label htmlFor="par-pureza-producto">Pureza del producto (fracción) *</label>
                  <input
                    id="par-pureza-producto"
                    className="vst-input"
                    inputMode="decimal"
                    value={parametros.purezaProducto}
                    onChange={(evento) => cambiarParametro('purezaProducto', evento.target.value.replace(',', '.'))}
                    placeholder="Ej. 0.98"
                  />
                </div>
              </div>
            </fieldset>
          ) : null}

          {fuente?.codigo === 'A5-04' ? (
            <fieldset className="cal-parametros">
              <legend>Material carbonatado *</legend>
              <div className="cal-carbono-campos cal-carbono-campos--dos">
                <div className="vst-campo">
                  <label htmlFor="par-carbonato">Tipo de carbonato *</label>
                  <select
                    id="par-carbonato"
                    className="vst-select"
                    value={parametros.tipoCarbonato}
                    onChange={(evento) => cambiarParametro('tipoCarbonato', evento.target.value)}
                  >
                    <option value="">Selecciona</option>
                    <option value="CALIZA">Caliza</option>
                    <option value="DOLOMITA">Dolomita</option>
                  </select>
                </div>
              </div>
            </fieldset>
          ) : null}

          {fuente?.codigo === 'A3-13' ? (
            <fieldset className="cal-parametros">
              <legend>Datos de la planta de ácido nítrico *</legend>
              <div className="cal-carbono-campos">
                <div className="vst-campo">
                  <label htmlFor="par-planta">Tipo de planta (IPCC) *</label>
                  <select
                    id="par-planta"
                    className="vst-select"
                    value={parametros.tipoPlantaNitrica}
                    onChange={(evento) => cambiarParametro('tipoPlantaNitrica', evento.target.value)}
                  >
                    <option value="">Selecciona</option>
                    {PLANTAS_NITRICAS.map((item) => (
                      <option key={item.valor} value={item.valor}>
                        {item.texto}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="vst-campo">
                  <label htmlFor="par-abatimiento">Abatimiento de N₂O activo *</label>
                  <select
                    id="par-abatimiento"
                    className="vst-select"
                    value={parametros.abatimiento}
                    onChange={(evento) => cambiarParametro('abatimiento', evento.target.value)}
                  >
                    <option value="">Selecciona</option>
                    <option value="si">Sí, documentado</option>
                    <option value="no">No</option>
                  </select>
                </div>
                <div className="vst-campo">
                  <label htmlFor="par-pureza-acido">Pureza del HNO₃ (fracción) *</label>
                  <input
                    id="par-pureza-acido"
                    className="vst-input"
                    inputMode="decimal"
                    value={parametros.purezaAcido}
                    onChange={(evento) => cambiarParametro('purezaAcido', evento.target.value.replace(',', '.'))}
                    placeholder="Ej. 0.6"
                  />
                </div>
              </div>
            </fieldset>
          ) : null}

          {errorGuardar ? (
            <div className="cal-aviso-caja cal-aviso-caja--alerta" role="alert">
              <AlertTriangle size={18} aria-hidden="true" />
              <span>{errorGuardar}</span>
            </div>
          ) : null}

          <div className="cal-papeles-acciones">
            <Button onClick={() => void guardar()} disabled={guardando || !listoBasico}>
              <Plus size={15} strokeWidth={2.4} aria-hidden="true" />
              {guardando ? 'Guardando…' : 'Registrar dato'}
            </Button>
            {!listoBasico ? (
              <span className="cal-ayuda-inline">Completa los campos marcados con * para registrar el dato.</span>
            ) : null}
          </div>
        </div>
      ) : !abierto ? (
        <div className="cal-aviso-caja">
          <Info size={17} aria-hidden="true" />
          <span>
            Este periodo está cerrado y ya no recibe nuevos registros, pero puedes continuar al paso 3 para calcular
            con los ya cargados.
          </span>
        </div>
      ) : !opciones && !errorOpciones ? (
        <p className="cal-ayuda">Cargando catálogo de alcances, actividades y fuentes…</p>
      ) : null}

      {cargandoLista ? (
        <p className="cal-ayuda">Cargando registros del periodo…</p>
      ) : activos.length ? (
        <>
        <h3 className="cal-subtitulo">Registros del periodo</h3>
        {errorConsultaTraza ? (
          <div className="cal-aviso-caja cal-aviso-caja--alerta" role="status">
            <AlertTriangle size={17} aria-hidden="true" />
            <span>No se pudo consultar la trazabilidad del último cálculo. Las conversiones no se muestran.</span>
          </div>
        ) : null}
        <div className="cal-tabla-envoltura cal-historial-tabla-envoltura">
          <table className="cal-historial-tabla">
            <thead>
              <tr>
                <th>Alcance</th>
                <th>Actividad de emisión</th>
                <th>Fuente</th>
                <th>Cantidad original</th>
                <th>Conversión utilizada</th>
                <th>Actividad / proceso</th>
                <th>Soporte</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {activos.map((papel) => {
                const badge = etiquetaEstado(papel.estadoRegistro)
                const estadoMetodo = estadoFuente(opciones?.fuentes.find((item) => item.id === papel.fuenteEmisionId))
                return (
                  <tr key={papel.id} className={papel.estadoRegistro === 'RECHAZADO' ? 'cal-fila-inactiva' : undefined}>
                    <td>{papel.alcanceNombre || papel.alcanceCodigo}</td>
                    <td>
                      {papel.actividadEmisionCodigo
                        ? `${papel.actividadEmisionCodigo} · ${papel.actividadEmisionNombre}`
                        : 'Sin clasificar'}
                      {papel.subcategoriaEmisionNombre ? (
                        <span className="cal-celda-detalle">{papel.subcategoriaEmisionNombre}</span>
                      ) : null}
                    </td>
                    <td>
                      {papel.fuenteNombre}
                      {estadoMetodo && !estadoMetodo.calcula ? (
                        <span className="cal-celda-detalle cal-celda-detalle--alerta">{estadoMetodo.texto}</span>
                      ) : null}
                    </td>
                    <td className="cal-num">
                      {papel.cantidad} {papel.unidadSimbolo}
                    </td>
                    <td>
                      {(() => {
                        const conversion = conversionPersistida(
                          papel,
                          resultadoTrazable?.periodoId === periodoId ? resultadoTrazable : null,
                          opciones?.unidades ?? [],
                        )
                        if (!conversion) {
                          return <span className="cal-celda-detalle">Conversión no disponible: aún no hay una traza compatible con este registro.</span>
                        }
                        if (!conversion.requerida) {
                          return <span className="cal-celda-detalle">No se requirió conversión; el factor utilizó la misma unidad.</span>
                        }
                        return (
                          <>
                            <strong className="cal-num">{conversion.cantidadConvertida} {conversion.unidadDestino}</strong>
                            <span className="cal-celda-detalle">Según el cálculo guardado {resultadoTrazable?.fechaCalculo ? `del ${resultadoTrazable.fechaCalculo.slice(0, 10)}` : ''}; factor {conversion.factorCodigo || 'trazado'}.</span>
                          </>
                        )
                      })()}
                    </td>
                    <td>
                      {papel.actividadNombre}
                      {papel.procesoNombre ? <span className="cal-celda-detalle">{papel.procesoNombre}</span> : null}
                    </td>
                    <td>
                      {papel.fuenteDato || papel.soporte?.nombre || '—'}
                      {papel.fechaDato ? <span className="cal-celda-detalle">{papel.fechaDato}</span> : null}
                      {papel.soporte ? (
                        <button
                          type="button"
                          className="cal-soporte-enlace"
                          onClick={() => {
                            void descargarSoportePapel(papel.id, papel.soporte?.nombre).catch((error) => {
                              avisar(
                                error instanceof ErrorApi
                                  ? error.message
                                  : 'No se pudo descargar el PDF de soporte',
                                'error',
                              )
                            })
                          }}
                        >
                          <FileText size={13} aria-hidden="true" />
                          Ver PDF
                        </button>
                      ) : null}
                    </td>
                    <td>
                      <span className={`cal-estado ${badge.clase}`}>{badge.texto}</span>
                    </td>
                    <td>
                      {abierto && papel.estadoRegistro !== 'RECHAZADO' ? (
                        <Button
                          variante="fantasma"
                          className="cal-btn-compacto"
                          onClick={() => void rechazar(papel.id)}
                          aria-label={`Quitar ${papel.actividadNombre}`}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          Quitar
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        </>
      ) : (
        <div className="cal-vacio-caja">
          <FileText size={20} strokeWidth={1.9} aria-hidden="true" />
          <div>
            <strong>Aún no hay registros en este periodo</strong>
            <p>
              Registra al menos un dato de actividad (por ejemplo, electricidad en kWh o combustible en L) para poder
              calcular la huella de carbono.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
