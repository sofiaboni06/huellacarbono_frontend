export default function SelectorTipoGrafica<T extends string>({
  id,
  titulo,
  valor,
  opciones,
  onCambiar,
}: {
  id: string
  titulo: string
  valor: T
  opciones: readonly { valor: T; etiqueta: string }[]
  onCambiar: (valor: T) => void
}) {
  return (
    <div className="est-tipo">
      <label htmlFor={id}>Gráfica</label>
      <select
        id={id}
        className="vst-select est-tipo-select"
        value={valor}
        aria-label={`Tipo de gráfica: ${titulo}`}
        onChange={(evento) => onCambiar(evento.target.value as T)}
      >
        {opciones.map((opcion) => (
          <option key={opcion.valor} value={opcion.valor}>
            {opcion.etiqueta}
          </option>
        ))}
      </select>
    </div>
  )
}
