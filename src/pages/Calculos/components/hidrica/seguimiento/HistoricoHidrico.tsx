import { useEffect, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAviso } from '../../../../../components/layout/PlantillaVista'
import { ETIQUETA_ESTADO_META, obtenerSeguimientoHidrico } from '../../../../../services/seguimientoHidricoService'
import type {
  PuntoHistoricoHidrico,
  SeguimientoHidrico,
  SerieSedeHidrica,
} from '../../../../../services/seguimientoHidricoService'
import AlertasHidricas from './AlertasHidricas'
import { FiltroAlcanceHidrico, useAlcanceHidrico } from './useAlcanceHidrico'
import { formatoM3 } from './formato'
import './seguimientoHidrico.css'

function Variacion({ punto }: { punto: PuntoHistoricoHidrico }) {
  const v = punto.variacion
  if (!v) return <span className="shg-tenue">—</span>
  const Icono = v.tendencia === 'SUBIO' ? ArrowUpRight : v.tendencia === 'BAJO' ? ArrowDownRight : Minus
  const texto =
    v.porcentaje === null ? formatoM3(v.diferencia) : `${v.porcentaje > 0 ? '+' : ''}${v.porcentaje}%`
  const etiqueta = v.tendencia === 'SUBIO' ? 'Subió' : v.tendencia === 'BAJO' ? 'Bajó' : 'Estable'
  return (
    <span className={`shg-tendencia shg-tendencia--${v.tendencia.toLowerCase()}`} title={`Frente a ${v.periodoAnteriorNombre}`}>
      <Icono size={15} aria-hidden="true" />
      {etiqueta} {texto}
    </span>
  )
}

function GraficaSede({ serie }: { serie: SerieSedeHidrica }) {
  const datos = serie.puntos.map((p) => ({
    periodo: p.periodoNombre,
    verde: p.totalVerde ?? 0,
    azul: p.totalAzul ?? 0,
    gris: p.totalGris ?? 0,
    indirecto: p.totalIndirecto ?? 0,
    objetivo: p.meta?.objetivo ?? null,
  }))
  return (
    <div className="shg-grafica" role="img" aria-label={`Evolución de la huella hídrica de ${serie.sedeNombre} por periodo`}>
      <ResponsiveContainer width="100%" height={260}>
        <ComposedChart data={datos} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="periodo" />
          <YAxis tickFormatter={(valor: number) => valor.toLocaleString('es-CO')} width={72} />
          <Tooltip formatter={(valor) => formatoM3(Number(valor))} />
          <Legend />
          <Bar dataKey="verde" name="Verde" stackId="h" fill="#3f9b5a" />
          <Bar dataKey="azul" name="Azul" stackId="h" fill="#2f7fd1" />
          <Bar dataKey="gris" name="Gris" stackId="h" fill="#8a94a3" />
          <Bar dataKey="indirecto" name="Indirecta" stackId="h" fill="#c9a23f" />
          <Line dataKey="objetivo" name="Objetivo de la meta" stroke="#d14b4b" strokeDasharray="6 4" connectNulls={false} dot />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

function TablaSede({ serie }: { serie: SerieSedeHidrica }) {
  return (
    <div className="gst-tabla-envoltura">
      <table className="gst-tabla">
        <thead>
          <tr>
            <th scope="col">Periodo</th>
            <th scope="col">Huella total</th>
            <th scope="col">Frente al anterior</th>
            <th scope="col">Meta</th>
            <th scope="col">Estado de la meta</th>
          </tr>
        </thead>
        <tbody>
          {[...serie.puntos].reverse().map((p) => (
            <tr key={p.periodoId}>
              <td>
                <b>{p.periodoNombre}</b>
                <div className="gst-correo">{p.cerrado ? 'Periodo cerrado' : 'Periodo en curso'}</div>
              </td>
              <td>{p.totalHuella === null ? <span className="shg-tenue">Sin cálculo</span> : formatoM3(p.totalHuella)}</td>
              <td><Variacion punto={p} /></td>
              <td>
                {p.meta ? (
                  <>
                    Bajar {p.meta.porcentajeReduccion}%
                    {p.meta.objetivo !== null ? <div className="gst-correo">Objetivo: {formatoM3(p.meta.objetivo)}</div> : null}
                  </>
                ) : (
                  <span className="shg-tenue">Sin meta</span>
                )}
              </td>
              <td>
                {p.meta ? (
                  <span className={`shg-estado shg-estado--${p.meta.estado.toLowerCase()}`}>
                    {ETIQUETA_ESTADO_META[p.meta.estado]}
                  </span>
                ) : (
                  <span className="shg-tenue">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function HistoricoHidrico() {
  const avisar = useAviso()
  const alcance = useAlcanceHidrico()
  const [seguimiento, setSeguimiento] = useState<SeguimientoHidrico | null>(null)
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    setSeguimiento(null)
    if (!alcance.organizacionId) return
    let vivo = true
    setCargando(true)
    obtenerSeguimientoHidrico(alcance.organizacionId, alcance.sedeId || undefined)
      .then((datos) => {
        if (vivo) setSeguimiento(datos)
      })
      .catch((error: unknown) => {
        if (vivo) avisar(error instanceof Error ? error.message : 'No fue posible cargar el histórico.', 'error')
      })
      .finally(() => {
        if (vivo) setCargando(false)
      })
    return () => {
      vivo = false
    }
  }, [alcance.organizacionId, alcance.sedeId, avisar])

  const series = seguimiento?.series.filter((s) => s.puntos.length > 0) ?? []

  return (
    <div className="shg">
      <section className="vst-tarjeta shg-tarjeta">
        <FiltroAlcanceHidrico alcance={alcance} prefijo="shg-historico" />
      </section>

      {!alcance.organizacionId ? (
        <p className="shg-vacio">Elige una organización para ver su histórico.</p>
      ) : cargando ? (
        <div className="gst-cargando" role="status">Cargando histórico…</div>
      ) : seguimiento ? (
        <>
          <AlertasHidricas alertas={seguimiento.alertas} />
          {series.length === 0 ? (
            <p className="shg-vacio">Todavía no hay cálculos hídricos guardados para estas sedes.</p>
          ) : (
            series.map((serie) => (
              <section key={serie.sedeId} className="vst-tarjeta shg-tarjeta" aria-label={`Histórico de ${serie.sedeNombre}`}>
                <h2 className="shg-titulo">{serie.sedeNombre}</h2>
                <GraficaSede serie={serie} />
                <TablaSede serie={serie} />
              </section>
            ))
          )}
        </>
      ) : null}
    </div>
  )
}
