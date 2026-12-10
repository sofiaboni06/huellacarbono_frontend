import { useState } from 'react'
import type {
  DatosAzul, DatosGris, DatosProducto, DatosVerde, EstadoRegistroHidrico,
  ProductoCatalogoHidrico, RegistroDatoHidrico, TipoRegistroHidrico,
} from '../../../../types/hidricos'
import type { ContaminanteHidrico, CriterioCalidadOpcion } from '../../../../types/hidricosCalculo'
import FormularioAzul from './FormularioAzul'
import FormularioGris from './FormularioGris'
import FormularioProducto from './FormularioProducto'
import FormularioVerde from './FormularioVerde'
import { factorHidricoCompleto } from './productoFactor'
import ResumenDatosHidricos from './ResumenDatosHidricos'
import './hidrica.css'

interface Props {
  registros: RegistroDatoHidrico[]
  onAgregar: (registro: RegistroDatoHidrico) => void
  onActualizar: (registro: RegistroDatoHidrico) => void
  onEliminar: (id: string) => void
  /** Nombre de la actividad del proceso elegida arriba; se sugiere en azul/gris. */
  actividadSugerida?: string
  /** Opciones adaptadas desde el servicio oficial por el componente integrador. */
  productos?: ProductoCatalogoHidrico[]
  /** Conecta búsqueda al servicio real cuando el backend publique el catálogo. */
  buscarProductos?: (texto: string) => Promise<ProductoCatalogoHidrico[]>
  contaminantes?: ContaminanteHidrico[]
  criteriosCalidad?: CriterioCalidadOpcion[]
  onLimpiarTodos?: () => void
  onEmpezarDeNuevo?: () => void
  limpiando?: boolean
}

const TIPOS: { id: TipoRegistroHidrico; etiqueta: string; descripcion: string }[] = [
  { id: 'verde', etiqueta: 'Agua verde', descripcion: 'Cultivo y precipitación' },
  { id: 'azul', etiqueta: 'Agua azul', descripcion: 'Captación, uso y retorno' },
  { id: 'gris', etiqueta: 'Agua gris', descripcion: 'Vertimiento y calidad' },
  { id: 'producto', etiqueta: 'Productos', descripcion: 'Consumos indirectos' },
]

function nuevoId() {
  return globalThis.crypto?.randomUUID?.() ?? `hidrica-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export default function RegistroDatoHidrico({
  registros,
  onAgregar,
  onActualizar,
  onEliminar,
  actividadSugerida = '',
  productos,
  buscarProductos,
  contaminantes,
  criteriosCalidad,
  onLimpiarTodos,
  onEmpezarDeNuevo,
  limpiando = false,
}: Props) {
  const [tipo, setTipo] = useState<TipoRegistroHidrico>('verde')
  const [edicion, setEdicion] = useState<RegistroDatoHidrico | null>(null)
  const [mensaje, setMensaje] = useState('')
  const tipoActivo = edicion?.tipo ?? tipo


  function guardar(datos: DatosVerde | DatosAzul | DatosGris | DatosProducto) {
    const requiereRevision = (datos.tipo === 'producto' && !factorHidricoCompleto(datos.factor))
      || (datos.tipo === 'gris' && !datos.soporteLaboratorio)
    const estado: EstadoRegistroHidrico = requiereRevision ? 'pendiente' : 'validado'
    const registro = {
      ...datos,
      id: edicion?.id ?? nuevoId(),
      estado,
      fechaRegistro: edicion?.fechaRegistro ?? new Date().toISOString(),
    } as RegistroDatoHidrico

    if (edicion) onActualizar(registro)
    else onAgregar(registro)
    setMensaje(edicion ? 'Cambios enviados al asistente integrador.' : 'Registro enviado al asistente integrador.')
    setTipo(datos.tipo)
    setEdicion(null)
  }

  function cancelarEdicion() {
    setEdicion(null)
  }

  return (
    <section
      className={`hidrica-registro-contenedor hidrica-tema--${tipoActivo}`}
      data-tema={tipoActivo}
      aria-labelledby="hidrica-registro-titulo"
    >
      <header className="hidrica-encabezado">
        <div>
          <p className="hidrica-kicker">Captura hídrica</p>
          <h2 id="hidrica-registro-titulo">Registro de datos</h2>
          <p>Agrega los datos disponibles por tipo de huella. La captura no ejecuta fórmulas de cálculo.</p>
        </div>
      </header>

      <nav className="hidrica-pestanas" aria-label="Tipo de dato hídrico">
        {TIPOS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`hidrica-pestana hidrica-pestana--${item.id}${tipoActivo === item.id ? ' activa' : ''}`}
            aria-pressed={tipoActivo === item.id}
            onClick={() => {
              setEdicion(null)
              setTipo(item.id)
              setMensaje('')
            }}
          >
            <strong>{item.etiqueta}</strong>
            <span>{item.descripcion}</span>
          </button>
        ))}
      </nav>

      <div className="hidrica-captura">
        <div className={`hidrica-formulario-panel hidrica-formulario-panel--${tipoActivo}`}>
          <h3>{edicion ? 'Editar registro' : `Nuevo registro · ${TIPOS.find((item) => item.id === tipoActivo)?.etiqueta}`}</h3>
          {tipoActivo === 'verde' ? <FormularioVerde initialValue={edicion?.tipo === 'verde' ? edicion : undefined} onSubmit={guardar} onCancel={edicion ? cancelarEdicion : undefined} /> : null}
          {tipoActivo === 'azul' ? (
            <FormularioAzul
              initialValue={edicion?.tipo === 'azul' ? edicion : undefined}
              actividadPorDefecto={actividadSugerida}
              onSubmit={guardar}
              onCancel={edicion ? cancelarEdicion : undefined}
            />
          ) : null}
          {tipoActivo === 'gris' ? (
            <FormularioGris
              initialValue={edicion?.tipo === 'gris' ? edicion : undefined}
              actividadPorDefecto={actividadSugerida}
              contaminantes={contaminantes}
              criterios={criteriosCalidad}
              onSubmit={guardar}
              onCancel={edicion ? cancelarEdicion : undefined}
            />
          ) : null}
          {tipoActivo === 'producto' ? <FormularioProducto productos={productos} buscarProductos={buscarProductos} initialValue={edicion?.tipo === 'producto' ? edicion : undefined} onSubmit={guardar} onCancel={edicion ? cancelarEdicion : undefined} /> : null}
        </div>

        <ResumenDatosHidricos
          registros={registros}
          onEditar={(registro) => {
            setTipo(registro.tipo)
            setEdicion(registro)
          }}
          onEliminar={onEliminar}
          onLimpiarTodos={onLimpiarTodos}
          onEmpezarDeNuevo={onEmpezarDeNuevo}
          limpiando={limpiando}
        />
      </div>
      {mensaje ? <p className="hidrica-exito" role="status" aria-live="polite">{mensaje}</p> : null}
    </section>
  )
}
