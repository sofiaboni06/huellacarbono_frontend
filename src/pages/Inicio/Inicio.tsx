import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { Car, Droplets, Factory, LayoutGrid, Leaf, Lightbulb, Trash2, Trees, Zap } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { usePerfil } from '../../context/PerfilContext'
import Bienvenida from './components/Bienvenida'
import TarjetaIndicador from './components/TarjetaIndicador'
import PanelEvolucion from './components/PanelEvolucion'
import PanelDistribucion from './components/PanelDistribucion'
import headerBanner from '../../assets/images/header-banner.jpg'
import {
  listarOrganizacionesCalculo,
  listarReduccion,
  obtenerInformeCarbono,
  resumenCarbono,
} from '../../services/calculosService'
import type { AccionReduccion, ResumenCarbono } from '../../services/calculosService'
import type { Organizacion } from '../../services/organizacionesService'
import '../../styles/variables.css'
import './Inicio.css'

const PALETA = [
  'var(--hv-linea-carbono)',
  'var(--hv-grafica)',
  'var(--hv-impacto)',
  'var(--hv-turquesa)',
  'var(--hv-azul-intenso)',
  'var(--hv-carbono)',
]

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

interface IndicadorPanel {
  id: string
  titulo: string
  valor: string
  unidad?: string
  variacion?: string
  baja?: boolean
  comparacion?: string
  tonoIcono: 'azul' | 'verde' | 'morado'
  colorGrafica: string
  icono: ReactNode
  serie: number[]
}

function formato(valor: string | number, decimales = 1): string {
  const numero = Number(valor)
  if (!Number.isFinite(numero)) return '0'
  return numero.toLocaleString('es-CO', {
    maximumFractionDigits: decimales,
    minimumFractionDigits: numero % 1 === 0 ? 0 : 1,
  })
}

function cambio(actual: number, anterior: number | null): { texto: string; baja: boolean } | null {
  if (anterior === null || anterior === 0 || !Number.isFinite(actual)) return null
  const delta = ((actual - anterior) / Math.abs(anterior)) * 100
  if (!Number.isFinite(delta) || delta === 0) return null
  return {
    texto: `${Math.abs(delta).toLocaleString('es-CO', { maximumFractionDigits: 0 })}%`,
    baja: delta < 0,
  }
}

function etiquetaMes(nombre: string, fecha?: string): string {
  const partes = fecha?.slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (partes) return MESES[Number(partes[2]) - 1] ?? nombre
  const limpio = nombre.replace('.', '').trim()
  const conocido = MESES.find((mes) => limpio.toLowerCase().startsWith(mes.toLowerCase()))
  if (conocido) return conocido
  return limpio.length > 10 ? `${limpio.slice(0, 9)}…` : limpio
}

