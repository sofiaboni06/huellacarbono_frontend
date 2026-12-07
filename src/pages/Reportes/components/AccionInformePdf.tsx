import { useState } from 'react'
import { ArrowDownToLine, FileText } from 'lucide-react'
import Button from '../../../components/common/Button'
import { useAviso } from '../../../components/layout/PlantillaVista'
import type {
  EstadisticasCarbono,
  FiltrosEstadisticas,
  OpcionesEstadisticas,
} from '../../../services/estadisticasCarbonoService'
import { descargarArchivo } from '../../../utils/generarPdf'
import { crearPdfEstadisticas } from '../../../utils/pdfEstadisticas'
import {
  construirInformeEstadisticas,
  MENSAJE_SIN_RESULTADOS_PDF,
  nombreArchivoInforme,
  tieneResultados,
} from '../informeEstadisticas'

/**
 * Descarga el PDF de Estadísticas con los filtros activos.
 *
 * El documento se arma con la misma respuesta de `/calculos-carbono/estadisticas`
 * que muestra la pantalla (ya restringida por el backend a las sedes del usuario),
 * así que contiene exactamente esos resultados. Está disponible con acceso total o
 * parcial; solo se deshabilita mientras la pantalla no corresponde a los filtros
 * vigentes o cuando no hay resultados.
 */
export default function AccionInformePdf({
  datos,
  opciones,
  filtros,
  actualizado,
}: {
  datos: EstadisticasCarbono | null
  opciones: OpcionesEstadisticas | null
  filtros: FiltrosEstadisticas | null
  /** `datos` corresponde a `filtros` y no hay una consulta en curso. */
  actualizado: boolean
}) {
  const avisar = useAviso()
  const [descargando, setDescargando] = useState(false)

  if (!datos || !filtros) return null

  const conResultados = tieneResultados(datos)
  const disponible = actualizado && conResultados && opciones !== null && !descargando

  async function descargar() {
    if (!datos || !filtros || !opciones) return
    const generado = new Date()
    const modelo = construirInformeEstadisticas(datos, opciones, filtros, generado)
    if (!modelo) {
      avisar(MENSAJE_SIN_RESULTADOS_PDF, 'aviso')
      return
    }
    setDescargando(true)
    try {
      const blob = await crearPdfEstadisticas(modelo)
      descargarArchivo(nombreArchivoInforme(modelo.organizacion, generado), blob)
      avisar('Informe de estadísticas descargado.')
    } catch {
      avisar('No se pudo generar el PDF de estadísticas.', 'error')
    } finally {
      setDescargando(false)
    }
  }

  return (
    <div className="est-pdf">
      <span className="est-pdf-icono" aria-hidden="true">
        <FileText size={18} strokeWidth={2.2} />
      </span>
      <div className="est-pdf-texto">
        <b>Informe PDF</b>
        <span id="est-pdf-descripcion" role={conResultados ? undefined : 'status'}>
          {conResultados ? 'Con los filtros y resultados de esta consulta.' : MENSAJE_SIN_RESULTADOS_PDF}
        </span>
      </div>
      <Button
        variante="contorno"
        onClick={() => void descargar()}
        disabled={!disponible}
        aria-describedby="est-pdf-descripcion"
      >
        <ArrowDownToLine size={15} strokeWidth={2.3} aria-hidden="true" />
        {descargando ? 'Generando…' : 'Descargar PDF'}
      </Button>
    </div>
  )
}
