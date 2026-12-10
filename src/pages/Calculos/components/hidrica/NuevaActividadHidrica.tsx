import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import Button from '../../../../components/common/Button'
import Modal from '../../../../components/common/Modal'
import { usePerfil } from '../../../../context/PerfilContext'
import { crearActividad, crearProceso, listarProcesos } from '../../../../services/procesosService'
import type { Ficha } from '../../../../services/procesosService'

const PROCESO_NUEVO = 'nuevo'

interface Props {
  abierto: boolean
  sedeId: string
  sedeNombre?: string
  onCerrar: () => void
  onCreada: (actividadId: string) => void | Promise<void>
}

export default function NuevaActividadHidrica({ abierto, sedeId, sedeNombre, onCerrar, onCreada }: Props) {
  const { puede } = usePerfil()
  const puedeCrearProceso = puede('proceso.crear')
  const [procesos, setProcesos] = useState<Ficha[]>([])
  const [procesoId, setProcesoId] = useState('')
  const [nombreProceso, setNombreProceso] = useState('')
  const [nombre, setNombre] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    if (!abierto || !sedeId) return
    setNombre('')
    setNombreProceso('')
    setError('')
    let vivo = true
    void listarProcesos(sedeId)
      .then((lista) => {
        if (!vivo) return
        const activos = lista.filter((item) => item.estado === 'activo')
        setProcesos(activos)
        setProcesoId(activos[0]?.id ?? (puedeCrearProceso ? PROCESO_NUEVO : ''))
      })
      .catch((fallo: unknown) => {
        if (vivo) setError(fallo instanceof Error ? fallo.message : 'No fue posible cargar los procesos de la sede.')
      })
    return () => {
      vivo = false
    }
  }, [abierto, sedeId, puedeCrearProceso])

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    const creaProceso = procesoId === PROCESO_NUEVO
    if (creaProceso && nombreProceso.trim().length < 2) {
      setError('Escribe el nombre del proceso (mínimo 2 caracteres).')
      return
    }
    if (!creaProceso && !procesoId) {
      setError('Selecciona el proceso al que pertenece la actividad.')
      return
    }
    if (nombre.trim().length < 2) {
      setError('Escribe el nombre de la actividad (mínimo 2 caracteres).')
      return
    }
    setEnviando(true)
    setError('')
    try {
      const destino = creaProceso
        ? (await crearProceso(sedeId, { nombre: nombreProceso, descripcion: '', estado: 'activo' })).id
        : procesoId
      const actividad = await crearActividad(destino, { nombre, descripcion: '', estado: 'activo' })
      await onCreada(actividad.id)
      onCerrar()
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : 'No se pudo crear la actividad.')
    } finally {
      setEnviando(false)
    }
  }

  const sinProcesos = procesos.length === 0 && !puedeCrearProceso

  return (
    <Modal abierto={abierto} titulo="Nueva actividad" onCerrar={onCerrar} ancho="520px">
      <form className="gst-modal" onSubmit={guardar} noValidate>
        <p className="cal-seccion-texto">
          La actividad es dónde se usa el agua en {sedeNombre ? `la sede ${sedeNombre}` : 'la sede'}: por ejemplo «Cultivo de arroz», «Riego del lote 2» o «Lavado de equipos».
        </p>
        <div className="vst-campo">
          <label htmlFor="na-proceso">Proceso *</label>
          <select id="na-proceso" className="vst-select" value={procesoId} onChange={(e) => { setProcesoId(e.target.value); setError('') }} disabled={sinProcesos}>
            {procesos.map((item) => (
              <option key={item.id} value={item.id}>{item.nombre}</option>
            ))}
            {puedeCrearProceso ? <option value={PROCESO_NUEVO}>+ Crear un proceso nuevo</option> : null}
          </select>
          {sinProcesos ? <small>Esta sede no tiene procesos y tu perfil no puede crearlos. Pide a un administrador que cree uno.</small> : null}
        </div>
        {procesoId === PROCESO_NUEVO ? (
          <div className="vst-campo">
            <label htmlFor="na-nombre-proceso">Nombre del proceso *</label>
            <input id="na-nombre-proceso" className="vst-input" value={nombreProceso} placeholder="Producción agrícola" maxLength={150} onChange={(e) => { setNombreProceso(e.target.value); setError('') }} />
          </div>
        ) : null}
        <div className="vst-campo">
          <label htmlFor="na-nombre">Nombre de la actividad *</label>
          <input id="na-nombre" className="vst-input" value={nombre} placeholder="Cultivo de arroz" maxLength={150} onChange={(e) => { setNombre(e.target.value); setError('') }} autoFocus />
        </div>
        {error ? <p className="vst-error" role="alert">{error}</p> : null}
        <div className="gst-modal-pie">
          <Button variante="contorno" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
          <Button type="submit" disabled={enviando || sinProcesos}>{enviando ? 'Creando…' : 'Crear actividad'}</Button>
        </div>
      </form>
    </Modal>
  )
}
