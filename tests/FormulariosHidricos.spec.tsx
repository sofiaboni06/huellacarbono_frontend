// @vitest-environment jsdom
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import FormularioAzul from '../src/pages/Calculos/components/hidrica/FormularioAzul'
import FormularioGris from '../src/pages/Calculos/components/hidrica/FormularioGris'
import FormularioProducto from '../src/pages/Calculos/components/hidrica/FormularioProducto'
import FormularioVerde from '../src/pages/Calculos/components/hidrica/FormularioVerde'
import RegistroDatoHidrico from '../src/pages/Calculos/components/hidrica/RegistroDatoHidrico'
import ResumenDatosHidricos from '../src/pages/Calculos/components/hidrica/ResumenDatosHidricos'
import type { ProductoCatalogoHidrico, RegistroDatoHidrico as TipoRegistroDatoHidrico, RegistroVerde } from '../src/types/hidricos'

afterEach(cleanup)

function cambiar(id: string, valor: string) {
  const campo = document.getElementById(id)
  if (!campo) throw new Error(`No se encontró el campo ${id}`)
  fireEvent.change(campo, { target: { value: valor } })
}

function completarVerde() {
  cambiar('verde-cultivo', 'Café')
  cambiar('verde-area', '2.5')
  cambiar('verde-et0', '120')
  cambiar('verde-kc', '0.8')
  cambiar('verde-precipitacion', '70')
  cambiar('verde-evapotranspiracion', '50')
  cambiar('verde-ciclo', '2026-I')
}

function completarAzul() {
  cambiar('azul-actividad', 'Lavado')
  cambiar('azul-origen', 'Acueducto')
  cambiar('azul-captado', '10')
  cambiar('azul-evaporacion', '1')
  cambiar('azul-incorporada', '2')
  cambiar('azul-retornado', '7')
  cambiar('azul-cuenca', 'Cuenca registrada')
  cambiar('azul-descarga', 'Punto registrado')
  cambiar('azul-fecha', '2026-06-01')
}

function completarGris() {
  cambiar('gris-actividad', 'Tratamiento')
  cambiar('gris-receptor', 'Cuerpo receptor')
  cambiar('gris-volumen', '5')
  cambiar('gris-contaminante', 'Contaminante reportado')
  cambiar('gris-concentracion', '2')
  cambiar('gris-concentracion-natural', '0.2')
  cambiar('gris-criterio', '1')
  cambiar('gris-fuente', 'Informe de laboratorio')
}

const productoSinFactor: ProductoCatalogoHidrico = {
  id: 'producto-1', producto: 'Producto de catálogo', categoria: 'Categoría oficial',
  presentacion: 'Presentación catalogada', unidad: 'kg', paisOrigen: 'País catalogado',
  regionProcedencia: 'Región catalogada', factor: null,
}

const registroVerde: RegistroVerde = {
  id: 'verde-1', tipo: 'verde', estado: 'validado', fechaRegistro: '2026-06-01T00:00:00.000Z',
  cultivo: 'Café', areaCultivada: 2, unidadArea: 'ha', et0: 100, kc: 0.8,
  precipitacionEfectiva: 60, evapotranspiracionVerde: 40, cicloProductivo: '2026-I',
}

