import type { DefinicionFuente, PorTipo, TipoEntidad } from './tipos.ts'

/**
 * Base de conocimiento del asistente: tipos de entidad y fuentes de emisión.
 *
 * Aquí NO hay factores, consumos ni resultados. Solo se describe qué preguntar,
 * cómo se clasifica cada caso y qué dato hay que reunir. Los factores, las
 * unidades y los cálculos salen siempre de los catálogos y del motor oficial.
 *
 * Criterios de alcance (GHG Protocol / ISO 14064-1, resumidos):
 *  1 · emisión directa de fuentes propias o controladas;
 *  2 · energía comprada (electricidad, vapor, calor o frío);
 *  3 · resto de la cadena de valor.
 */

export interface InfoEntidad {
  id: TipoEntidad
  titulo: string
  descripcion: string
  /** Cómo se llama a la entidad dentro de las preguntas. */
  sujeto: string
  placeholder: string
}

export const ENTIDADES: InfoEntidad[] = [
  {
    id: 'hogar',
    titulo: 'Mi hogar',
    descripcion: 'Casa o apartamento: energía, cocina, transporte y residuos del día a día.',
    sujeto: 'tu hogar',
    placeholder:
      'Ej. Vivimos cuatro personas en un apartamento, cocinamos con gas, tenemos un carro y una moto, y viajamos en avión una vez al año.',
  },
  {
    id: 'empresa',
    titulo: 'Mi empresa',
    descripcion: 'Producción, comercio o servicios: planta, flota, compras y proveedores.',
    sujeto: 'tu empresa',
    placeholder:
      'Ej. Tenemos una empresa que fabrica muebles. Usamos maquinaria eléctrica, vehículos para transportar productos y madera como materia prima.',
  },
  {
    id: 'organizacion',
    titulo: 'Mi organización o institución',
    descripcion: 'Colegio, universidad, entidad pública, fundación u ONG con varias sedes.',
    sujeto: 'tu organización',
    placeholder:
      'Ej. Somos un colegio con dos sedes, buses de ruta propios, aires acondicionados en las oficinas y una cafetería concesionada.',
  },
  {
    id: 'proyecto',
    titulo: 'Un proyecto o evento',
    descripcion: 'Congreso, feria, obra o campaña con fecha de inicio y de fin.',
    sujeto: 'tu proyecto o evento',
    placeholder:
      'Ej. Organizamos un congreso de dos días para 400 asistentes, con catering, hotel para los invitados y montaje de escenario.',
  },
]

export function infoEntidad(tipo: TipoEntidad): InfoEntidad {
  return ENTIDADES.find((item) => item.id === tipo) ?? ENTIDADES[1]
}

const TODOS: TipoEntidad[] = ['hogar', 'empresa', 'organizacion', 'proyecto']
const NEGOCIO: TipoEntidad[] = ['empresa', 'organizacion', 'proyecto']

const RAZON_1 =
  'Es una fuente propia o bajo tu control operativo: la emisión es directa (Alcance 1).'
const RAZON_2 =
  'Es energía comprada a un proveedor: la emisión ocurre donde se genera, pero la causa tu consumo (Alcance 2).'
const RAZON_3 =
  'La emisión ocurre en la cadena de valor, en actividades que otros controlan (Alcance 3).'

