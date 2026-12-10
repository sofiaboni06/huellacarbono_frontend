import { useState } from 'react'
import {
  BarChart3,
  Calculator,
  CircleAlert,
  CloudRain,
  Droplets,
  LayoutDashboard,
  Leaf,
  Package,
  Waves,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { RegistroDatoHidrico } from '../../../../types/hidricos'
import type { CalculoHidrico, ResultadoHidricoLinea } from '../../../../types/hidricosCalculo'
import { formatearVolumen } from '../../../../services/hidricosService'
import {
  codigoComponente,
  emparejarRegistrosHidricos,
  nombreComponente,
  numeroSeguro,
  tituloLineaHidrica,
} from '../../informeHidrico'
import waterdrop from '../../../../assets/images/waterdrop.png'
import earthGlobe from '../../../../assets/images/earth-globe.jpg'
import ResultadosHidricos from './ResultadosHidricos'
import DesgloseHidrico from './DesgloseHidrico'
import TrazabilidadHidrica from './TrazabilidadHidrica'
import EstadoResultadoHidrico from './EstadoResultadoHidrico'
import './hidrica.css'
import './resultadosHidricos.css'

interface Props {
  resultado: CalculoHidrico
  registros: RegistroDatoHidrico[]
  organizacionNombre?: string
  sedeNombre?: string
  periodoNombre?: string
  actividadNombre?: string
  metodologiaNombre?: string
  numeroVersion?: string
}

type Pestana = 'resumen' | 'desglose' | 'trazabilidad' | 'estado'

const PESTANAS: { id: Pestana; etiqueta: string; icono: LucideIcon }[] = [
  { id: 'resumen', etiqueta: 'Resumen', icono: LayoutDashboard },
  { id: 'desglose', etiqueta: 'Desglose', icono: BarChart3 },
  { id: 'trazabilidad', etiqueta: 'Trazabilidad', icono: Calculator },
  { id: 'estado', etiqueta: 'Estado', icono: CircleAlert },
]

const ICONOS_LINEA: Record<string, LucideIcon> = {
  VERDE: Leaf,
  AZUL: CloudRain,
  GRIS: Waves,
  TOTAL: Package,
  OTRO: Droplets,
}

function explicacionComponente(codigo: ReturnType<typeof codigoComponente>, modalidad: string) {
  if (modalidad === 'INDIRECTO' || codigo === 'TOTAL') {
    return 'Huella hídrica embebida en un producto comprado (indirecta), según factor del catálogo.'
  }
  if (codigo === 'VERDE') return 'Agua de lluvia evapotranspirada por el cultivo durante el ciclo (no es riego).'
  if (codigo === 'AZUL') return 'Agua superficial o subterránea consumida: captación menos retornos válidos.'
  if (codigo === 'GRIS') {
    return 'Volumen de agua necesario para asimilar la carga contaminante hasta el criterio del receptor.'
  }
  return 'Línea de resultado del motor hídrico.'
}

function detallesRegistro(registro: RegistroDatoHidrico): { etiqueta: string; valor: string }[] {
  if (registro.tipo === 'verde') {
    return [
      { etiqueta: 'Cultivo', valor: registro.cultivo },
      { etiqueta: 'Área', valor: `${registro.areaCultivada} ${registro.unidadArea}` },
      { etiqueta: 'ET0', valor: String(registro.et0) },
      { etiqueta: 'Kc', valor: String(registro.kc) },
      { etiqueta: 'Precipitación efectiva', valor: `${registro.precipitacionEfectiva} mm` },
      { etiqueta: 'ET verde', valor: `${registro.evapotranspiracionVerde} mm` },
      { etiqueta: 'Ciclo productivo', valor: registro.cicloProductivo },
    ]
  }
  if (registro.tipo === 'azul') {
    return [
      { etiqueta: 'Actividad', valor: registro.actividad },
      { etiqueta: 'Origen del agua', valor: registro.origenAgua },
      { etiqueta: 'Volumen captado', valor: `${registro.volumenCaptado} ${registro.unidadVolumen}` },
      { etiqueta: 'Retornado', valor: `${registro.volumenRetornado} ${registro.unidadVolumen}` },
      { etiqueta: 'Cuenca', valor: registro.cuencaOrigen },
      { etiqueta: 'Fecha', valor: registro.fecha },
    ]
  }
  if (registro.tipo === 'gris') {
    return [
      { etiqueta: 'Actividad', valor: registro.actividad },
      { etiqueta: 'Cuerpo receptor', valor: registro.cuerpoReceptor },
      { etiqueta: 'Volumen vertido', valor: `${registro.volumenVertimiento} ${registro.unidadVolumen}` },
      { etiqueta: 'Contaminante', valor: registro.contaminante },
      { etiqueta: 'Ceff', valor: `${registro.concentracion} ${registro.unidadConcentracion}` },
      { etiqueta: 'Cnat', valor: `${registro.concentracionNatural} ${registro.unidadConcentracion}` },
      { etiqueta: 'Cmax', valor: `${registro.criterioCalidadAmbiental} ${registro.unidadConcentracion}` },
    ]
  }
  return [
    { etiqueta: 'Producto', valor: registro.producto },
    { etiqueta: 'Cantidad', valor: `${registro.cantidad} ${registro.unidad}` },
    {
      etiqueta: 'Factor',
      valor: registro.factor
        ? `${registro.factor.valor} ${registro.factor.unidadSalida}/${registro.factor.unidadEntrada}`
        : 'Sin factor',
    },
  ]
}

function etiquetaModalidad(modalidad: string) {
  if (modalidad === 'DIRECTO') return 'Directo'
  if (modalidad === 'INDIRECTO') return 'Indirecto'
  return modalidad
}

function tituloLinea(linea: ResultadoHidricoLinea, registro?: RegistroDatoHidrico) {
  return tituloLineaHidrica(linea, registro)
}

export default function ResultadosCalculoHidrico({
  resultado,
  registros,
  organizacionNombre,
  sedeNombre,
  periodoNombre,
  actividadNombre,
  metodologiaNombre,
  numeroVersion,
}: Props) {
  const [pestana, setPestana] = useState<Pestana>('resumen')
  const unidad = resultado.unidadResultadoSimbolo ?? 'm³'
  const emparejados = emparejarRegistrosHidricos(resultado.resultados, registros)
  const total = numeroSeguro(resultado.totalHuella)
  const verde = numeroSeguro(resultado.totalVerde)
  const azul = numeroSeguro(resultado.totalAzul)
  const gris = numeroSeguro(resultado.totalGris)
  const fisico = numeroSeguro(resultado.totalConsumoFisico)
  const indirecto = numeroSeguro(resultado.totalIndirecto)
  const maxBarra = Math.max(total, fisico, verde, azul, gris, indirecto, 1)

  const resumenBarras = [
    { id: 'total', etiqueta: 'Huella hídrica', valor: total, clase: 'total' },
    { id: 'verde', etiqueta: 'Huella verde', valor: verde, clase: 'verde' },
    { id: 'azul', etiqueta: 'Huella azul', valor: azul, clase: 'azul' },
    { id: 'gris', etiqueta: 'Huella gris', valor: gris, clase: 'gris' },
    { id: 'indirecto', etiqueta: 'Indirecto', valor: indirecto, clase: 'producto' },
  ]

  return (
    <section className="hidrica-board" aria-label="Resultados del cálculo hídrico">
      <div className="hidrica-board__principal">
        <ResultadosHidricos
          resultado={resultado}
          registros={registros}
          organizacionNombre={organizacionNombre}
          sedeNombre={sedeNombre}
          periodoNombre={periodoNombre}
          actividadNombre={actividadNombre}
          metodologiaNombre={metodologiaNombre}
          numeroVersion={numeroVersion}
        />

        <nav className="hidrica-resultados-tabs" aria-label="Vistas del resultado">
          {PESTANAS.map((item) => {
            const Icono = item.icono
            return (
              <button
                key={item.id}
                type="button"
                className={`hidrica-resultados-tab${pestana === item.id ? ' activa' : ''}`}
                aria-pressed={pestana === item.id}
                onClick={() => setPestana(item.id)}
              >
                <Icono size={15} strokeWidth={2.2} aria-hidden="true" />
                {item.etiqueta}
              </button>
            )
          })}
        </nav>

        {pestana === 'resumen' ? (
          <div className="hidrica-resultados__detalle" role="tabpanel" aria-label="Resumen">
            <div className="hidrica-resultados__detalle-cabecera">
              <h3>Detalle por registro calculado</h3>
              <p>
                Cada línea muestra de dónde sale el número: cultivo, captación, vertido o producto.
              </p>
            </div>

            {resultado.resultados.length === 0 ? (
              <div className="hidrica-vacio" role="status">
                El cálculo no devolvió líneas de detalle.
              </div>
            ) : (
              <ul className="hidrica-resultados__lista">
                {resultado.resultados.map((linea) => {
                  const registro = emparejados.get(linea.id)
                  const codigo = codigoComponente(linea)
                  const detalles = registro ? detallesRegistro(registro) : []
                  const IconoLinea = ICONOS_LINEA[codigo] ?? Droplets
                  return (
                    <li
                      key={linea.id}
                      className={`hidrica-resultado-linea hidrica-resultado-linea--${codigo.toLowerCase()}`}
                    >
                      <header className="hidrica-resultado-linea__cabecera">
                        <span className="hidrica-resultado-linea__icono" aria-hidden="true">
                          <IconoLinea size={20} strokeWidth={2.1} />
                        </span>
                        <div className="hidrica-resultado-linea__texto">
                          <div className="hidrica-resultado-linea__chips">
                            <span
                              className={`hidrica-tipo hidrica-tipo--${codigo === 'TOTAL' ? 'producto' : codigo.toLowerCase()}`}
                            >
                              {codigo === 'TOTAL' ? 'Producto' : nombreComponente(codigo)}
                            </span>
                            <span className="hidrica-resultado-linea__modalidad">
                              {etiquetaModalidad(linea.modalidad)}
                            </span>
                          </div>
                          <h4>{tituloLinea(linea, registro)}</h4>
                          <p>{explicacionComponente(codigo, linea.modalidad)}</p>
                        </div>
                        <div className="hidrica-resultado-linea__valor-bloque">
                          <span>Resultado</span>
                          <p className="hidrica-resultado-linea__valor">
                            {formatearVolumen(linea.valor, linea.unidadSimbolo ?? unidad)}
                          </p>
                        </div>
                      </header>

                      {detalles.length > 0 ? (
                        <dl className="hidrica-resultado-linea__grid">
                          {detalles.map((item) => (
                            <div key={item.etiqueta}>
                              <dt>{item.etiqueta}</dt>
                              <dd>{item.valor}</dd>
                            </div>
                          ))}
                        </dl>
                      ) : null}

                      <div className="hidrica-resultado-linea__meta">
                        {linea.actividadNombre ? (
                          <p>
                            <strong>Actividad del proceso:</strong> {linea.actividadNombre}
                          </p>
                        ) : null}
                        {linea.formula ? (
                          <p>
                            <strong>Fórmula aplicada:</strong> {linea.formula}
                          </p>
                        ) : null}
                        {linea.fuenteMetodologica ? (
                          <p>
                            <strong>Fuente:</strong> {linea.fuenteMetodologica}
                          </p>
                        ) : null}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        ) : null}

        {pestana === 'desglose' ? (
          <div className="hidrica-resultados__detalle" role="tabpanel" aria-label="Desglose">
            <div className="hidrica-resultados__detalle-cabecera">
              <h3>Desglose del resultado</h3>
              <p>
                Resultados por componente, actividad, fuente de abastecimiento, producto y
                modalidad directa o indirecta.
              </p>
            </div>
            <DesgloseHidrico resultado={resultado} registros={registros} />
          </div>
        ) : null}

        {pestana === 'trazabilidad' ? (
          <div className="hidrica-resultados__detalle" role="tabpanel" aria-label="Trazabilidad">
            <TrazabilidadHidrica
              resultado={resultado}
              registros={registros}
              contexto={{
                organizacionNombre,
                sedeNombre,
                periodoNombre,
                actividadNombre,
                metodologiaNombre,
                numeroVersion,
              }}
            />
          </div>
        ) : null}

        {pestana === 'estado' ? (
          <div className="hidrica-resultados__detalle" role="tabpanel" aria-label="Estado">
            <EstadoResultadoHidrico resultado={resultado} registros={registros} />
          </div>
        ) : null}
      </div>

      <aside className="hidrica-board__lado">
        <div className="hidrica-board__visual">
          <img className="hidrica-board__visual-agua" src={waterdrop} alt="" />
          <img className="hidrica-board__visual-tierra" src={earthGlobe} alt="" />
        </div>
        <p className="hidrica-board__lema">
          Pequeñas acciones,
          <br />
          grandes cambios.
        </p>

        <div className="hidrica-board__resumen">
          <h3>Resumen de huellas</h3>
          <ul>
            {resumenBarras.map((item) => (
              <li key={item.id}>
                <div className={`hidrica-board__barra-meta hidrica-board__barra-meta--${item.clase}`}>
                  <span>{item.etiqueta}</span>
                  <strong>{formatearVolumen(String(item.valor), unidad)}</strong>
                </div>
                <div className="hidrica-board__barra" aria-hidden="true">
                  <span
                    className={`hidrica-board__barra-fill hidrica-board__barra-fill--${item.clase}`}
                    style={{ width: `${Math.min(100, (item.valor / maxBarra) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="hidrica-board__cta">Juntos por un futuro más sostenible</p>
      </aside>
    </section>
  )
}
