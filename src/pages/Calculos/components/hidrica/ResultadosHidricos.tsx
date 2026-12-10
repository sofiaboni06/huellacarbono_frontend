import {
  Building2,
  CalendarDays,
  Check,
  CircleAlert,
  CloudRain,
  Cpu,
  Droplets,
  Factory,
  FlaskConical,
  Leaf,
  MapPin,
  Package,
  Waves,
} from 'lucide-react'
import type { ReactNode } from 'react'
import type { RegistroDatoHidrico } from '../../../../types/hidricos'
import type { CalculoHidrico } from '../../../../types/hidricosCalculo'
import { formatearVolumen } from '../../../../services/hidricosService'
import {
  evaluarEstadoHidrico,
  fechaHidrica,
  formatearNumeroHidrico,
  numeroSeguro,
} from '../../informeHidrico'
import ldHoja from '../../../../assets/images/ld-hoja.png'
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

function mensajeMotivacional(total: number) {
  if (total <= 0) {
    return 'Aún no hay volumen calculado. Revisa los registros capturados.'
  }
  if (total < 1000) {
    return 'Tu huella es moderada. Con pequeños ajustes de riego y vertidos puedes bajarla más.'
  }
  return '¡Tu huella es considerable! Con pequeñas acciones puedes reducirla significativamente.'
}

