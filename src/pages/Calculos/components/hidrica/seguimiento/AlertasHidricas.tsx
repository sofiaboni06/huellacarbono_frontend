import { BellRing, CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { AlertaHidrica, NivelAlertaHidrica } from '../../../../../services/seguimientoHidricoService'

const ICONO: Record<NivelAlertaHidrica, LucideIcon> = {
  peligro: CircleAlert,
  advertencia: TriangleAlert,
  info: Info,
  exito: CircleCheck,
}

export default function AlertasHidricas({ alertas }: { alertas: AlertaHidrica[] }) {
  return (
    <section className="vst-tarjeta shg-alertas" aria-labelledby="shg-alertas-titulo">
      <h2 id="shg-alertas-titulo" className="shg-titulo">
        <BellRing size={18} aria-hidden="true" />
        Alertas
        {alertas.length ? <span className="shg-contador">{alertas.length}</span> : null}
      </h2>
      {alertas.length === 0 ? (
        <p className="shg-vacio">Sin alertas. Aparecen cuando hay al menos dos periodos calculados o una meta definida.</p>
      ) : (
        <ul className="shg-alertas-lista">
          {alertas.map((alerta, indice) => {
            const Icono = ICONO[alerta.nivel]
            return (
              <li key={`${alerta.sedeId}-${alerta.periodoId}-${alerta.tipo}-${indice}`} className={`shg-alerta shg-alerta--${alerta.nivel}`}>
                <Icono size={17} aria-hidden="true" />
                <div>
                  <strong>{alerta.sedeNombre} · {alerta.periodoNombre}</strong>
                  <p>{alerta.mensaje}</p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