export const FUENTES: DefinicionFuente[] = [
  {
    id: 'electricidad',
    nombre: 'Electricidad comprada',
    icono: 'electricidad',
    aplicaA: TODOS,
    alcanceBase: 2,
    alcancesPermitidos: [2],
    claves: ['electric', 'energia', 'kwh', 'luz ', 'corriente', 'iluminacion', 'computador', 'tomacorriente'],
    pregunta: {
      base: '¿Se consume electricidad en las instalaciones?',
      hogar: '¿En tu hogar usan electricidad de la red (la factura de la luz)?',
    },
    porQue:
      'La electricidad suele ser una de las fuentes más grandes y es fácil de medir con la factura.',
    control: {
      pregunta: { base: '¿De dónde viene esa electricidad?' },
      porQue:
        'Según quién la genera cambia el alcance: la comprada es Alcance 2; la que produces tú, no.',
      pendienteSiNoSabe: 'Confirmar si la electricidad viene de la red o de una planta propia.',
      opciones: [
        {
          id: 'red',
          etiqueta: 'De la red, la paga un comercializador',
          detalle: 'Aparece en la factura de energía.',
          alcance: 2,
          razon: RAZON_2,
        },
        {
          id: 'mixta',
          etiqueta: 'De la red y también paneles solares propios',
          detalle: 'Solo cuenta lo que se compra a la red.',
          alcance: 2,
          razon: `${RAZON_2} La parte solar propia no genera emisión atribuible.`,
        },
        {
          id: 'planta',
          etiqueta: 'La generamos con una planta propia (diésel, gas)',
          detalle: 'Se mide el combustible que consume la planta.',
          alcance: null,
          deriva: 'combustion_fija',
          razon:
            'Si la generas tú, la emisión es por el combustible que quemas: se contabiliza en combustibles (Alcance 1), no como electricidad comprada.',
        },
        {
          id: 'solar',
          etiqueta: 'Solo con paneles solares propios',
          alcance: null,
          razon: 'La generación solar propia no emite gases en este inventario.',
        },
      ],
    },
    datos: ['Consumo mensual en kWh (factura de energía)', 'Periodo que cubre cada factura', 'Sede o contador al que corresponde'],
    unidades: 'kWh',
    explicacion:
      'La electricidad que compras a la red es Alcance 2: tú no la generas, pero tu consumo provoca emisiones en la central que la produce.',
    catalogo: ['electric', 'energia electrica'],
  },
  {
    id: 'vehiculos',
    nombre: 'Vehículos propios o controlados',
    icono: 'vehiculo',
    aplicaA: TODOS,
    alcanceBase: 1,
    alcancesPermitidos: [1, 3],
    claves: ['vehicul', 'camion', 'camioneta', 'flota', 'moto ', 'motos', 'motocicleta', 'carro', 'furgon', 'automovil', 'tractomula', 'bus ', 'buses', 'reparto'],
    pregunta: {
      base: '¿La organización usa vehículos (carros, camiones, motos, buses)?',
      hogar: '¿En tu hogar tienen carro o moto?',
      proyecto: '¿El proyecto usa vehículos propios o prestados (logística, transporte de equipos)?',
    },
    porQue:
      'Quemar combustible en vehículos produce emisiones directas, pero solo si el vehículo es tuyo o lo controlas.',
    control: {
      pregunta: {
        base: '¿Esos vehículos son propios o de un tercero?',
        hogar: '¿Ese vehículo es de tu hogar?',
      },
      porQue:
        'Si el vehículo es de un tercero que presta el servicio, la emisión es Alcance 3; si es tuyo, Alcance 1.',
      pendienteSiNoSabe: 'Confirmar si los vehículos son propios, arrendados o de un tercero.',
      opciones: [
        {
          id: 'propios',
          etiqueta: 'Son nuestros',
          detalle: 'Los compramos o están a nombre de la organización.',
          alcance: 1,
          razon: RAZON_1,
        },
        {
          id: 'arrendados',
          etiqueta: 'Los arrendamos y nosotros ponemos el combustible',
          detalle: 'Tenemos el control operativo del vehículo.',
          alcance: 1,
          razon: `${RAZON_1} Se asume control operativo: confírmalo en el contrato.`,
          requiereConfirmacion: true,
          pendiente: 'Verificar en el contrato de arrendamiento quién controla la operación del vehículo.',
        },
        {
          id: 'contratados',
          etiqueta: 'Contratamos a un tercero que presta el servicio',
          detalle: 'Una empresa de transporte con sus propios vehículos.',
          alcance: null,
          deriva: 'transporte_contratado',
          razon:
            'Si el vehículo y el combustible los maneja un tercero, la emisión no es directa: se contabiliza como transporte contratado (Alcance 3).',
        },
      ],
    },
    datos: ['Combustible por vehículo (gasolina, diésel, gas)', 'Galones o litros tanqueados en el periodo', 'Placa o identificador del vehículo'],
    unidades: 'galones, litros o kilómetros',
    explicacion:
      'Los vehículos que son tuyos o que controlas emiten CO₂ al quemar combustible: eso es Alcance 1. Si el vehículo es de un tercero, deja de ser Alcance 1.',
    catalogo: ['movil', 'vehicul', 'automotor', 'transporte'],
    siNoPregunta: 'transporte_contratado',
  },
  {
    id: 'combustion_fija',
    nombre: 'Combustibles en maquinaria, calderas y equipos',
    icono: 'combustion',
    aplicaA: TODOS,
    alcanceBase: 1,
    alcancesPermitidos: [1, 3],
    claves: ['caldera', 'horno', 'planta electrica', 'generador', 'diesel', 'acpm', 'gas natural', 'glp', 'propano', 'lena', 'estufa', 'combustible', 'secado', 'quemador'],
    clavesAmbiguas: ['maquinaria', 'equipos', 'cocina', 'cocinamos', 'calentador'],
    excluyeSiClausula: ['electric'],
    pregunta: {
      base: '¿Se queman combustibles en maquinaria, calderas, hornos o plantas eléctricas?',
      hogar: '¿Usan gas natural, GLP, leña u otro combustible para cocinar o calentar agua?',
    },
    porQue:
      'Cuando se quema un combustible en un equipo propio, la emisión es directa y se mide por la cantidad consumida.',
    control: {
      pregunta: { base: '¿Esos equipos son propios o están bajo tu control?' },
      porQue: 'Los equipos de un tercero fuera de tu control no cuentan como Alcance 1.',
      pendienteSiNoSabe: 'Confirmar si los equipos son propios o los opera un tercero.',
      opciones: [
        {
          id: 'propios',
          etiqueta: 'Sí, son nuestros o los operamos nosotros',
          alcance: 1,
          razon: RAZON_1,
        },
        {
          id: 'terceros',
          etiqueta: 'No, los opera un proveedor fuera de nuestro control',
          alcance: 3,
          razon:
            'El equipo y su operación son de un tercero: el combustible entra a la cadena de valor (Alcance 3).',
        },
      ],
    },
    datos: ['Tipo de combustible (diésel, gas natural, GLP, carbón, leña)', 'Cantidad consumida en el periodo', 'Equipo donde se consume'],
    unidades: 'galones, litros, m³ o kg',
    explicacion:
      'Calderas, hornos, plantas eléctricas y estufas producen emisiones directas al quemar combustible: es Alcance 1 si el equipo es tuyo.',
    catalogo: ['fija', 'estacionari', 'combustion', 'combustible', 'caldera'],
  },
  {
    id: 'refrigerantes',
    nombre: 'Fugas de refrigerantes',
    icono: 'refrigerante',
    aplicaA: TODOS,
    alcanceBase: 1,
    alcancesPermitidos: [1],
    claves: ['refrigerante', 'aire acondicionado', 'aires acondicionados', 'cuarto frio', 'cuartos frios', 'chiller', 'climatizacion', 'nevera industrial', 'refrigeracion'],
    pregunta: {
      base: '¿Tienen aires acondicionados, neveras industriales o cuartos fríos?',
      hogar: '¿Tienen aire acondicionado o nevera de más de 10 años en casa?',
    },
    porQue:
      'Los gases de estos equipos tienen un efecto invernadero muy alto si se fugan o se recargan.',
    control: {
      pregunta: { base: '¿Alguien recarga gas en esos equipos o se han detectado fugas?' },
      porQue: 'Solo cuenta el gas que realmente se pierde: se mide por las recargas.',
      pendienteSiNoSabe: 'Revisar con mantenimiento si los equipos han recibido recargas de gas.',
      opciones: [
        {
          id: 'recargas',
          etiqueta: 'Sí, hay recargas o fugas conocidas',
          detalle: 'Mantenimiento tiene registro de las recargas.',
          alcance: 1,
          razon: RAZON_1,
        },
        {
          id: 'sin_recargas',
          etiqueta: 'No se han recargado en el periodo',
          alcance: null,
          razon: 'Sin recargas ni fugas, no hay emisión que registrar en el periodo.',
        },
      ],
    },
    datos: ['Tipo de gas refrigerante (R-410A, R-134a…)', 'Kilogramos recargados en el periodo', 'Equipo y fecha del mantenimiento'],
    unidades: 'kg de gas',
    explicacion:
      'Los refrigerantes no se queman: la emisión ocurre cuando el gas se escapa. Se registra el gas que hubo que reponer.',
    catalogo: ['refriger', 'fugitiv', 'fuga', 'hfc', 'fluorad'],
  },
  {
    id: 'calor_vapor',
    nombre: 'Vapor, calor o refrigeración adquiridos',
    icono: 'calor',
    aplicaA: ['empresa', 'organizacion'],
    alcanceBase: 2,
    alcancesPermitidos: [2],
    claves: ['vapor', 'agua helada', 'calor adquirido', 'refrigeracion central', 'red de calor', 'distrito termico'],
    pregunta: { base: '¿Compran vapor, agua caliente, agua helada o calor a un proveedor?' },
    porQue: 'La energía térmica comprada se trata igual que la electricidad: es Alcance 2.',
    control: {
      pregunta: { base: '¿Quién produce ese vapor o calor?' },
      porQue: 'Si lo produces con una caldera propia, la emisión es por el combustible, no por energía comprada.',
      pendienteSiNoSabe: 'Confirmar quién genera el vapor o el calor.',
      opciones: [
        {
          id: 'proveedor',
          etiqueta: 'Un proveedor externo nos lo vende',
          alcance: 2,
          razon: RAZON_2,
        },
        {
          id: 'caldera',
          etiqueta: 'Lo producimos con una caldera propia',
          alcance: null,
          deriva: 'combustion_fija',
          razon: 'Si lo produces tú, se contabiliza por el combustible de la caldera (Alcance 1).',
        },
      ],
    },
    datos: ['Energía térmica comprada en el periodo', 'Proveedor y contrato', 'Factura o medición'],
    unidades: 'kWh térmicos, MJ o toneladas de vapor',
    explicacion: 'Vapor, calor o frío que compras a un tercero: Alcance 2, igual que la electricidad.',
    catalogo: ['vapor', 'calor', 'refrigeracion', 'termic'],
  },
  {
    id: 'procesos',
    nombre: 'Emisiones de procesos productivos',
    icono: 'proceso',
    aplicaA: ['empresa'],
    alcanceBase: 1,
    alcancesPermitidos: [1, 3],
    claves: ['cemento', 'fundicion', 'acero', 'ceramica', 'quimic', 'fermentacion', 'amoniaco', 'cal viva', 'vidrio', 'siderurg'],
    pregunta: { base: '¿El proceso productivo libera gases por una reacción química (cemento, acero, cerámica, químicos)?' },
    porQue: 'Algunos procesos emiten CO₂ por la reacción del material, aunque no se queme combustible.',
    omitirSi: [{ fuenteId: 'combustion_fija', existe: 'no' }],
    control: {
      pregunta: { base: '¿Ese proceso ocurre en una planta propia?' },
      porQue: 'Si lo hace un proveedor, la emisión viene incorporada en lo que compras (Alcance 3).',
      pendienteSiNoSabe: 'Confirmar si el proceso se hace en planta propia o lo tercerizan.',
      opciones: [
        { id: 'propia', etiqueta: 'Sí, en planta propia', alcance: 1, razon: RAZON_1 },
        {
          id: 'tercero',
          etiqueta: 'No, lo hace un proveedor',
          alcance: 3,
          razon: 'El proceso es de un tercero: está incorporado en los bienes comprados (Alcance 3).',
        },
      ],
    },
    datos: ['Material procesado en el periodo', 'Tipo de proceso o reacción', 'Producción por línea'],
    unidades: 'toneladas de material',
    explicacion: 'Las reacciones químicas de un proceso industrial propio emiten CO₂ directamente: Alcance 1.',
    catalogo: ['proceso', 'industrial'],
  },
  {
    id: 'transporte_contratado',
    nombre: 'Transporte contratado',
    icono: 'transporte',
    aplicaA: NEGOCIO,
    alcanceBase: 3,
    alcancesPermitidos: [3],
    claves: ['flete', 'mensajeria', 'domicilio', 'transportadora', 'transporte contratado', 'tercerizado', 'logistica', 'despacho'],
    clavesAmbiguas: ['transport'],
    excluyeSiClausula: ['vehicul', 'camion', 'camioneta', 'flota', 'furgon', 'bus '],
    pregunta: { base: '¿Contratan a terceros para transportar materias primas, productos o personas?' },
    porQue: 'El transporte que pagas pero que mueve otra empresa es una emisión indirecta de tu cadena.',
    control: {
      pregunta: { base: '¿Qué transporta ese tercero?' },
      porQue: 'Sirve para saber qué tramo de la cadena de valor hay que medir.',
      pendienteSiNoSabe: 'Confirmar qué transporta el tercero y quién paga el flete.',
      opciones: [
        {
          id: 'entrada',
          etiqueta: 'Lo que compramos (insumos, materia prima)',
          alcance: 3,
          razon: `${RAZON_3} Transporte de lo que compras.`,
        },
        {
          id: 'salida',
          etiqueta: 'Lo que vendemos (distribución a clientes)',
          alcance: 3,
          razon: `${RAZON_3} Distribución de lo que vendes.`,
        },
        {
          id: 'personal',
          etiqueta: 'Personas (buses o rutas contratadas)',
          alcance: 3,
          razon: `${RAZON_3} Transporte de personas por un tercero.`,
        },
      ],
    },
    datos: ['Servicios de transporte contratados', 'Distancia y peso transportado, o combustible informado por el proveedor', 'Facturas del transportista'],
    unidades: 'toneladas-kilómetro, kilómetros o galones',
    explicacion: 'Si otra empresa mueve tus productos o insumos con sus vehículos, la emisión es tuya de forma indirecta: Alcance 3.',
    catalogo: ['transporte', 'distribucion', 'flete', 'logistic'],
  },
  {
    id: 'compras',
    nombre: 'Compra de materias primas, bienes y servicios',
    icono: 'compras',
    aplicaA: NEGOCIO,
    alcanceBase: 3,
    alcancesPermitidos: [3],
    claves: ['materia prima', 'materias primas', 'madera', 'insumo', 'papel', 'plastico', 'materiales', 'empaque', 'compramos', 'proveedores', 'alimentos'],
    pregunta: { base: '¿Compran materias primas, insumos o servicios importantes para operar?' },
    porQue: 'Lo que compras trae emisiones incorporadas desde su fabricación. A menudo pesa más de lo que se espera.',
    control: {
      pregunta: { base: '¿Qué tipo de compras son las más grandes?' },
      porQue: 'Ayuda a priorizar qué medir primero, porque no todas las compras pesan igual.',
      pendienteSiNoSabe: 'Identificar las compras de mayor valor o volumen del periodo.',
      opciones: [
        { id: 'materias', etiqueta: 'Materias primas e insumos de producción', alcance: 3, razon: `${RAZON_3} Bienes comprados.` },
        { id: 'servicios', etiqueta: 'Servicios (consultoría, mantenimiento, tecnología)', alcance: 3, razon: `${RAZON_3} Servicios comprados.` },
        { id: 'equipos', etiqueta: 'Equipos y maquinaria (bienes de capital)', alcance: 3, razon: `${RAZON_3} Bienes de capital.` },
      ],
    },
    datos: ['Cantidad comprada por tipo de material', 'Proveedor y fecha de compra', 'Peso, volumen o valor de la compra'],
    unidades: 'toneladas, kg, m³ o valor en pesos',
    explicacion: 'Todo lo que compras llega con emisiones de su fabricación. Es Alcance 3 aunque no lo veas en tu operación.',
    catalogo: ['bienes', 'servicios adquiridos', 'materia', 'compra', 'adquirid'],
  },
  {
    id: 'viajes',
    nombre: 'Viajes de negocios',
    icono: 'viaje',
    aplicaA: TODOS,
    alcanceBase: 3,
    alcancesPermitidos: [3],
    claves: ['viaje', 'avion', 'vuelo', 'tiquete', 'viatico', 'visita a clientes', 'bus intermunicipal'],
    pregunta: {
      base: '¿El personal viaja por trabajo (avión, bus, carro particular)?',
      hogar: '¿Hacen viajes largos en avión o bus durante el año?',
      proyecto: '¿Hay viajes de invitados, ponentes o equipo hacia el proyecto?',
    },
    porQue: 'Los viajes en transporte que no controlas son emisiones indirectas de tu actividad.',
    control: {
      pregunta: { base: '¿Cómo se hacen principalmente esos viajes?' },
      porQue: 'El medio de transporte cambia mucho el resultado.',
      pendienteSiNoSabe: 'Reunir el listado de viajes del periodo con origen, destino y medio.',
      opciones: [
        { id: 'aereo', etiqueta: 'En avión', alcance: 3, razon: `${RAZON_3} Viajes en transporte de terceros.` },
        { id: 'terrestre', etiqueta: 'En bus o transporte público', alcance: 3, razon: `${RAZON_3} Viajes en transporte de terceros.` },
        { id: 'particular', etiqueta: 'En vehículo particular de cada persona', alcance: 3, razon: `${RAZON_3} Vehículos que no son de la organización.` },
      ],
    },
    datos: ['Origen, destino y medio de cada viaje', 'Número de viajeros', 'Fechas o facturas de tiquetes'],
    unidades: 'kilómetros o pasajeros-kilómetro',
    explicacion: 'Los viajes en avión o bus no usan tus vehículos: la emisión es indirecta, Alcance 3.',
    catalogo: ['viaje', 'negocio', 'aereo'],
  },
  {
    id: 'desplazamiento',
    nombre: 'Desplazamiento del personal',
    icono: 'personas',
    aplicaA: ['empresa', 'organizacion'],
    alcanceBase: 3,
    alcancesPermitidos: [3],
    claves: ['empleados llegan', 'ruta de personal', 'bus de personal', 'teletrabajo', 'desplazamiento', 'trabajo remoto', 'trabajadores llegan'],
    pregunta: { base: '¿El personal se desplaza a diario hacia la sede (carro, moto, bus)?' },
    porQue: 'El trayecto casa-trabajo del personal es una emisión indirecta que muchas organizaciones miden.',
    control: {
      pregunta: { base: '¿Cómo llega la mayoría del personal?' },
      porQue: 'Con una encuesta corta basta para estimarlo.',
      pendienteSiNoSabe: 'Hacer una encuesta breve al personal sobre su medio de transporte.',
      opciones: [
        { id: 'particular', etiqueta: 'En carro o moto propio', alcance: 3, razon: `${RAZON_3} Desplazamiento del personal.` },
        { id: 'publico', etiqueta: 'En transporte público', alcance: 3, razon: `${RAZON_3} Desplazamiento del personal.` },
        { id: 'sostenible', etiqueta: 'A pie o en bicicleta', alcance: null, razon: 'Sin emisión relevante por el trayecto.' },
      ],
    },
    datos: ['Número de personas por medio de transporte', 'Distancia promedio del trayecto', 'Días trabajados en sede'],
    unidades: 'kilómetros por persona',
    explicacion: 'El trayecto del personal a la sede no usa tus vehículos: es Alcance 3.',
    catalogo: ['desplazamiento', 'empleado', 'trabajador', 'commut'],
  },
  {
    id: 'residuos',
    nombre: 'Residuos y aguas residuales',
    icono: 'residuos',
    aplicaA: TODOS,
    alcanceBase: 3,
    alcancesPermitidos: [1, 3],
    claves: ['residuo', 'basura', 'desecho', 'escombro', 'aserrin', 'vertimiento', 'agua residual', 'aguas residuales', 'reciclaje'],
    pregunta: {
      base: '¿La operación genera residuos que alguien recoge o trata?',
      hogar: '¿Generan basura o residuos que recoge el servicio de aseo?',
    },
    porQue: 'La disposición de residuos (relleno, incineración) emite gases, sobre todo metano.',
    control: {
      pregunta: { base: '¿Quién trata o dispone esos residuos?' },
      porQue: 'Si los tratas en tus instalaciones es Alcance 1; si los entrega a un gestor, Alcance 3.',
      pendienteSiNoSabe: 'Confirmar quién dispone los residuos y cuántos kilos se generan.',
      opciones: [
        {
          id: 'tercero',
          etiqueta: 'Un gestor externo o el servicio de aseo',
          alcance: 3,
          razon: `${RAZON_3} Residuos tratados por un tercero.`,
        },
        {
          id: 'propio',
          etiqueta: 'Los tratamos o incineramos en nuestras instalaciones',
          alcance: 1,
          razon: `${RAZON_1} El tratamiento ocurre en tus instalaciones.`,
        },
      ],
    },
    datos: ['Kilos de residuos por tipo (ordinarios, aprovechables, peligrosos)', 'Tipo de disposición (relleno, reciclaje, incineración)', 'Certificados del gestor'],
    unidades: 'kg o toneladas',
    explicacion: 'Los residuos que entregas a un gestor son Alcance 3; los que tratas tú mismo en tus instalaciones son Alcance 1.',
    catalogo: ['residuo', 'desecho', 'vertimiento', 'agua residual'],
  },
  {
    id: 'asistentes',
    nombre: 'Desplazamiento de asistentes y participantes',
    icono: 'personas',
    aplicaA: ['proyecto'],
    alcanceBase: 3,
    alcancesPermitidos: [3],
    claves: ['asistente', 'participante', 'invitado', 'publico', 'visitante'],
    pregunta: { base: '¿Los asistentes o participantes viajan para llegar al lugar?' },
    porQue: 'En un evento, el transporte de los asistentes suele ser la mayor emisión.',
    control: {
      pregunta: { base: '¿Cómo llegan la mayoría?' },
      porQue: 'Con una encuesta de registro se estima fácilmente.',
      pendienteSiNoSabe: 'Preguntar el medio de transporte en el formulario de inscripción.',
      opciones: [
        { id: 'local', etiqueta: 'Son de la ciudad (trayectos cortos)', alcance: 3, razon: `${RAZON_3} Desplazamiento de asistentes.` },
        { id: 'nacional', etiqueta: 'Viajan desde otras ciudades', alcance: 3, razon: `${RAZON_3} Desplazamiento de asistentes.` },
        { id: 'internacional', etiqueta: 'Vienen de otros países', alcance: 3, razon: `${RAZON_3} Desplazamiento de asistentes.` },
      ],
    },
    datos: ['Número de asistentes por origen', 'Medio de transporte', 'Distancia aproximada'],
    unidades: 'kilómetros por persona',
    explicacion: 'Cómo llegan las personas al evento no lo controlas tú: es Alcance 3.',
    catalogo: ['asistente', 'participante', 'desplazamiento'],
  },
  {
    id: 'alimentacion',
    nombre: 'Alimentación y catering',
    icono: 'comida',
    aplicaA: ['proyecto'],
    alcanceBase: 3,
    alcancesPermitidos: [3],
    claves: ['catering', 'alimentacion', 'comida', 'almuerzo', 'refrigerio', 'cafeteria', 'restaurante'],
    pregunta: { base: '¿Se ofrece alimentación o catering durante el proyecto?' },
    porQue: 'La producción de alimentos genera emisiones, en especial la carne y los lácteos.',
    control: {
      pregunta: { base: '¿Quién provee la alimentación?' },
      porQue: 'Es una compra a terceros, pero saber el tipo de menú ayuda a estimar.',
      pendienteSiNoSabe: 'Pedir al proveedor el número de menús y su tipo.',
      opciones: [
        { id: 'catering', etiqueta: 'Una empresa de catering', alcance: 3, razon: `${RAZON_3} Servicio comprado.` },
        { id: 'propia', etiqueta: 'La preparamos con compras propias', alcance: 3, razon: `${RAZON_3} Alimentos comprados.` },
      ],
    },
    datos: ['Número de comidas servidas', 'Tipo de menú (con carne, vegetariano)', 'Proveedor'],
    unidades: 'raciones o kg de alimento',
    explicacion: 'Los alimentos llegan con las emisiones de su producción: Alcance 3.',
    catalogo: ['aliment', 'catering', 'comida'],
  },
  {
    id: 'alojamiento',
    nombre: 'Hospedaje',
    icono: 'hotel',
    aplicaA: ['proyecto'],
    alcanceBase: 3,
    alcancesPermitidos: [3],
    claves: ['hospedaje', 'alojamiento', 'hotel', 'noches de hotel'],
    pregunta: { base: '¿Se paga hospedaje para invitados o equipo?' },
    porQue: 'Cada noche de hotel suma energía y servicios que emiten gases.',
    control: {
      pregunta: { base: '¿Cuántas noches de hotel se estima pagar?' },
      porQue: 'La cifra más simple de reunir es el número de noches-habitación.',
      pendienteSiNoSabe: 'Pedir al hotel o a la agencia el total de noches-habitación.',
      opciones: [
        { id: 'pocas', etiqueta: 'Menos de 50 noches-habitación', alcance: 3, razon: `${RAZON_3} Servicio comprado.` },
        { id: 'muchas', etiqueta: '50 noches o más', alcance: 3, razon: `${RAZON_3} Servicio comprado.` },
      ],
    },
    datos: ['Noches-habitación totales', 'Hotel o ciudad', 'Facturas del hospedaje'],
    unidades: 'noches-habitación',
    explicacion: 'El hospedaje es un servicio comprado: Alcance 3.',
    catalogo: ['aloja', 'hospedaje', 'hotel'],
  },
]

export function buscarFuente(id: string): DefinicionFuente | undefined {
  return FUENTES.find((item) => item.id === id)
}

/** Fuentes que se preguntan para un tipo de entidad, en orden de relevancia. */
export function fuentesDe(tipo: TipoEntidad): DefinicionFuente[] {
  return FUENTES.filter((item) => item.aplicaA.includes(tipo))
}

export function textoPara(texto: PorTipo, tipo: TipoEntidad): string {
  return texto[tipo] ?? texto.base
}