export default function ResultadosHidricos({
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
  const total = numeroSeguro(resultado.totalHuella)
  const verde = numeroSeguro(resultado.totalVerde)
  const azul = numeroSeguro(resultado.totalAzul)
  const gris = numeroSeguro(resultado.totalGris)
  const fisico = numeroSeguro(resultado.totalConsumoFisico)
  const indirecto = numeroSeguro(resultado.totalIndirecto)
  const estado = evaluarEstadoHidrico(resultado, registros)
  const IconoEstado = estado.tono === 'exito' ? Check : CircleAlert

  const contexto: { etiqueta: string; valor: string; icono: ReactNode }[] = [
    {
      etiqueta: 'Organización',
      valor: organizacionNombre || resultado.organizacionNombre || '—',
      icono: <Building2 size={16} strokeWidth={2.1} />,
    },
    {
      etiqueta: 'Sede',
      valor: sedeNombre || resultado.sedeNombre || 'Organización completa',
      icono: <MapPin size={16} strokeWidth={2.1} />,
    },
    {
      etiqueta: 'Periodo',
      valor: periodoNombre || resultado.periodoNombre || '—',
      icono: <CalendarDays size={16} strokeWidth={2.1} />,
    },
    {
      etiqueta: 'Actividad del proceso',
      valor: actividadNombre || '—',
      icono: <Factory size={16} strokeWidth={2.1} />,
    },
    {
      etiqueta: 'Metodología',
      valor: `${metodologiaNombre || resultado.metodologiaNombre || '—'}${
        numeroVersion || resultado.numeroVersion
          ? ` · v${numeroVersion || resultado.numeroVersion}`
          : ''
      }`,
      icono: <FlaskConical size={16} strokeWidth={2.1} />,
    },
    {
      etiqueta: 'Motor',
      valor: resultado.versionMotor || '—',
      icono: <Cpu size={16} strokeWidth={2.1} />,
    },
  ]

  const composicion = [
    { id: 'verde', etiqueta: 'Verde', valor: verde, clase: 'verde' },
    { id: 'azul', etiqueta: 'Azul', valor: azul, clase: 'azul' },
    { id: 'gris', etiqueta: 'Gris', valor: gris, clase: 'gris' },
    { id: 'indirecto', etiqueta: 'Indirecto', valor: indirecto, clase: 'producto' },
  ]
  const baseComposicion = Math.max(1, verde + azul + gris + indirecto)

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
      extra: total > 0 ? `${formatearNumeroHidrico((gris / total) * 100, 2)}% de la huella total` : null,
      clase: 'hidrica-kpi--gris',
      icono: <Waves size={18} strokeWidth={2.2} />,
    },
    {
      id: 'indirecto',
      etiqueta: 'Indirecto',
      valor: resultado.totalIndirecto,
      extra: total > 0 ? `${formatearNumeroHidrico((indirecto / total) * 100, 2)}% de la huella total` : null,
      clase: 'hidrica-kpi--producto',
      icono: <Package size={18} strokeWidth={2.2} />,
    },
  ]

  const maxKpi = Math.max(fisico, verde, azul, gris, indirecto, 1)
  const fecha = fechaHidrica(resultado.fechaCalculo)

  return (
    <>
      <header className="hidrica-board__cabecera">
        <div className="hidrica-board__cabecera-texto">
          <p className="hidrica-board__kicker">Resultado del cálculo</p>
          <h2>Resultado de tu cálculo</h2>
          <p>Tu huella hídrica en detalle, organizada por componente y origen.</p>
        </div>
        <div className="hidrica-board__cabecera-lado">
          <span className={`hidrica-estado-badge hidrica-estado-badge--${estado.tono}`}>
            <IconoEstado size={13} strokeWidth={2.6} aria-hidden="true" />
            {estado.etiqueta}
          </span>
          {fecha !== '—' ? <p className="hidrica-board__fecha">Cálculo realizado: {fecha}</p> : null}
        </div>
      </header>

      <div className="hidrica-board__hero">
        <article className="hidrica-board__total">
          <div className="hidrica-board__total-cabecera">
            <span className="hidrica-board__total-icono" aria-hidden="true">
              <Leaf size={22} strokeWidth={2.3} />
            </span>
            <div className="hidrica-board__total-datos">
              <p className="hidrica-board__total-etiqueta">Huella hídrica</p>
              <p className="hidrica-board__total-valor">
                {formatearVolumen(resultado.totalHuella, unidad)}
              </p>
            </div>
            <span className="hidrica-board__total-tag">Total</span>
          </div>

          <p className="hidrica-board__total-ayuda">
            Consumo físico (verde + azul) + gris + indirecto · Water Footprint Network
          </p>

          <div className="hidrica-board__composicion" aria-label="Composición de la huella hídrica">
            <div className="hidrica-board__composicion-barra" aria-hidden="true">
              {composicion.map((item) =>
                item.valor > 0 ? (
                  <span
                    key={item.id}
                    className={`hidrica-board__composicion-segmento hidrica-board__composicion-segmento--${item.clase}`}
                    style={{ width: `${(item.valor / baseComposicion) * 100}%` }}
                  />
                ) : null,
              )}
            </div>
            <ul className="hidrica-board__composicion-leyenda">
              {composicion.map((item) => (
                <li key={item.id} className={`hidrica-board__leyenda--${item.clase}`}>
                  <span className="hidrica-board__leyenda-punto" aria-hidden="true" />
                  <span>{item.etiqueta}</span>
                  <strong>{formatearVolumen(String(item.valor), unidad)}</strong>
                </li>
              ))}
            </ul>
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
          <div key={item.etiqueta} className="hidrica-board__contexto-item">
            <span className="hidrica-board__contexto-icono" aria-hidden="true">
              {item.icono}
            </span>
            <div>
              <span>{item.etiqueta}</span>
              <strong>{item.valor}</strong>
            </div>
          </div>
        ))}
      </div>

      <div className="hidrica-board__kpis" aria-label="Totales por componente">
        {kpis.map((kpi) => {
          const valor = numeroSeguro(kpi.valor)
          return (
            <article key={kpi.id} className={`hidrica-kpi ${kpi.clase}`}>
              <div className="hidrica-kpi__top">
                <span className="hidrica-kpi__icono" aria-hidden="true">
                  {kpi.icono}
                </span>
                <p className="hidrica-kpi__etiqueta">{kpi.etiqueta}</p>
              </div>
              <p className="hidrica-kpi__valor">{formatearVolumen(kpi.valor, unidad)}</p>
              <div className="hidrica-kpi__barra" aria-hidden="true">
                <span style={{ width: `${Math.min(100, (valor / maxKpi) * 100)}%` }} />
              </div>
              {kpi.extra ? <p className="hidrica-kpi__extra">{kpi.extra}</p> : null}
            </article>
          )
        })}
      </div>
    </>
  )
}
