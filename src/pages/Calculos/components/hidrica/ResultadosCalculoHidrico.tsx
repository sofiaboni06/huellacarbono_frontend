import {
  Check,
  CloudRain,
  Droplets,
  Leaf,
  Package,
  Waves,
} from 'lucide-react'
import type { ReactNode } from 'react'
import type { RegistroDatoHidrico } from '../../../../types/hidricos'
import type { CalculoHidrico, ResultadoHidricoLinea } from '../../../../types/hidricosCalculo'
import { formatearVolumen } from '../../../../services/hidricosService'
import waterdrop from '../../../../assets/images/waterdrop.png'
import earthGlobe from '../../../../assets/images/earth-globe.jpg'
import ldHoja from '../../../../assets/images/ld-hoja.png'
import './hidrica.css'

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

type CodigoComponente = 'VERDE' | 'AZUL' | 'GRIS' | 'TOTAL' | 'OTRO'

function codigoDe(linea: ResultadoHidricoLinea): CodigoComponente {
  const codigo = (linea.componenteCodigo ?? '').toUpperCase()
  if (codigo === 'VERDE' || codigo === 'AZUL' || codigo === 'GRIS' || codigo === 'TOTAL') {
    return codigo
  }
  return 'OTRO'
}

function etiquetaModalidad(modalidad: string) {
  if (modalidad === 'DIRECTO') return 'Directo'
  if (modalidad === 'INDIRECTO') return 'Indirecto'
  return modalidad
}

function tituloLinea(linea: ResultadoHidricoLinea, registro?: RegistroDatoHidrico) {
  if (registro?.tipo === 'verde') return `Agua verde · Cultivo ${registro.cultivo}`
  if (registro?.tipo === 'azul') return `Agua azul · ${registro.actividad}`
  if (registro?.tipo === 'gris') return `Agua gris · ${registro.contaminante}`
  if (registro?.tipo === 'producto') return `Producto · ${registro.producto}`
  if (linea.productoNombre) return `Producto · ${linea.productoNombre}`
  const codigo = codigoDe(linea)
  if (codigo === 'VERDE') return `Agua verde${linea.actividadNombre ? ` · ${linea.actividadNombre}` : ''}`
  if (codigo === 'AZUL') return `Agua azul${linea.actividadNombre ? ` · ${linea.actividadNombre}` : ''}`
  if (codigo === 'GRIS') return `Agua gris${linea.actividadNombre ? ` · ${linea.actividadNombre}` : ''}`
  return linea.componenteNombre ?? 'Resultado hídrico'
}

