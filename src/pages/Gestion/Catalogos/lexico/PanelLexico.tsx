import { useCallback, useEffect, useState } from 'react'
import { useAviso } from '../../../../components/layout/PlantillaVista'
import { listarNoReconocidos, listarOpcionesLexico } from '../../../../services/asistenteLexicoService'
import type { OpcionesLexico } from '../../../../services/asistenteLexicoService'
import ImportarLexico from './ImportarLexico'
import PendientesLexico from './PendientesLexico'
import TerminosLexico from './TerminosLexico'
import './PanelLexico.css'

const VISTAS = [
  { id: 'pendientes', etiqueta: 'Por resolver' },
  { id: 'terminos', etiqueta: 'Palabras' },
  { id: 'importar', etiqueta: 'Importar CSV' },
] as const

type VistaId = (typeof VISTAS)[number]['id']

/**
 * Administración del léxico de la guía: lo que la guía entiende, lo que no
 * entendió y la carga masiva por CSV. Solo muestra y cambia palabras; no toca
 * factores ni cálculos.
 */
export default function PanelLexico() {
  const avisar = useAviso()
  const [vista, setVista] = useState<VistaId>('pendientes')
  const [opciones, setOpciones] = useState<OpcionesLexico | null>(null)
  const [pendientes, setPendientes] = useState<number | null>(null)

  const contar = useCallback(async () => {
    try {
      setPendientes((await listarNoReconocidos(1, 1)).total)
    } catch {
      setPendientes(null)
    }
  }, [])

  useEffect(() => {
    let vivo = true
    void listarOpcionesLexico()
      .then((resultado) => {
        if (vivo) setOpciones(resultado)
      })
      .catch((error: unknown) => {
        if (vivo) avisar(error instanceof Error ? error.message : 'No fue posible cargar las opciones del léxico.', 'error')
      })
    void contar()
    return () => {
      vivo = false
    }
  }, [avisar, contar])

  return (
    <>
      <nav className="lex-vistas" aria-label="Léxico de la guía">
        {VISTAS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`lex-vista ${vista === item.id ? 'activo' : ''}`}
            aria-current={vista === item.id ? 'page' : undefined}
            onClick={() => setVista(item.id)}
          >
            {item.etiqueta}
            {item.id === 'pendientes' && pendientes ? <span className="lex-contador">{pendientes}</span> : null}
          </button>
        ))}
      </nav>
      {vista === 'pendientes' ? <PendientesLexico opciones={opciones} onCambio={() => void contar()} /> : null}
      {vista === 'terminos' ? <TerminosLexico opciones={opciones} /> : null}
      {vista === 'importar' ? <ImportarLexico onAplicado={() => void contar()} /> : null}
    </>
  )
}
