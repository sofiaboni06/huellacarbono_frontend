import { useMemo, useState } from 'react'
import type { RegistroDatoHidrico, TipoRegistroHidrico } from '../../../../types/hidricos'
import './hidrica.css'

interface Props {
  registros: RegistroDatoHidrico[]
  onEditar: (registro: RegistroDatoHidrico) => void
  onEliminar: (id: string) => void
  /** Quita todos los registros de la captura (conserva org/sede/periodo). */
  onLimpiarTodos?: () => void
  /** Vuelve al paso 1 y deja el asistente listo para un cálculo nuevo. */
  onEmpezarDeNuevo?: () => void
  limpiando?: boolean
}

const TITULO: Record<RegistroDatoHidrico['tipo'], string> = {
  verde: 'Verde',
  azul: 'Azul',
  gris: 'Gris',
  producto: 'Producto',
}

const FILTROS: { id: 'todos' | TipoRegistroHidrico; etiqueta: string }[] = [
  { id: 'todos', etiqueta: 'Todos' },
  { id: 'verde', etiqueta: 'Verde' },
  { id: 'azul', etiqueta: 'Azul' },
  { id: 'gris', etiqueta: 'Gris' },
  { id: 'producto', etiqueta: 'Producto' },
]

const ETIQUETAS: Record<string, string> = {
  cultivo: 'Cultivo',
  areaCultivada: 'Área cultivada',
  unidadArea: 'Unidad de área',
  et0: 'ET0',
  kc: 'Kc',
  precipitacionEfectiva: 'Precipitación efectiva (mm/ciclo)',
  evapotranspiracionVerde: 'Evapotranspiración verde (mm/ciclo)',
  cicloProductivo: 'Ciclo productivo',
  rendimiento: 'Rendimiento',
  unidadRendimiento: 'Unidad de rendimiento',
  actividad: 'Actividad',
  origenAgua: 'Origen del agua',
  volumenCaptado: 'Volumen captado',
  unidadVolumen: 'Unidad de volumen',
  evaporacion: 'Evaporación',
  cantidadIncorporada: 'Cantidad incorporada',
  volumenRetornado: 'Volumen retornado',
  cuencaOrigen: 'Cuenca de origen',
  lugarDescarga: 'Lugar de descarga',
  fecha: 'Fecha',
  cuerpoReceptor: 'Cuerpo receptor',
  volumenVertimiento: 'Volumen de vertimiento',
  contaminante: 'Contaminante',
  concentracion: 'Concentración',
  concentracionNatural: 'Concentración natural',
  criterioCalidadAmbiental: 'Criterio de calidad ambiental',
  unidadConcentracion: 'Unidad de concentración',
  fuenteDocumental: 'Fuente documental',
  soporteLaboratorio: 'Soporte de laboratorio',
  producto: 'Producto',
  categoria: 'Categoría',
  presentacion: 'Presentación',
  cantidad: 'Cantidad',
  unidad: 'Unidad',
  paisOrigen: 'País de origen',
  regionProcedencia: 'Región de procedencia',
  factor: 'Factor del catálogo',
}

function nombreRegistro(registro: RegistroDatoHidrico) {
  if (registro.tipo === 'verde') return registro.cultivo
  if (registro.tipo === 'producto') return registro.producto
  return registro.actividad
}

function cantidadRegistro(registro: RegistroDatoHidrico) {
  switch (registro.tipo) {
    case 'verde':
      return `${registro.areaCultivada} ${registro.unidadArea}`
    case 'azul':
      return `${registro.volumenCaptado} ${registro.unidadVolumen}`
    case 'gris':
      return `${registro.volumenVertimiento} ${registro.unidadVolumen}`
    case 'producto':
      return `${registro.cantidad} ${registro.unidad}`
  }
}

function detalleCorto(registro: RegistroDatoHidrico) {
  if (registro.tipo === 'verde') return registro.cicloProductivo || '—'
  if (registro.tipo === 'azul') return registro.origenAgua || '—'
  if (registro.tipo === 'gris') return registro.contaminante || '—'
  return registro.presentacion || registro.categoria || '—'
}