describe('Formularios hídricos independientes', () => {
  it('registra datos verdes con valores numéricos y rendimiento opcional', () => {
    const onSubmit = vi.fn()
    render(<FormularioVerde onSubmit={onSubmit} />)
    completarVerde()
    cambiar('verde-rendimiento', '900')
    fireEvent.change(screen.getByLabelText('Unidad del rendimiento'), { target: { value: 'kg/ha' } })
    fireEvent.click(screen.getByRole('button', { name: 'Agregar registro verde' }))
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      tipo: 'verde', cultivo: 'Café', areaCultivada: 2.5, unidadArea: 'ha', et0: 120,
      kc: 0.8, precipitacionEfectiva: 70, evapotranspiracionVerde: 50,
      cicloProductivo: '2026-I', rendimiento: 900, unidadRendimiento: 'kg/ha',
    }))
  })

  it('impide guardar área negativa y muestra error', () => {
    const onSubmit = vi.fn()
    render(<FormularioVerde onSubmit={onSubmit} />)
    completarVerde()
    cambiar('verde-area', '-1')
    fireEvent.click(screen.getByRole('button', { name: 'Agregar registro verde' }))
    expect(screen.getByText('El valor no puede ser negativo.')).toBeTruthy()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('registra agua azul sin calcular el consumo y conserva una unidad común', () => {
    const onSubmit = vi.fn()
    const { container } = render(<FormularioAzul onSubmit={onSubmit} />)
    completarAzul()
    fireEvent.change(screen.getByLabelText('Unidad de volumen'), { target: { value: 'L' } })
    fireEvent.click(screen.getByRole('button', { name: 'Agregar registro azul' }))
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      tipo: 'azul', volumenCaptado: 10, evaporacion: 1, cantidadIncorporada: 2,
      volumenRetornado: 7, unidadVolumen: 'L', fecha: '2026-06-01',
    }))
    expect(container.textContent).toContain('el formulario no calcula ni infiere el consumo.')
  })

  it('rechaza una unidad de volumen que no pertenece a las opciones compatibles', () => {
    const onSubmit = vi.fn()
    render(<FormularioAzul onSubmit={onSubmit} />)
    completarAzul()
    fireEvent.change(screen.getByLabelText('Unidad de volumen'), { target: { value: 'gal' } })
    fireEvent.click(screen.getByRole('button', { name: 'Agregar registro azul' }))
    expect(screen.getByText('Selecciona una unidad válida.')).toBeTruthy()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('bloquea el registro gris si falta una medición indispensable', () => {
    const onSubmit = vi.fn()
    render(<FormularioGris onSubmit={onSubmit} />)
    completarGris()
    cambiar('gris-concentracion', '')
    fireEvent.click(screen.getByRole('button', { name: 'Agregar registro gris' }))
    expect(screen.getByText('Este campo es obligatorio.')).toBeTruthy()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('registra agua gris cuando están presentes mediciones, fuente y archivo permitido', () => {
    const onSubmit = vi.fn()
    render(<FormularioGris onSubmit={onSubmit} />)
    completarGris()
    const archivo = new File(['informe'], 'laboratorio.pdf', { type: 'application/pdf' })
    fireEvent.change(screen.getByLabelText(/Soporte de laboratorio/), { target: { files: [archivo] } })
    fireEvent.click(screen.getByRole('button', { name: 'Agregar registro gris' }))
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      tipo: 'gris', volumenVertimiento: 5, contaminante: 'Contaminante reportado',
      concentracion: 2, unidadConcentracion: 'mg/L', soporteLaboratorio: archivo,
    }))
  })

  it('busca productos del catálogo recibido y no permite editar su factor oficial', () => {
    const onSubmit = vi.fn()
    render(<FormularioProducto productos={[productoSinFactor]} onSubmit={onSubmit} />)
    cambiar('producto-busqueda', 'catálogo')
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    fireEvent.change(screen.getByLabelText(/Producto y presentación/), { target: { value: 'producto-1' } })
    cambiar('producto-cantidad', '8')
    expect(screen.queryByLabelText(/Factor/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Agregar producto' }))
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      tipo: 'producto', productoId: 'producto-1', cantidad: 8, unidad: 'kg', factor: null,
    }))
  })

  it('consulta un proveedor de catálogo real inyectado y presenta el factor como solo lectura', async () => {
    const factor = { id: 'factor-1', valor: '1.25', unidadEntrada: 'kg', unidadSalida: 'm³', fuente: 'Referencia catalogada', region: 'Región catalogada', referencia: 'Documento catalogado' }
    const productoConFactor = { ...productoSinFactor, factor }
    const buscarProductos = vi.fn().mockResolvedValue([productoConFactor])
    const onSubmit = vi.fn()
    render(<FormularioProducto buscarProductos={buscarProductos} onSubmit={onSubmit} />)
    cambiar('producto-busqueda', 'producto')
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    await screen.findByRole('option', { name: /Producto de catálogo/ })
    fireEvent.change(screen.getByLabelText(/Producto y presentación/), { target: { value: 'producto-1' } })
    expect(await screen.findByText('1.25 m³/kg')).toBeTruthy()
    expect(screen.getByText(/Referencia catalogada/)).toBeTruthy()
    cambiar('producto-cantidad', '3')
    fireEvent.click(screen.getByRole('button', { name: 'Agregar producto' }))
    expect(buscarProductos).toHaveBeenCalledWith('producto')
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ factor }))
  })

  it('no considera completo un factor vacío aunque venga con unidades y fuente', () => {
    const factor = { id: 'factor-vacio', valor: '', unidadEntrada: 'kg', unidadSalida: 'm³', fuente: 'Fuente', region: 'Región', referencia: 'Referencia' }
    const onSubmit = vi.fn()
    render(<RegistroDatoHidrico registros={[]} onAgregar={onSubmit} onActualizar={vi.fn()} onEliminar={vi.fn()} productos={[{ ...productoSinFactor, factor }]} />)
    fireEvent.click(screen.getByRole('button', { name: /Productos/ }))
    cambiar('producto-busqueda', 'Producto')
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    fireEvent.change(screen.getByLabelText(/Producto y presentación/), { target: { value: 'producto-1' } })
    cambiar('producto-cantidad', '1')
    fireEvent.click(screen.getByRole('button', { name: 'Agregar producto' }))
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ estado: 'pendiente', factor }))
  })
})

