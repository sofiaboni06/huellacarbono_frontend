import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Eye } from 'lucide-react'
import Button from '../../../../../components/common/Button'
import { useAviso } from '../../../../../components/layout/PlantillaVista'
import {
  formatearVolumen,
  listarCalculosHidricos,
  obtenerCalculoHidrico,
} from '../../../../../services/hidricosService'
import type { CalculoHidrico } from '../../../../../types/hidricosCalculo'
import ExportarHuellaHidrica from '../ExportarHuellaHidrica'
import ResultadosCalculoHidrico from '../ResultadosCalculoHidrico'
import { FiltroAlcanceHidrico, useAlcanceHidrico } from './useAlcanceHidrico'
import './seguimientoHidrico.css'

function fecha(valor: string | null) {
  if (!valor) return '—'
  const d = new Date(valor)
  return Number.isNaN(d.getTime()) ? valor : d.toLocaleDateString('es-CO', { dateStyle: 'medium' })
}

export default function ReportesHidricos() {
  const avisar = useAviso()
  const alcance = useAlcanceHidrico()
  const [calculos, setCalculos] = useState<CalculoHidrico[]>([])
  const [cargando, setCargando] = useState(false)
  const [abierto, setAbierto] = useState<CalculoHidrico | null>(null)
  const [abriendo, setAbriendo] = useState<string | null>(null)

  useEffect(() => {
    setCalculos([])
    setAbierto(null)
    if (!alcance.organizacionId) return
    let vivo = true
    setCargando(true)
    listarCalculosHidricos(alcance.organizacionId)
      .then((lista) => {
        if (vivo) setCalculos(lista)
      })
      .catch((error: unknown) => {
        if (vivo) avisar(error instanceof Error ? error.message : 'No fue posible cargar los cálculos.', 'error')
      })
      .finally(() => {
        if (vivo) setCargando(false)
      })
    return () => {
      vivo = false
    }
  }, [alcance.organizacionId, avisar])

  const visibles = useMemo(
    () => calculos.filter((c) => !alcance.sedeId || c.sedeId === alcance.sedeId),
    [calculos, alcance.sedeId],
  )

  async function ver(id: string) {
    setAbriendo(id)
    try {
      setAbierto(await obtenerCalculoHidrico(id))
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No fue posible abrir el cálculo.', 'error')
    } finally {
      setAbriendo(null)
    }
  }

  if (abierto) {
    return (
      <div className="shg">
        <div className="shg-cabecera">
          <Button variante="contorno" onClick={() => setAbierto(null)}>
            <ArrowLeft size={16} />
            Volver a los reportes
          </Button>
          <ExportarHuellaHidrica
            resultado={abierto}
            registros={[]}
            organizacionNombre={abierto.organizacionNombre}
            sedeNombre={abierto.sedeNombre ?? undefined}
            periodoNombre={abierto.periodoNombre}
            metodologiaNombre={abierto.metodologiaNombre}
            numeroVersion={abierto.numeroVersion}
          />
        </div>
        <ResultadosCalculoHidrico
          resultado={abierto}
          registros={[]}
          organizacionNombre={abierto.organizacionNombre}
          sedeNombre={abierto.sedeNombre ?? undefined}
          periodoNombre={abierto.periodoNombre}
          metodologiaNombre={abierto.metodologiaNombre}
          numeroVersion={abierto.numeroVersion}
        />
      </div>
    )
  }

  return (
    <div className="shg">
      <section className="vst-tarjeta shg-tarjeta">
        <FiltroAlcanceHidrico alcance={alcance} prefijo="shg-reportes" />
      </section>

      {!alcance.organizacionId ? (
        <p className="shg-vacio">Elige una organización para ver sus reportes.</p>
      ) : (
        <section className="vst-tarjeta shg-tarjeta" aria-label="Cálculos hídricos guardados">
          {cargando ? (
            <div className="gst-cargando" role="status">Cargando…</div>
          ) : visibles.length === 0 ? (
            <p className="shg-vacio">No hay cálculos hídricos guardados.</p>
          ) : (
            <div className="gst-tabla-envoltura">
              <table className="gst-tabla">
                <thead>
                  <tr>
                    <th scope="col">Periodo y sede</th>
                    <th scope="col">Huella total</th>
                    <th scope="col">Verde / Azul / Gris</th>
                    <th scope="col">Calculado</th>
                    <th scope="col">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <b>{c.periodoNombre}</b>
                        <div className="gst-correo">{c.sedeNombre ?? 'Toda la organización'} · {c.metodologiaNombre} {c.numeroVersion}</div>
                      </td>
                      <td>{formatearVolumen(c.totalHuella, c.unidadResultadoSimbolo ?? 'm³')}</td>
                      <td className="shg-componentes">
                        {formatearVolumen(c.totalVerde)} / {formatearVolumen(c.totalAzul)} / {formatearVolumen(c.totalGris)}
                      </td>
                      <td>{fecha(c.fechaCalculo)}</td>
                      <td>
                        <button
                          type="button"
                          className="gst-accion"
                          aria-label={`Ver reporte de ${c.periodoNombre} ${c.sedeNombre ?? ''}`.trim()}
                          disabled={abriendo === c.id}
                          onClick={() => void ver(c.id)}
                        >
                          <Eye size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
