import { ChevronDown, Mail } from 'lucide-react'

const PREGUNTAS = [
  {
    pregunta: '¿Qué es la huella de carbono?',
    respuesta:
      'Es la cantidad de gases de efecto invernadero que genera una organización, expresada en toneladas de CO₂ equivalente (t CO₂e). SIGECA la calcula a partir de tus datos de actividad, como consumo de energía, combustibles o viajes, y de factores de emisión.',
  },
  {
    pregunta: '¿Qué es la huella hídrica?',
    respuesta:
      'Es el volumen de agua que usan y contaminan tus procesos. Se divide en agua azul (superficial y subterránea), agua verde (lluvia que aprovechan los cultivos) y agua gris (la necesaria para diluir contaminantes).',
  },
  {
    pregunta: '¿Qué son los alcances 1, 2 y 3?',
    respuesta:
      'Son la forma de clasificar las emisiones de carbono: el alcance 1 son emisiones directas, como combustibles propios; el alcance 2, la electricidad comprada; y el alcance 3, otras emisiones indirectas de la cadena de valor.',
  },
  {
    pregunta: '¿Quién puede usar SIGECA?',
    respuesta:
      'Los centros de formación y las organizaciones registradas. Cada persona entra con las credenciales que le asigna su administrador y ve solo los módulos que permite su rol.',
  },
  {
    pregunta: '¿Puedo ver la evolución y descargar reportes?',
    respuesta:
      'Sí. Los reportes muestran tus resultados con gráficas y puedes descargarlos. En huella hídrica también tienes histórico por períodos, metas de reducción y alertas.',
  },
  {
    pregunta: '¿Necesito instalar algo?',
    respuesta:
      'No. SIGECA funciona desde el navegador, en computador o celular. Solo necesitas tu cuenta para iniciar sesión.',
  },
]

const CORREO = 'fabricasoftwarectpi@misena.edu.co'

export default function PreguntasFrecuentes() {
  return (
    <section className="ld-faq" id="preguntas" aria-labelledby="ld-faq-titulo">
      <div className="ld-contenedor ld-faq__interno">
        <header className="ld-faq__cabecera" data-revelar>
          <h2 id="ld-faq-titulo">Preguntas frecuentes</h2>
          <p>Lo esencial para empezar a medir tu impacto ambiental.</p>
          <a className="ld-faq__contacto" href={`mailto:${CORREO}`}>
            <Mail size={17} strokeWidth={2.1} aria-hidden="true" />
            <span>
              <small>¿Tienes otra pregunta?</small>
              Escríbenos
            </span>
          </a>
        </header>

        <div className="ld-faq__lista" data-revelar>
          {PREGUNTAS.map(({ pregunta, respuesta }, i) => (
            <details className="ld-faq__item" key={pregunta} name="ld-faq" open={i === 0}>
              <summary>
                {pregunta}
                <ChevronDown className="ld-faq__flecha" size={18} strokeWidth={2.4} aria-hidden="true" />
              </summary>
              <p>{respuesta}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
