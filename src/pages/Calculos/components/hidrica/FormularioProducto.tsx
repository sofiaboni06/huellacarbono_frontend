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

function desdeRegistro(registro: RegistroProducto): ProductoCatalogoHidrico {
  return {
    id: registro.productoId, producto: registro.producto, categoria: registro.categoria,
    presentacion: registro.presentacion, unidad: registro.unidad, paisOrigen: registro.paisOrigen,
    regionProcedencia: registro.regionProcedencia, factor: registro.factor,
  }
}

export default function FormularioProducto({ productos = [], buscarProductos, initialValue, onSubmit, onCancel }: Props) {
  const [busqueda, setBusqueda] = useState('')
  const [resultadosRemotos, setResultadosRemotos] = useState<ProductoCatalogoHidrico[] | null>(null)
  const [productoId, setProductoId] = useState('')
  const [cantidad, setCantidad] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    if (initialValue) {
      setProductoId(initialValue.productoId)
      setBusqueda(initialValue.producto)
      setCantidad(String(initialValue.cantidad))
      setError('')
    } else {
      setProductoId('')
      setBusqueda('')
      setCantidad('')
      setError('')
    }
    setResultadosRemotos(null)
  }, [initialValue])

  const catalogo = useMemo(() => {
    const lista = resultadosRemotos ?? productos
    if (initialValue && !lista.some((item) => item.id === initialValue.productoId)) return [desdeRegistro(initialValue), ...lista]
    return lista
  }, [productos, resultadosRemotos, initialValue])
  const producto = catalogo.find((item) => item.id === productoId)

  async function buscar() {
    const texto = busqueda.trim()
    if (!texto) {
      setError('Escribe el nombre del producto que deseas buscar.')
      return
    }
    setError('')
    if (!buscarProductos) {
      setResultadosRemotos(productos.filter((item) => `${item.producto} ${item.categoria}`.toLocaleLowerCase().includes(texto.toLocaleLowerCase())))
      return
    }
    setCargando(true)
    try {
      setResultadosRemotos(await buscarProductos(texto))
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : 'No se pudo consultar el catálogo de productos.')
      setResultadosRemotos([])
    } finally {
      setCargando(false)
    }
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!producto) {
      setError('Busca y selecciona un producto del catálogo disponible.')
      return
    }
    if (!productoId.trim() || !producto.categoria.trim() || !producto.presentacion.trim() || !producto.unidad.trim() || !producto.paisOrigen.trim() || !producto.regionProcedencia.trim()) {
      setError('El catálogo no contiene todos los datos de procedencia y presentación requeridos. El registro no se guardó.')
      return
    }
    if (!cantidad.trim() || !Number.isFinite(Number(cantidad))) {
      setError('Ingresa una cantidad numérica válida.')
      return
    }
    if (Number(cantidad) <= 0) {
      setError('La cantidad debe ser mayor que cero.')
      return
    }
    setError('')
    onSubmit({
      tipo: 'producto', productoId: producto.id, producto: producto.producto, categoria: producto.categoria,
      presentacion: producto.presentacion, cantidad: Number(cantidad), unidad: producto.unidad,
      paisOrigen: producto.paisOrigen, regionProcedencia: producto.regionProcedencia, factor: producto.factor,
    })
  }

  return (
    <form className="hidrica-formulario" aria-label="Formulario de producto hídrico" onSubmit={enviar} noValidate>
      <p className="hidrica-ayuda-general">Los productos y factores deben venir del catálogo oficial. El factor es de solo lectura; si el catálogo no ofrece uno, el registro se guardará como pendiente.</p>
      <div className="hidrica-busqueda">
        <CampoHidrico id="producto-busqueda" etiqueta="Buscar producto" ayuda="Busca por nombre o categoría en el catálogo recibido." error={error.toLowerCase().includes('cantidad') ? undefined : error}>
          <input id="producto-busqueda" value={busqueda} onChange={(e) => {
            setBusqueda(e.target.value)
            setError('')
          }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void buscar() } }} />
        </CampoHidrico>
        <button type="button" className="hidrica-boton hidrica-boton--secundario" onClick={() => void buscar()} disabled={cargando}>
          {cargando ? 'Buscando…' : 'Buscar'}
        </button>
      </div>

      <CampoHidrico id="producto-seleccion" etiqueta="Producto y presentación">
        <select id="producto-seleccion" value={productoId} onChange={(e) => {
          setProductoId(e.target.value)
          setError('')
        }}>
          <option value="">Selecciona un producto del catálogo</option>
          {catalogo.map((item) => <option key={item.id} value={item.id}>{item.producto} · {item.presentacion}</option>)}
        </select>
      </CampoHidrico>

      {producto ? (
        <section className="hidrica-producto-detalle" aria-label="Detalle del producto del catálogo">
          <dl>
            <div><dt>Categoría</dt><dd>{producto.categoria}</dd></div>
            <div><dt>Unidad</dt><dd>{producto.unidad}</dd></div>
            <div><dt>País de origen</dt><dd>{producto.paisOrigen}</dd></div>
            <div><dt>Región de procedencia</dt><dd>{producto.regionProcedencia}</dd></div>
          </dl>
          {factorHidricoCompleto(producto.factor) ? (
            <div className="hidrica-factor">
              <strong>Factor del catálogo (solo lectura)</strong>
              <span>{producto.factor.valor} {producto.factor.unidadSalida}/{producto.factor.unidadEntrada}</span>
              <small>{producto.factor.fuente}{producto.factor.region ? ` · ${producto.factor.region}` : ''}</small>
              {producto.factor.referencia ? <small>Referencia: {producto.factor.referencia}</small> : null}
            </div>
          ) : (
            <p className="hidrica-aviso" role="status">El producto no tiene un factor oficial completo en el catálogo. Se podrá registrar para revisión, pero quedará pendiente y no representa un cálculo.</p>
          )}
        </section>
      ) : null}

      {!productos.length && !buscarProductos ? <p className="hidrica-vacio">No se conectó un catálogo de productos hídricos. No se muestran productos ni factores de ejemplo.</p> : null}
      {resultadosRemotos?.length === 0 && !error ? <p className="hidrica-vacio" role="status">No se encontraron productos para esa búsqueda.</p> : null}

      <CampoHidrico id="producto-cantidad" etiqueta="Cantidad" error={error && error.includes('cantidad') ? error : undefined}>
        <div className="hidrica-input-unidad">
          <input id="producto-cantidad" type="number" min="0" step="any" inputMode="decimal" value={cantidad} onChange={(e) => {
            setCantidad(e.target.value)
            if (error.includes('cantidad')) setError('')
          }} aria-invalid={Boolean(error.includes('cantidad'))} />
          <span className="hidrica-unidad-bloqueada">{producto?.unidad ?? 'Unidad del catálogo'}</span>
        </div>
      </CampoHidrico>
      <div className="hidrica-acciones">
        {onCancel ? <button type="button" className="hidrica-boton hidrica-boton--secundario" onClick={onCancel}>Cancelar edición</button> : null}
        <button type="submit" className="hidrica-boton hidrica-boton--primario" disabled={!producto}>
          {initialValue ? 'Guardar cambios' : 'Agregar producto'}
        </button>
      </div>
    </form>
  )
}
