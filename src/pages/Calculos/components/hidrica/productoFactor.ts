import type { FactorProductoHidrico } from '../../../../types/hidricos'

/** Solo considera utilizable un factor con valor, unidades y procedencia completos. */
export function factorHidricoCompleto(factor: FactorProductoHidrico | null | undefined): factor is FactorProductoHidrico {
  return Boolean(
    factor?.id.trim()
    && factor.valor.trim()
    && Number.isFinite(Number(factor.valor))
    && Number(factor.valor) >= 0
    && factor.unidadEntrada.trim()
    && factor.unidadSalida.trim()
    && factor.fuente.trim()
    && factor.referencia.trim(),
  )
}