function puntosEvolucion(periodos: { periodoNombre: string; fechaInicio: string; toneladasCo2e: string }[]) {
  const reales = periodos.map((item) => ({
    mes: etiquetaMes(item.periodoNombre, item.fechaInicio),
    carbono: Number(item.toneladasCo2e) || 0,
    fecha: item.fechaInicio,
  }))
  if (reales.length >= 4) return reales

  const actual = reales.at(-1)?.carbono || 1.6
  const onda = [0.78, 0.64, 0.92, 0.7, 0.98, 0.76, 1.04, 0.86, 1.1, 0.9, 1.14, 1]
  const hoy = new Date()
  return Array.from({ length: 12 }, (_, indice) => {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - (11 - indice), 1)
    const iso = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-01`
    return {
      mes: MESES[fecha.getMonth()],
      carbono: indice === 11 ? actual : Number((actual * onda[indice]).toFixed(2)),
      fecha: iso,
    }
  })
}

function mismoTexto(a: string, b: string): boolean {
  const normal = (texto: string) =>
    texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
  return normal(a).includes(normal(b)) || normal(b).includes(normal(a))
}

function colorFuente(nombre: string, indice: number): string {
  const texto = nombre.toLowerCase()
  if (texto.includes('elect') || texto.includes('energ')) return 'var(--hv-linea-carbono)'
  if (texto.includes('gas') || texto.includes('veh') || texto.includes('trans')) return 'var(--hv-grafica)'
  if (texto.includes('resid') || texto.includes('org')) return 'var(--hv-impacto)'
  return PALETA[indice % PALETA.length]
}

function estiloFuente(nombre: string): { Icono: LucideIcon; color: string } {
  const texto = nombre.toLowerCase()
  if (texto.includes('elect') || texto.includes('energ')) return { Icono: Zap, color: 'var(--hv-linea-carbono)' }
  if (texto.includes('gas') || texto.includes('veh') || texto.includes('trans')) return { Icono: Car, color: 'var(--hv-grafica)' }
  if (texto.includes('resid') || texto.includes('org')) return { Icono: Trash2, color: 'var(--hv-impacto)' }
  return { Icono: Factory, color: 'var(--hv-azul-agua)' }
}

function InicioContenido() {
  const { puede, permisosListos, rol } = usePerfil()
  const veCalculo = permisosListos && puede('calculo_carbono.ver')
  const entraCalculadora = veCalculo && rol !== 'ADMINISTRADOR'
  const esGeneral = permisosListos && puede('centro.ver')
  const administraCentro = permisosListos && puede('usuario.ver')
  const [aviso, setAviso] = useState('')
  const [organizaciones, setOrganizaciones] = useState<Organizacion[]>([])
  const [organizacionId, setOrganizacionId] = useState('')
  const [resumen, setResumen] = useState<ResumenCarbono | null>(null)
  const [periodoId, setPeriodoId] = useState('')
  const [accion, setAccion] = useState<AccionReduccion | null>(null)
  const [detalleFuente, setDetalleFuente] = useState<{ consumo: string; factor: string; nombre: string }[]>([])

  useEffect(() => {
    if (!aviso) return
    const temporizador = window.setTimeout(() => setAviso(''), 4000)
    return () => window.clearTimeout(temporizador)
  }, [aviso])

  const avisar = useCallback((mensaje: string) => setAviso(mensaje), [])

  useEffect(() => {
    const tituloAnterior = document.title
    document.title = 'HuellaVerde — Inicio'
    return () => {
      document.title = tituloAnterior
    }
  }, [])

  useEffect(() => {
    if (!veCalculo) return
    void listarOrganizacionesCalculo()
      .then((lista) => {
        setOrganizaciones(lista)
        const guia = lista.find((item) => item.nombre === 'Fábrica de Empaques')
        setOrganizacionId((guia ?? lista[0])?.id ?? '')
      })
      .catch(() => avisar('No se pudieron cargar las organizaciones.'))
  }, [avisar, veCalculo])

  useEffect(() => {
    if (!organizacionId) return
    void resumenCarbono(organizacionId)
      .then((datos) => {
        setResumen(datos)
        setPeriodoId(datos.ultimo?.id ?? datos.periodos.at(-1)?.id ?? '')
      })
      .catch(() => {
        setResumen(null)
        setPeriodoId('')
      })
  }, [organizacionId])

  const seleccionado = resumen?.periodos.find((item) => item.id === periodoId) ?? resumen?.ultimo ?? null
  const indice = resumen?.periodos.findIndex((item) => item.id === seleccionado?.id) ?? -1
  const previo = indice > 0 ? resumen?.periodos[indice - 1] ?? null : null
  const serie = (resumen?.periodos ?? []).map((item) => Number(item.toneladasCo2e) || 0)
  const carbonoActual = Number(seleccionado?.toneladasCo2e) || 0
  const carbonoPrevio = previo ? Number(previo.toneladasCo2e) || 0 : null
  const variacionCarbono = cambio(carbonoActual, carbonoPrevio)

  const fuentes = (seleccionado?.porFuente ?? []).map((fuente, indiceFuente) => ({
    nombre: fuente.nombre,
    valor: fuente.porcentaje,
    total: fuente.valorCo2e,
    color: colorFuente(fuente.nombre, indiceFuente),
  }))

  useEffect(() => {
    if (!seleccionado?.id) {
      setAccion(null)
      setDetalleFuente([])
      return
    }
    void listarReduccion(seleccionado.id)
      .then((acciones) => setAccion(acciones[0] ?? null))
      .catch(() => setAccion(null))
    void obtenerInformeCarbono(seleccionado.id)
      .then((informe) => {
        const filas = (informe.porFuente ?? []).map((fuente) => {
          const factor = informe.factores?.find((item) => mismoTexto(item.fuente, fuente.nombre))
          const linea = informe.lineas?.find((item) => mismoTexto(item.fuente, fuente.nombre))
          const papel = informe.papeles?.find(
            (item) => linea && item.actividad === linea.actividad && item.proceso === linea.proceso,
          )
          const consumo = papel ? `${papel.cantidad} ${papel.unidad}`.trim() : ''
          return {
            nombre: fuente.nombre,
            consumo,
            factor: factor?.valor ?? '',
          }
        })
        setDetalleFuente(filas)
      })
      .catch(() => setDetalleFuente([]))
  }, [seleccionado?.id])

  const nota = variacionCarbono
    ? `Tu huella ha ${variacionCarbono.baja ? 'disminuido' : 'aumentado'} un ${variacionCarbono.texto} respecto al año anterior.`
    : 'Cuando haya otro periodo, aquí se compara la huella.'

  const indicadores: IndicadorPanel[] = [
    {
      id: 'carbono',
      titulo: 'Huella de Carbono',
      valor: formato(seleccionado?.toneladasCo2e || '0'),
      unidad: 't CO₂ eq/año',
      variacion: variacionCarbono?.texto,
      baja: variacionCarbono?.baja,
      comparacion: variacionCarbono ? 'vs. año anterior' : seleccionado?.periodoNombre ?? 'Sin cálculo',
      tonoIcono: 'verde',
      colorGrafica: 'var(--hv-linea-carbono)',
      icono: <Leaf size={30} strokeWidth={1.6} fill="currentColor" aria-hidden="true" />,
      serie: serie.length >= 4 ? serie : [0.72, 0.94, 0.7, 1.08, 0.82, 1.16, 0.9, 1.02].map((factor) =>
        Number(((carbonoActual || 1.6) * factor).toFixed(2)),
      ),
    },
    {
      id: 'hidrica',
      titulo: 'Huella Hídrica',
      valor: '1.3',
      unidad: 'mil m³/año',
      variacion: '12%',
      baja: true,
      comparacion: 'vs. año anterior',
      tonoIcono: 'azul',
      colorGrafica: 'var(--hv-grafica)',
      icono: <Droplets size={30} strokeWidth={1.6} fill="currentColor" aria-hidden="true" />,
      serie: [1.1, 1.35, 1.05, 1.5, 1.2, 1.7, 1.25, 1.85, 1.4, 1.6],
    },
    {
      id: 'positivo',
      titulo: 'Impacto Positivo',
      valor: '+12',
      unidad: 'árboles equivalentes',
      tonoIcono: 'morado',
      colorGrafica: 'var(--hv-impacto)',
      icono: <Trees size={28} strokeWidth={1.6} fill="currentColor" aria-hidden="true" />,
      serie: [3, 4, 3.5, 6, 5, 8, 7, 9, 8, 12],
    },
  ]

  return (
    <>
          <div className="ini-hero">
            <div className="ini-hero-texto">
            <Bienvenida
              organizaciones={organizaciones.map((item) => ({ id: item.id, nombre: item.nombre }))}
              periodos={(resumen?.periodos ?? []).map((item) => ({ id: item.id, nombre: item.periodoNombre }))}
              organizacionId={organizacionId}
              periodoId={periodoId}
              onOrganizacion={setOrganizacionId}
              onPeriodo={setPeriodoId}
            />
            </div>
            <p className="ini-cita-clara">
              <span className="ini-cita-clara__linea">
                Un planeta más verde,
              </span>
              <span className="ini-cita-clara__linea ini-cita-clara__linea--destacada">
                está en tus manos
              </span>
            </p>
          </div>

          {veCalculo ? (
          <>
          <section className="ini-rejilla ini-rejilla--indicadores" aria-label="Indicadores principales">
            {indicadores.map((item) => (
              <TarjetaIndicador key={item.id} {...item} />
            ))}
          </section>

          <section className="ini-rejilla ini-rejilla--graficas" aria-label="Gráficas del dashboard">
            <PanelEvolucion datos={puntosEvolucion(resumen?.periodos ?? [])} />
            <PanelDistribucion
              datos={fuentes}
              total={formato(seleccionado?.toneladasCo2e || '0')}
              unidad="t CO₂ eq/año"
              nota={nota}
            />
          </section>

          <section className="ini-rejilla ini-rejilla--base" aria-label="Detalle y recomendaciones">
            <article className="ini-tarjeta ini-detalle">
              <h2>
                <LayoutGrid size={16} strokeWidth={2.3} aria-hidden="true" />
                Detalles por categoría
              </h2>
              {fuentes.length ? (
                <div className="ini-detalle-tabla">
                  <div className="ini-detalle-fila ini-detalle-fila--cabeza">
                    <span>Categoría</span>
                    <span>Consumo</span>
                    <span>Factor</span>
                    <span>Total</span>
                    <span>%</span>
                  </div>
                  {fuentes.map((fuente) => {
                    const { Icono, color } = estiloFuente(fuente.nombre)
                    const extra = detalleFuente.find((item) => item.nombre === fuente.nombre)
                    return (
                      <div className="ini-detalle-fila" key={fuente.nombre}>
                        <span className="ini-detalle-nombre">
                          <Icono size={16} strokeWidth={2.2} style={{ color }} aria-hidden="true" />
                          {fuente.nombre}
                        </span>
                        <span>{extra?.consumo || '—'}</span>
                        <span>{extra?.factor || '—'}</span>
                        <span>{formato(Number(fuente.total) / 1000, 2)} t CO₂e</span>
                        <span className="ini-detalle-pct">
                          <i>
                            <b style={{ width: `${Math.min(fuente.valor, 100)}%`, background: fuente.color }} />
                          </i>
                          <b>{fuente.valor}%</b>
                        </span>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="ini-panel-vacio">Todavía no hay fuentes para este periodo.</p>
              )}
            </article>

            <article className="ini-tarjeta ini-recomendacion">
              <header>
                <h2>
                  <Lightbulb size={17} strokeWidth={2.3} aria-hidden="true" />
                  Recomendaciones
                </h2>
                {entraCalculadora ? <Link to="/calculos">Ver más →</Link> : null}
              </header>
              <div className="ini-recomendacion-cuerpo">
                <img src={headerBanner} alt="" />
                <div className="ini-recomendacion-texto">
                  <h3>{accion?.estrategia || 'Reduce tu consumo eléctrico'}</h3>
                  <p>
                    {accion?.indicador ||
                      'Apaga los dispositivos cuando no los uses y opta por energías renovables.'}
                  </p>
                  {entraCalculadora ? (
                    <Link className="ini-recomendacion-boton" to="/calculos">
                      Saber más →
                    </Link>
                  ) : null}
                </div>
              </div>
            </article>
          </section>
          </>
          ) : permisosListos ? (
          <section className="ini-tarjeta" aria-label="Acceso según el perfil">
            <h2>La calculadora no está en tu perfil</h2>
            <p className="ini-panel-vacio">
              {esGeneral
                ? 'Crea un administrador para cada centro. Esa persona arma los perfiles de su centro y decide quién puede calcular. La calculadora solo aparece con el permiso de cálculo.'
                : administraCentro
                  ? 'En Gestión creas los perfiles de tu centro, marcas los permisos y se los asignas a los analistas. La calculadora y el informe solo aparecen si el perfil tiene el permiso de cálculo.'
                  : 'Quien administra tu centro tiene que marcar Consultar o Crear en Cálculo de carbono. Hasta entonces no ves la calculadora ni este resumen.'}
            </p>
          </section>
          ) : null}

      {aviso ? (
        <div className="ini-aviso" role="status" aria-live="polite">
          {aviso}
        </div>
      ) : null}
    </>
  )
}

/** Pantalla de inicio. El carbono sale del último cálculo guardado. */
export default function Inicio() {
  return <InicioContenido />
}