import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { DatosProducto, ProductoCatalogoHidrico, RegistroProducto } from '../../../../types/hidricos'
import CampoHidrico from './CampoHidrico'
import { factorHidricoCompleto } from './productoFactor'
import './hidrica.css'

interface Props {
  productos?: ProductoCatalogoHidrico[]
  buscarProductos?: (texto: string) => Promise<ProductoCatalogoHidrico[]>
  initialValue?: RegistroProducto
  onSubmit: (datos: DatosProducto) => void
  onCancel?: () => void
}

type Valores = {
  productoId: string
  cantidad: string
}
type ClaveValor = keyof Valores

const VACIO: Valores = { productoId: '', cantidad: '' }

function desdeRegistro(registro: RegistroProducto): ProductoCatalogoHidrico {
  return {
    id: registro.productoId, producto: registro.producto, categoria: registro.categoria,
    presentacion: registro.presentacion, unidad: registro.unidad, paisOrigen: registro.paisOrigen,
    regionProcedencia: registro.regionProcedencia, factor: registro.factor,
  }
}

export default function FormularioProducto({ productos = [], buscarProductos, initialValue, onSubmit, onCancel }: Props) {
  const [valores, setValores] = useState<Valores>(VACIO)
  const [errores, setErrores] = useState<Partial<Record<ClaveValor, string>>>({})
  const [busqueda, setBusqueda] = useState('')
  const [errorBusqueda, setErrorBusqueda] = useState('')
  const [resultadosRemotos, setResultadosRemotos] = useState<ProductoCatalogoHidrico[] | null>(null)
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    setValores(initialValue ? {
      productoId: initialValue.productoId,
      cantidad: String(initialValue.cantidad),
    } : VACIO)
    setBusqueda(initialValue?.producto ?? '')
    setErrores({})
    setErrorBusqueda('')
    setResultadosRemotos(null)
  }, [initialValue])

  const catalogo = useMemo(() => {
    const lista = resultadosRemotos ?? productos
    if (initialValue && !lista.some((item) => item.id === initialValue.productoId)) return [desdeRegistro(initialValue), ...lista]
    return lista
  }, [productos, resultadosRemotos, initialValue])

  const productoSeleccionado = catalogo.find((p) => p.id === valores.productoId)
  const origen = productoSeleccionado
    ? [productoSeleccionado.regionProcedencia, productoSeleccionado.paisOrigen].filter(Boolean).join(' - ')
    : ''

  function cambiar(campo: ClaveValor, valor: string) {
    setValores((actual) => ({ ...actual, [campo]: valor }))
    setErrores((actual) => ({ ...actual, [campo]: undefined }))
  }

  async function buscar() {
    const texto = busqueda.trim()
    if (!texto) {
      setErrorBusqueda('Escribe el nombre del producto que deseas buscar.')
      return
    }
    setErrorBusqueda('')
    if (!buscarProductos) {
      const termino = texto.toLocaleLowerCase()
      setResultadosRemotos(productos.filter((item) => `${item.producto} ${item.categoria}`.toLocaleLowerCase().includes(termino)))
      return
    }
    setCargando(true)
    try {
      setResultadosRemotos(await buscarProductos(texto))
    } catch (fallo) {
      setErrorBusqueda(fallo instanceof Error ? fallo.message : 'No se pudo consultar el catálogo de productos.')
      setResultadosRemotos([])
    } finally {
      setCargando(false)
    }
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const fallos: Partial<Record<ClaveValor, string>> = {}

    if (!productoSeleccionado) fallos.productoId = 'Selecciona un producto del catálogo.'
    if (!valores.cantidad.trim()) fallos.cantidad = 'Este campo es obligatorio.'
    else if (!Number.isFinite(Number(valores.cantidad)) || Number(valores.cantidad) <= 0) fallos.cantidad = 'Ingresa una cantidad mayor a 0.'

    setErrores(fallos)
    if (Object.keys(fallos).length || !productoSeleccionado) return

    onSubmit({
      tipo: 'producto',
      productoId: productoSeleccionado.id,
      producto: productoSeleccionado.producto,
      categoria: productoSeleccionado.categoria,
      presentacion: productoSeleccionado.presentacion,
      cantidad: Number(valores.cantidad),
      unidad: productoSeleccionado.unidad,
      paisOrigen: productoSeleccionado.paisOrigen,
      regionProcedencia: productoSeleccionado.regionProcedencia,
      factor: productoSeleccionado.factor,
    })
  }

  return (
    <form className="hidrica-formulario" aria-label="Formulario de productos" onSubmit={enviar} noValidate>
      <CampoHidrico id="producto-busqueda" etiqueta="Buscar producto" obligatorio={false} pista="Filtro para encontrar el insumo o materia prima en el catálogo." ayuda="Busca por nombre o categoría en el catálogo de productos hídricos." error={errorBusqueda || undefined}>
        <div className="hidrica-busqueda">
          <input
            id="producto-busqueda"
            placeholder="Ej: Arroz"
            value={busqueda}
            onChange={(e) => { setBusqueda(e.target.value); setErrorBusqueda('') }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void buscar() } }}
          />
          <button type="button" className="hidrica-boton hidrica-boton--secundario" onClick={() => void buscar()} disabled={cargando}>
            {cargando ? 'Buscando…' : 'Buscar'}
          </button>
        </div>
      </CampoHidrico>

      <CampoHidrico id="producto-seleccion" etiqueta="Producto y presentación" pista="Selecciona la opción exacta que te arroje el catálogo." error={errores.productoId}>
        <select id="producto-seleccion" value={valores.productoId} onChange={(e) => cambiar('productoId', e.target.value)} aria-invalid={Boolean(errores.productoId)}>
          <option value="" disabled>Selecciona un producto del catálogo</option>
          {catalogo.map((p) => (
            <option key={p.id} value={p.id}>{p.producto} ({p.presentacion})</option>
          ))}
        </select>
      </CampoHidrico>

      {resultadosRemotos?.length === 0 && !errorBusqueda ? (
        <p className="hidrica-vacio" role="status">No se encontraron productos para esa búsqueda. Un administrador puede crearlos en Gestión › Catálogos › Productos hídricos.</p>
      ) : null}
      {!productos.length && !buscarProductos ? (
        <p className="hidrica-vacio">No se conectó un catálogo de productos hídricos.</p>
      ) : null}

      <CampoHidrico id="producto-cantidad" etiqueta="Cantidad" pista="Número de unidades o peso del insumo utilizado en el período." error={errores.cantidad}>
        <div className="hidrica-input-unidad">
          <input id="producto-cantidad" type="number" min="0.01" step="any" inputMode="decimal" value={valores.cantidad} onChange={(e) => cambiar('cantidad', e.target.value)} aria-invalid={Boolean(errores.cantidad)} />
          <div className="hidrica-unidad-bloqueada">{productoSeleccionado ? productoSeleccionado.unidad : 'Unidad'}</div>
        </div>
      </CampoHidrico>

      {productoSeleccionado && (
        <div className="hidrica-producto-detalle">
          <dl>
            <div>
              <dt>Categoría</dt>
              <dd>{productoSeleccionado.categoria}</dd>
            </div>
            <div>
              <dt>Origen</dt>
              <dd>{origen || 'Sin origen declarado'}</dd>
            </div>
          </dl>
          {factorHidricoCompleto(productoSeleccionado.factor) ? (
            <div className="hidrica-factor">
              <span>Factor de huella (solo lectura): <strong>{productoSeleccionado.factor.valor} {productoSeleccionado.factor.unidadSalida}/{productoSeleccionado.factor.unidadEntrada}</strong></span>
              <small>Fuente: {productoSeleccionado.factor.fuente}{productoSeleccionado.factor.referencia ? ` (${productoSeleccionado.factor.referencia})` : ''}</small>
            </div>
          ) : (
            <p className="hidrica-aviso" role="status">Este producto no tiene un factor aprobado y vigente. Se puede registrar, pero quedará pendiente y no suma a la huella.</p>
          )}
        </div>
      )}

      <div className="hidrica-acciones">
        {onCancel ? <button type="button" className="hidrica-boton hidrica-boton--secundario" onClick={onCancel}>Cancelar edición</button> : null}
        <button type="submit" className="hidrica-boton hidrica-boton--primario">{initialValue ? 'Guardar cambios' : 'Agregar producto'}</button>
      </div>
    </form>
  )
}
