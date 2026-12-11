import { useSearchParams } from 'react-router-dom'
import { ChartNoAxesCombined, Cloud, Droplets, ShieldCheck } from 'lucide-react'
import PlantillaVista from '../../components/layout/PlantillaVista'
import { usePerfil } from '../../context/PerfilContext'
import ReporteCarbono from './ReporteCarbono'
import ReporteHidrico from './ReporteHidrico'
import '../Reportes/components/Estadisticas.css'
import '../Reportes/Reportes.css'
import './MisReportes.css'

type Huella = 'carbono' | 'hidrica'

const PESTANAS: { valor: Huella; etiqueta: string; permiso: string; Icono: typeof Cloud }[] = [
  { valor: 'carbono', etiqueta: 'Huella de carbono', permiso: 'calculo_carbono.ver', Icono: Cloud },
  { valor: 'hidrica', etiqueta: 'Huella hídrica', permiso: 'calculo_hidrico.ver', Icono: Droplets },
]

/**
 * Reportes del analista: solo sus cálculos. La API limita las listas a las
 * organizaciones autorizadas del usuario; esta vista nunca pide datos de otro tenant.
 */
export default function MisReportes() {
  const { puede, centroNombre } = usePerfil()
  const [parametros, setParametros] = useSearchParams()
  const disponibles = PESTANAS.filter((pestana) => puede(pestana.permiso))
  const pedida = parametros.get('huella')
  const activa = disponibles.find((p) => p.valor === pedida) ?? disponibles[0]

  const elegir = (huella: Huella) => {
    const siguientes = new URLSearchParams(parametros)
    siguientes.set('huella', huella)
    setParametros(siguientes, { replace: true })
  }

  return (
    <PlantillaVista titulo="SIGECA — Mis reportes" className="est mrp">
      <div className="est-layout mrp-layout">
        <header className="mrp-portada">
          <div className="mrp-portada-textos">
            <span className="mrp-etiqueta">
              <ChartNoAxesCombined size={15} strokeWidth={2.4} aria-hidden="true" />
              Reportes del analista
            </span>
            <h1>Mis reportes</h1>
            <p>
              Gráficos interactivos de los cálculos de tu organización. Cambia cada gráfico entre línea, barras o
              circular y abre cualquier cálculo para ver su detalle.
            </p>
          </div>
          <p className="mrp-tenant">
            <ShieldCheck size={18} strokeWidth={2.2} aria-hidden="true" />
            <span>
              <b>Solo tus datos</b>
              {centroNombre ? `${centroNombre} · ` : ''}Cálculos de tus organizaciones y sedes autorizadas.
            </span>
          </p>
        </header>

        {disponibles.length > 1 ? (
          <div className="mrp-pestanas" role="tablist" aria-label="Tipo de huella">
            {disponibles.map(({ valor, etiqueta, Icono }) => (
              <button
                key={valor}
                type="button"
                role="tab"
                id={`mrp-pestana-${valor}`}
                aria-selected={activa?.valor === valor}
                aria-controls="mrp-contenido"
                className={`mrp-pestana mrp-pestana--${valor} ${activa?.valor === valor ? 'activa' : ''}`}
                onClick={() => elegir(valor)}
              >
                <Icono size={16} strokeWidth={2.3} aria-hidden="true" />
                {etiqueta}
              </button>
            ))}
          </div>
        ) : null}

        <div
          id="mrp-contenido"
          role={disponibles.length > 1 ? 'tabpanel' : undefined}
          aria-labelledby={disponibles.length > 1 && activa ? `mrp-pestana-${activa.valor}` : undefined}
        >
          {activa?.valor === 'carbono' ? <ReporteCarbono /> : null}
          {activa?.valor === 'hidrica' ? <ReporteHidrico /> : null}
          {!activa ? (
            <p className="est-vacio" role="status">
              Tu perfil no tiene permiso para consultar cálculos.
            </p>
          ) : null}
        </div>
      </div>
    </PlantillaVista>
  )
}