describe('Contenedor y resumen de datos hídricos', () => {
  it('envía a callbacks registros nuevos y marca pendiente si el producto carece de factor', () => {
    const onAgregar = vi.fn()
    render(<RegistroDatoHidrico registros={[]} onAgregar={onAgregar} onActualizar={vi.fn()} onEliminar={vi.fn()} productos={[productoSinFactor]} />)
    fireEvent.click(screen.getByRole('button', { name: /Productos/ }))
    cambiar('producto-busqueda', 'Producto')
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    fireEvent.change(screen.getByLabelText(/Producto y presentación/), { target: { value: 'producto-1' } })
    cambiar('producto-cantidad', '4')
    fireEvent.click(screen.getByRole('button', { name: 'Agregar producto' }))
    expect(onAgregar).toHaveBeenCalledWith(expect.objectContaining({
      tipo: 'producto', estado: 'pendiente', cantidad: 4, factor: null,
    }))
  })

  it('guarda medición gris completa sin soporte como pendiente y no como validada', () => {
    const onAgregar = vi.fn()
    render(<RegistroDatoHidrico registros={[]} onAgregar={onAgregar} onActualizar={vi.fn()} onEliminar={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /Agua gris/ }))
    completarGris()
    cambiar('gris-volumen', '5')
    fireEvent.click(screen.getByRole('button', { name: 'Agregar registro gris' }))
    expect(onAgregar).toHaveBeenCalledWith(expect.objectContaining({
      tipo: 'gris', estado: 'pendiente', soporteLaboratorio: null,
    }))
  })

  it('edita un registro existente y conserva su identidad en el callback', async () => {
    const onActualizar = vi.fn()
    render(<RegistroDatoHidrico registros={[registroVerde]} onAgregar={vi.fn()} onActualizar={onActualizar} onEliminar={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Editar' }))
    await screen.findByDisplayValue('Café')
    cambiar('verde-area', '3')
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(onActualizar).toHaveBeenCalledWith(expect.objectContaining({
      id: 'verde-1', tipo: 'verde', areaCultivada: 3, estado: 'validado',
    }))
  })

  it('confirma antes de eliminar y ejecuta el callback solo tras confirmación', () => {
    const onEliminar = vi.fn()
    const onEditar = vi.fn()
    render(<ResumenDatosHidricos registros={[registroVerde]} onEditar={onEditar} onEliminar={onEliminar} />)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }))
    expect(onEliminar).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Sí, eliminar' }))
    expect(onEliminar).toHaveBeenCalledWith('verde-1')
    fireEvent.click(screen.getByRole('button', { name: 'Editar' }))
    expect(onEditar).toHaveBeenCalledWith(registroVerde)
  })

  it('permite consultar el detalle y diferencia un registro pendiente', () => {
    const pendiente: TipoRegistroDatoHidrico = {
      id: 'producto-pendiente', tipo: 'producto', estado: 'pendiente', fechaRegistro: '2026-06-01T00:00:00Z',
      productoId: 'p1', producto: 'Producto', categoria: 'Categoría', presentacion: 'Presentación',
      cantidad: 1, unidad: 'kg', paisOrigen: 'País', regionProcedencia: 'Región', factor: null,
    }
    render(<ResumenDatosHidricos registros={[pendiente]} onEditar={vi.fn()} onEliminar={vi.fn()} />)
    expect(screen.getByText('Pendiente de factor oficial')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Consultar' }))
    expect(screen.getByText('Región')).toBeTruthy()
  })

  it('actualiza el resumen al integrar agregar, editar y eliminar en el estado padre', async () => {
    function IntegracionControlada() {
      const [registros, setRegistros] = useState<TipoRegistroDatoHidrico[]>([registroVerde])
      return <RegistroDatoHidrico
        registros={registros}
        onAgregar={(registro) => setRegistros((actuales) => [...actuales, registro])}
        onActualizar={(registro) => setRegistros((actuales) => actuales.map((actual) => actual.id === registro.id ? registro : actual))}
        onEliminar={(id) => setRegistros((actuales) => actuales.filter((registro) => registro.id !== id))}
      />
    }

    render(<IntegracionControlada />)
    fireEvent.click(screen.getByRole('button', { name: 'Editar' }))
    await screen.findByDisplayValue('Café')
    cambiar('verde-area', '3')
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(await screen.findByText('3 ha')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sí, eliminar' }))
    expect(await screen.findByText(/Aún no hay registros/)).toBeTruthy()
  })
})
