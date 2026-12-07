import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import GuiaCaracterizacion from '../src/pages/Calculos/components/GuiaCaracterizacion'
import { agregarDescripcion, ajustarFuente, nuevaCaracterizacion } from '../src/pages/Asistente/motor/conversacion'
import type { OpcionesPapel } from '../src/services/papelesService'

afterEach(cleanup)

const OPCIONES: OpcionesPapel = {
  actividades: [],
  fuentes: [],
  alcances: [
    { id: '1', nombre: 'Alcance 1', detalle: 'ALC1' },
    { id: '2', nombre: 'Alcance 2', detalle: 'ALC2' },
  ],
  unidades: [],
  actividadesEmision: [{ id: '5', codigo: 'B1', nombre: 'Electricidad', alcanceId: '2', alcanceCodigo: 'ALC2' }],
  subcategorias: [],
  vinculos: [],
}

function guiaConElectricidad() {
  let c = agregarDescripcion(nuevaCaracterizacion('empresa'), 'Usamos mucha electricidad en la planta')
  c = ajustarFuente(c, 'electricidad', { estado: 'confirmada' }, 'Confirmó la electricidad.')
  return c
}

describe('Guía dentro del Procedimiento', () => {
  it('lleva el alcance y la actividad del catálogo al formulario', () => {
    const alAplicar = vi.fn()
    render(
      <GuiaCaracterizacion
        guia={guiaConElectricidad()}
        opciones={OPCIONES}
        actividadesRegistradas={new Set()}
        onAplicar={alAplicar}
      />,
    )

    expect(screen.getByText('0 de 1 fuentes con datos registrados')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Electricidad/ }))
    expect(alAplicar).toHaveBeenCalledWith('2', '5')
  })

  it('marca como "con datos" la fuente que ya tiene un registro activo', () => {
    render(
      <GuiaCaracterizacion
        guia={guiaConElectricidad()}
        opciones={OPCIONES}
        actividadesRegistradas={new Set(['B1'])}
        onAplicar={() => undefined}
      />,
    )
    expect(screen.getByText('1 de 1 fuentes con datos registrados')).toBeTruthy()
    expect(screen.getByText('Con datos')).toBeTruthy()
  })

  it('no inventa nada si el catálogo no tiene la actividad', () => {
    render(
      <GuiaCaracterizacion
        guia={guiaConElectricidad()}
        opciones={{ ...OPCIONES, actividadesEmision: [] }}
        actividadesRegistradas={new Set()}
        onAplicar={() => undefined}
      />,
    )
    expect(screen.getByText(/No encontramos una actividad o fuente equivalente/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Electricidad/ })).toBeNull()
  })
})