function explicacionComponente(codigo: CodigoComponente, modalidad: string) {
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

function emparejarRegistros(
  lineas: ResultadoHidricoLinea[],
  registros: RegistroDatoHidrico[],
): Map<string, RegistroDatoHidrico> {
  const cola = {
    verde: registros.filter((r) => r.tipo === 'verde'),
    azul: registros.filter((r) => r.tipo === 'azul'),
    gris: registros.filter((r) => r.tipo === 'gris'),
    producto: registros.filter((r) => r.tipo === 'producto'),
  }
  const mapa = new Map<string, RegistroDatoHidrico>()
  for (const linea of lineas) {
    const codigo = codigoDe(linea)
    let tipo: keyof typeof cola | null = null
    if (linea.modalidad === 'INDIRECTO' || codigo === 'TOTAL') tipo = 'producto'
    else if (codigo === 'VERDE') tipo = 'verde'
    else if (codigo === 'AZUL') tipo = 'azul'
    else if (codigo === 'GRIS') tipo = 'gris'
    if (!tipo) continue
    const siguiente = cola[tipo].shift()
    if (siguiente) mapa.set(linea.id, siguiente)
  }
  return mapa
}

function numeroSeguro(valor: string | null | undefined) {
  const n = Number(valor)
  return Number.isFinite(n) ? n : 0
}

function fechaLegible(iso: string | null | undefined) {
  if (!iso) return null
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return null
  return fecha.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
}

function mensajeMotivacional(total: number) {
  if (total <= 0) {
    return 'Aún no hay volumen calculado. Revisa los registros capturados.'
  }
  if (total < 1000) {
    return 'Tu huella es moderada. Con pequeños ajustes de riego y vertidos puedes bajarla más.'
  }
  return '¡Tu huella es considerable! Con pequeñas acciones puedes reducirla significativamente.'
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
  const unidad = resultado.unidadResultadoSimbolo ?? 'm³'
  const emparejados = emparejarRegistros(resultado.resultados, registros)
  const total = numeroSeguro(resultado.totalHuella)
  const verde = numeroSeguro(resultado.totalVerde)
  const azul = numeroSeguro(resultado.totalAzul)
  const gris = numeroSeguro(resultado.totalGris)
  const fisico = numeroSeguro(resultado.totalConsumoFisico)
  const indirecto = numeroSeguro(resultado.totalIndirecto)
  const maxBarra = Math.max(total, fisico, verde, azul, gris, indirecto, 1)
  const fecha = fechaLegible(resultado.fechaCalculo)

  const contexto = [
    { etiqueta: 'Organización', valor: organizacionNombre || resultado.organizacionNombre || '—' },
    { etiqueta: 'Sede', valor: sedeNombre || resultado.sedeNombre || 'Organización completa' },
    { etiqueta: 'Periodo', valor: periodoNombre || resultado.periodoNombre || '—' },
    { etiqueta: 'Actividad del proceso', valor: actividadNombre || '—' },
    {
      etiqueta: 'Metodología',
      valor: `${metodologiaNombre || resultado.metodologiaNombre || '—'}${
        numeroVersion || resultado.numeroVersion
          ? ` · v${numeroVersion || resultado.numeroVersion}`
          : ''
      }`,
    },
    { etiqueta: 'Motor', valor: resultado.versionMotor || '—' },
  ]

  const kpis: {
    id: string
    etiqueta: string
    valor: string | null
    extra?: string | null
    clase: string
    icono: ReactNode
  }[] = [
    {
      id: 'fisico',
      etiqueta: 'Consumo físico',
      valor: resultado.totalConsumoFisico,
      clase: 'hidrica-kpi--neutro',
      icono: <Droplets size={18} strokeWidth={2.2} />,
    },
    {
      id: 'verde',
      etiqueta: 'Huella verde',
      valor: resultado.totalVerde,
      extra:
        resultado.porcentajeVerde != null ? `${resultado.porcentajeVerde}% del consumo físico` : null,
      clase: 'hidrica-kpi--verde',
      icono: <Leaf size={18} strokeWidth={2.2} />,
    },
    {
      id: 'azul',
      etiqueta: 'Huella azul',
      valor: resultado.totalAzul,
      extra:
        resultado.porcentajeAzul != null ? `${resultado.porcentajeAzul}% del consumo físico` : null,
      clase: 'hidrica-kpi--azul',
      icono: <CloudRain size={18} strokeWidth={2.2} />,
    },
    {
      id: 'gris',
      etiqueta: 'Huella gris',
      valor: resultado.totalGris,
      clase: 'hidrica-kpi--gris',
      icono: <Waves size={18} strokeWidth={2.2} />,
    },
    {
      id: 'indirecto',
      etiqueta: 'Indirecto',
      valor: resultado.totalIndirecto,
      clase: 'hidrica-kpi--producto',
      icono: <Package size={18} strokeWidth={2.2} />,
    },
  ]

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
        <header className="hidrica-board__cabecera">
          <div>
            <h2>Resultado de tu cálculo</h2>
            <p>Tu huella hídrica en detalle</p>
          </div>
          {fecha ? (
            <p className="hidrica-board__fecha">Cálculo realizado: {fecha}</p>
          ) : null}
        </header>

        <div className="hidrica-board__hero">
          <article className="hidrica-board__total">
            <span className="hidrica-board__total-icono" aria-hidden="true">
              <Leaf size={22} strokeWidth={2.3} />
            </span>
            <div>
              <p className="hidrica-board__total-etiqueta">Huella hídrica</p>
              <p className="hidrica-board__total-valor">
                {formatearVolumen(resultado.totalHuella, unidad)}
              </p>
              <p className="hidrica-board__total-ayuda">
                Consumo físico (verde + azul) + gris + indirecto · Water Footprint Network
              </p>
            </div>
          </article>

          <article className="hidrica-board__motivacion">
            <div>
              <span className="hidrica-board__motivacion-icono" aria-hidden="true">
                <Check size={18} strokeWidth={2.6} />
              </span>
              <p>{mensajeMotivacional(total)}</p>
            </div>
            <img src={ldHoja} alt="" />
          </article>
        </div>

        <div className="hidrica-board__contexto" aria-label="Alcance del cálculo">
          {contexto.map((item) => (
            <div key={item.etiqueta}>
              <span>{item.etiqueta}</span>
              <strong>{item.valor}</strong>
            </div>
          ))}
        </div>

        <div className="hidrica-board__kpis" aria-label="Totales por componente">
          {kpis.map((kpi) => (
            <article key={kpi.id} className={`hidrica-kpi ${kpi.clase}`}>
              <div className="hidrica-kpi__top">
                <span className="hidrica-kpi__icono" aria-hidden="true">
                  {kpi.icono}
                </span>
                <p className="hidrica-kpi__etiqueta">{kpi.etiqueta}</p>
              </div>
              <p className="hidrica-kpi__valor">{formatearVolumen(kpi.valor, unidad)}</p>
              {kpi.extra ? <p className="hidrica-kpi__extra">{kpi.extra}</p> : null}
            </article>
          ))}
        </div>

        <div className="hidrica-resultados__detalle">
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
                const codigo = codigoDe(linea)
                const detalles = registro ? detallesRegistro(registro) : []
                return (
                  <li
                    key={linea.id}
                    className={`hidrica-resultado-linea hidrica-resultado-linea--${codigo.toLowerCase()}`}
                  >
                    <header className="hidrica-resultado-linea__cabecera">
                      <div>
                        <div className="hidrica-resultado-linea__chips">
                          <span
                            className={`hidrica-tipo hidrica-tipo--${codigo === 'TOTAL' ? 'producto' : codigo.toLowerCase()}`}
                          >
                            {codigo === 'TOTAL'
                              ? 'Producto'
                              : codigo.charAt(0) + codigo.slice(1).toLowerCase()}
                          </span>
                          <span className="hidrica-resultado-linea__modalidad">
                            {etiquetaModalidad(linea.modalidad)}
                          </span>
                        </div>
                        <h4>{tituloLinea(linea, registro)}</h4>
                        <p>{explicacionComponente(codigo, linea.modalidad)}</p>
                      </div>
                      <p className="hidrica-resultado-linea__valor">
                        {formatearVolumen(linea.valor, linea.unidadSimbolo ?? unidad)}
                      </p>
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
                <div className="hidrica-board__barra-meta">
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
