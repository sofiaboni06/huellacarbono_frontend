import { useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader'
import PlantillaVista from '../../components/layout/PlantillaVista'
import AsistenteCalculo from './components/AsistenteCalculo'
import CalculoCarbono from './components/CalculoCarbono'
import HistorialCalculos from './components/HistorialCalculos'
import MarcoCarbono from './components/MarcoCarbono'
import HistoricoHidrico from './components/hidrica/seguimiento/HistoricoHidrico'
import MetasHidricas from './components/hidrica/seguimiento/MetasHidricas'
import ReportesHidricos from './components/hidrica/seguimiento/ReportesHidricos'
import { resolverVistaCalculos } from './vistaCalculos'
import type { VistaCalculos } from './vistaCalculos'
import './Calculos.css'

export type { VistaCalculos }

/** Encabezado propio de cada sección del módulo de cálculos. */
const ENCABEZADOS: Record<VistaCalculos, { titulo: string; subtitulo: string }> = {
  carbono: {
    titulo: 'Calculadora de Huella de Carbono',
    subtitulo: 'Sigue los 4 pasos en orden: elige organización y periodo, registra consumos, calcula y revisa el plan de reducción.',
  },
  hidrica: {
    titulo: 'Calculadora de Huella Hídrica',
    subtitulo:
      'Completa los 3 pasos: define el alcance, registra verde/azul/gris/productos y calcula con el motor hídrico del backend.',
  },
  'hidrica-reportes': {
    titulo: 'Reportes de Huella Hídrica',
    subtitulo: 'Consulta cada cálculo guardado, revisa su desglose y descarga el informe.',
  },
  'hidrica-historico': {
    titulo: 'Histórico de Huella Hídrica',
    subtitulo: 'Compara la huella de cada sede entre periodos: si subió, si bajó y cómo va frente a su meta.',
  },
  'hidrica-metas': {
    titulo: 'Metas y alertas hídricas',
    subtitulo: 'Define cuánto debe bajar la huella de cada sede por periodo y revisa si la meta se cumplió.',
  },
  historial: {
    titulo: 'Historial de cálculos',
    subtitulo: 'Consulta los cálculos guardados por la organización, revisa su desglose y descarga el informe en PDF.',
  },
}

/**
 * Vista de Cálculos: la sub-sección se elige desde el menú desplegable «Cálculo»
 * de la barra lateral, dejando todo el lienzo libre para la vista elegida.
 */
export default function Calculos() {
  const [parametros] = useSearchParams()
  const vista = resolverVistaCalculos(parametros.get('tipo'))

  const encabezado = ENCABEZADOS[vista]

  return (
    <PlantillaVista titulo={`SIGECA — ${encabezado.titulo}`} className="cal">
      <div className="cal-panel">
        <MarcoCarbono>
          <PageHeader titulo={encabezado.titulo} subtitulo={encabezado.subtitulo} />
        </MarcoCarbono>

        {vista === 'historial' ? (
          <HistorialCalculos />
        ) : vista === 'carbono' ? (
          <CalculoCarbono />
        ) : vista === 'hidrica-reportes' ? (
          <ReportesHidricos />
        ) : vista === 'hidrica-historico' ? (
          <HistoricoHidrico />
        ) : vista === 'hidrica-metas' ? (
          <MetasHidricas />
        ) : (
          <AsistenteCalculo tipo={vista} />
        )}
      </div>
    </PlantillaVista>
  )
}
