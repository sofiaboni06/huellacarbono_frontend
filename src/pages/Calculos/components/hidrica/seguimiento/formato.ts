export function formatoM3(valor: number): string {
  return `${valor.toLocaleString('es-CO', { maximumFractionDigits: 2 })} m³`
}
