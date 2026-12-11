import { useEffect, useState } from 'react'
import { useAviso } from '../../../../../components/layout/PlantillaVista'
import {
  listarOrganizacionesHidricas,
  opcionesCalculoHidrico,
} from '../../../../../services/hidricosService'
import type { Organizacion } from '../../../../../services/organizacionesService'
import type { PeriodoHidrico, SedeHidrica } from '../../../../../types/hidricosCalculo'

/** Organización y sede elegidas para consultar el seguimiento hídrico. */
export function useAlcanceHidrico() {
  const avisar = useAviso()
  const [organizaciones, setOrganizaciones] = useState<Organizacion[]>([])
  const [organizacionId, setOrganizacionId] = useState('')
  const [sedes, setSedes] = useState<SedeHidrica[]>([])
  const [periodos, setPeriodos] = useState<PeriodoHidrico[]>([])
  const [sedeId, setSedeId] = useState('')
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    let vivo = true
    listarOrganizacionesHidricas()
      .then((lista) => {
        if (!vivo) return
        setOrganizaciones(lista)
        if (lista.length === 1) setOrganizacionId(lista[0].id)
      })
      .catch((error: unknown) => {
        if (vivo) avisar(error instanceof Error ? error.message : 'No fue posible cargar las organizaciones.', 'error')
      })
      .finally(() => {
        if (vivo) setCargando(false)
      })
    return () => {
      vivo = false
    }
  }, [avisar])

  useEffect(() => {
    setSedeId('')
    setSedes([])
    setPeriodos([])
    if (!organizacionId) return
    let vivo = true
    opcionesCalculoHidrico(organizacionId)
      .then((opciones) => {
        if (!vivo) return
        setSedes(opciones.sedes)
        setPeriodos(opciones.periodos)
      })
      .catch((error: unknown) => {
        if (vivo) avisar(error instanceof Error ? error.message : 'No fue posible cargar las sedes.', 'error')
      })
    return () => {
      vivo = false
    }
  }, [organizacionId, avisar])

  return {
    organizaciones,
    organizacionId,
    setOrganizacionId,
    sedes,
    periodos,
    sedeId,
    setSedeId,
    cargando,
    organizacion: organizaciones.find((o) => o.id === organizacionId),
  }
}

type Alcance = ReturnType<typeof useAlcanceHidrico>

export function FiltroAlcanceHidrico({ alcance, prefijo }: { alcance: Alcance; prefijo: string }) {
  return (
    <div className="shg-filtros">
      <div className="vst-campo">
        <label htmlFor={`${prefijo}-organizacion`}>Organización</label>
        <select
          id={`${prefijo}-organizacion`}
          className="vst-select"
          value={alcance.organizacionId}
          disabled={alcance.cargando}
          onChange={(evento) => alcance.setOrganizacionId(evento.target.value)}
        >
          <option value="">{alcance.cargando ? 'Cargando…' : 'Seleccione una organización'}</option>
          {alcance.organizaciones.map((item) => (
            <option key={item.id} value={item.id}>{item.nombre}</option>
          ))}
        </select>
      </div>
      <div className="vst-campo">
        <label htmlFor={`${prefijo}-sede`}>Sede</label>
        <select
          id={`${prefijo}-sede`}
          className="vst-select"
          value={alcance.sedeId}
          disabled={!alcance.organizacionId}
          onChange={(evento) => alcance.setSedeId(evento.target.value)}
        >
          <option value="">Todas las sedes</option>
          {alcance.sedes.map((item) => (
            <option key={item.id} value={item.id}>{item.nombre}</option>
          ))}
        </select>
      </div>
    </div>
  )
}
