import { Leaf, Target } from 'lucide-react'

const PROPOSITOS = [
  {
    titulo: 'Nuestra misión',
    texto:
      'Facilitar el cálculo y la evaluación de la huella de carbono y la huella hídrica mediante herramientas digitales que promuevan la gestión ambiental y la toma de decisiones sostenibles.',
    Icono: Target,
  },
  {
    titulo: 'Nuestra visión',
    texto:
      'Ser una plataforma referente en la gestión de la huella de carbono y del agua, impulsando la conciencia ambiental y las prácticas sostenibles en las organizaciones.',
    Icono: Leaf,
  },
]

export default function PropositoGeova() {
  return (
    <section className="ld-proposito" aria-labelledby="ld-proposito-titulo">
      <div className="ld-contenedor">
        <header className="ld-proposito__cabecera" data-revelar>
          <p className="ld-kicker ld-kicker--centro">
            <i aria-hidden="true" /> Nuestra misión y visión
          </p>
          <h2 id="ld-proposito-titulo">Nuestro propósito</h2>
        </header>

        <div className="ld-proposito__tarjetas">
          {PROPOSITOS.map(({ titulo, texto, Icono }) => (
            <article className="ld-proposito__tarjeta" key={titulo} data-revelar>
              <div className="ld-proposito__tarjeta-cabecera">
                <span className="ld-proposito__icono" aria-hidden="true">
                  <Icono size={25} strokeWidth={1.9} />
                </span>
                <h3>{titulo}</h3>
              </div>
              <p>{texto}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