function estadoLegible(registro: RegistroDatoHidrico) {
  if (registro.estado === 'validado') return 'Validado en captura'
  if (registro.tipo === 'producto' && !registro.factor) return 'Pendiente de factor oficial'
  if (registro.tipo === 'gris' && !registro.soporteLaboratorio) return 'Pendiente de soporte de laboratorio'
  return 'Pendiente de revisión'
}

function mostrar(valor: unknown): string {
  if (valor instanceof File) return valor.name
  if (valor === null || valor === undefined || valor === '') return '—'
  if (typeof valor === 'object') {
    const factor = valor as {
      valor?: string
      unidadEntrada?: string
      unidadSalida?: string
      fuente?: string
    }
    if ('valor' in factor) {
      return factor.valor
        ? `${factor.valor} ${factor.unidadSalida ?? ''}/${factor.unidadEntrada ?? ''} · ${factor.fuente ?? ''}`
        : 'No disponible'
    }
    return '—'
  }
  return String(valor)
}

function detalles(registro: RegistroDatoHidrico) {
  return Object.entries(registro)
    .filter(([clave]) => !['id', 'tipo', 'estado', 'fechaRegistro'].includes(clave))
    .map(([clave, valor]) => [ETIQUETAS[clave] ?? clave, mostrar(valor)] as const)
}

export default function ResumenDatosHidricos({
  registros,
  onEditar,
  onEliminar,
  onLimpiarTodos,
  onEmpezarDeNuevo,
  limpiando = false,
}: Props) {
  const [filtro, setFiltro] = useState<'todos' | TipoRegistroHidrico>('todos')
  const [consultando, setConsultando] = useState<string | null>(null)
  const [confirmando, setConfirmando] = useState<string | null>(null)

  const conteos = useMemo(() => {
    const base = { todos: registros.length, verde: 0, azul: 0, gris: 0, producto: 0 }
    for (const registro of registros) base[registro.tipo] += 1
    return base
  }, [registros])

  const visibles = useMemo(
    () => (filtro === 'todos' ? registros : registros.filter((item) => item.tipo === filtro)),
    [registros, filtro],
  )

  const accionesMasivas = (onLimpiarTodos || onEmpezarDeNuevo) && (
    <div className="hidrica-resumen__acciones-masivas">
      {onLimpiarTodos && registros.length > 0 ? (
        <button
          type="button"
          className="hidrica-boton hidrica-boton--secundario"
          disabled={limpiando}
          onClick={onLimpiarTodos}
        >
          {limpiando ? 'Quitando…' : 'Quitar todos'}
        </button>
      ) : null}
      {onEmpezarDeNuevo ? (
        <button
          type="button"
          className="hidrica-boton hidrica-boton--primario"
          disabled={limpiando}
          onClick={onEmpezarDeNuevo}
        >
          Empezar de nuevo
        </button>
      ) : null}
    </div>
  )

  if (!registros.length) {
    return (
      <section className="hidrica-resumen" aria-labelledby="hidrica-resumen-titulo">
        <div className="hidrica-resumen__cabecera">
          <h3 id="hidrica-resumen-titulo">Registros agregados</h3>
          {accionesMasivas}
        </div>
        <div className="hidrica-vacio" role="status">
          Aún no hay registros. Completa uno de los formularios para agregar información hídrica.
        </div>
      </section>
    )
  }

  return (
    <section className="hidrica-resumen" aria-labelledby="hidrica-resumen-titulo">
      <div className="hidrica-resumen__cabecera">
        <h3 id="hidrica-resumen-titulo">
          Registros agregados <span>({registros.length})</span>
        </h3>
        <div className="hidrica-resumen__herramientas">
          <div className="hidrica-resumen__filtros" role="toolbar" aria-label="Filtrar por tipo">
            {FILTROS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`hidrica-filtro${filtro === item.id ? ' activa' : ''}${item.id !== 'todos' ? ` hidrica-filtro--${item.id}` : ''}`}
                aria-pressed={filtro === item.id}
                onClick={() => setFiltro(item.id)}
              >
                {item.etiqueta}
                <span>{conteos[item.id]}</span>
              </button>
            ))}
          </div>
          {accionesMasivas}
        </div>
      </div>

      <div className="hidrica-tabla-envoltura">
        <table className="hidrica-tabla">
          <thead>
            <tr>
              <th scope="col">Tipo</th>
              <th scope="col">Nombre</th>
              <th scope="col">Detalle</th>
              <th scope="col">Cantidad</th>
              <th scope="col">Estado</th>
              <th scope="col">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {visibles.length === 0 ? (
              <tr>
                <td colSpan={6} className="hidrica-tabla__vacio">
                  No hay registros de este tipo.
                </td>
              </tr>
            ) : (
              visibles.map((registro) => {
                const nombre = nombreRegistro(registro) || TITULO[registro.tipo]
                const abierto = consultando === registro.id
                const pideEliminar = confirmando === registro.id
                return (
                  <FragmentoFila
                    key={registro.id}
                    registro={registro}
                    nombre={nombre}
                    abierto={abierto}
                    pideEliminar={pideEliminar}
                    onConsultar={() => setConsultando(abierto ? null : registro.id)}
                    onEditar={() => {
                      setConfirmando(null)
                      onEditar(registro)
                    }}
                    onPedirEliminar={() => setConfirmando(registro.id)}
                    onConfirmarEliminar={() => {
                      onEliminar(registro.id)
                      setConfirmando(null)
                      if (consultando === registro.id) setConsultando(null)
                    }}
                    onCancelarEliminar={() => setConfirmando(null)}
                  />
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function FragmentoFila({
  registro,
  nombre,
  abierto,
  pideEliminar,
  onConsultar,
  onEditar,
  onPedirEliminar,
  onConfirmarEliminar,
  onCancelarEliminar,
}: {
  registro: RegistroDatoHidrico
  nombre: string
  abierto: boolean
  pideEliminar: boolean
  onConsultar: () => void
  onEditar: () => void
  onPedirEliminar: () => void
  onConfirmarEliminar: () => void
  onCancelarEliminar: () => void
}) {
  return (
    <>
      <tr className={`hidrica-tabla__fila hidrica-tabla__fila--${registro.tipo}${abierto ? ' abierta' : ''}`}>
        <td>
          <span className={`hidrica-tipo hidrica-tipo--${registro.tipo}`}>{TITULO[registro.tipo]}</span>
        </td>
        <td>
          <strong className="hidrica-tabla__nombre">{nombre}</strong>
        </td>
        <td>{detalleCorto(registro)}</td>
        <td>{cantidadRegistro(registro)}</td>
        <td>
          <span className={`hidrica-estado hidrica-estado--${registro.estado}`}>
            {estadoLegible(registro)}
          </span>
        </td>
        <td>
          <div className="hidrica-registro__acciones">
            <button type="button" className="hidrica-enlace" aria-expanded={abierto} onClick={onConsultar}>
              {abierto ? 'Ocultar detalle' : 'Consultar'}
            </button>
            <button type="button" className="hidrica-enlace" onClick={onEditar}>
              Editar
            </button>
            <button type="button" className="hidrica-enlace hidrica-enlace--peligro" onClick={onPedirEliminar}>
              Eliminar
            </button>
          </div>
        </td>
      </tr>
      {abierto ? (
        <tr className="hidrica-tabla__detalle">
          <td colSpan={6}>
            <dl className="hidrica-detalles">
              {detalles(registro).map(([etiqueta, valor]) => (
                <div key={etiqueta}>
                  <dt>{etiqueta}</dt>
                  <dd>{valor}</dd>
                </div>
              ))}
            </dl>
          </td>
        </tr>
      ) : null}
      {pideEliminar ? (
        <tr className="hidrica-tabla__detalle">
          <td colSpan={6}>
            <div className="hidrica-confirmacion" role="group" aria-label={`Confirmar eliminación de ${nombre}`}>
              <p>¿Eliminar este registro? Esta acción solo se confirmará al pulsar “Sí, eliminar”.</p>
              <button type="button" className="hidrica-boton hidrica-boton--peligro" onClick={onConfirmarEliminar}>
                Sí, eliminar
              </button>
              <button type="button" className="hidrica-boton hidrica-boton--secundario" onClick={onCancelarEliminar}>
                Cancelar
              </button>
            </div>
          </td>
        </tr>
      ) : null}
    </>
  )
}
