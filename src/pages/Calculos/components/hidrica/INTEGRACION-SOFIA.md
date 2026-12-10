# Integración de captura hídrica en `AsistenteCalculo.tsx`

## Importación

```tsx
import RegistroDatoHidrico from './components/hidrica/RegistroDatoHidrico'
import type { ProductoCatalogoHidrico, RegistroDatoHidrico as RegistroHidrico } from '../../types/hidricos'
```

Ajusta las rutas relativas según la ubicación real del asistente. El componente no importa ni depende del asistente.

## Props y callbacks

`RegistroDatoHidrico` requiere:

- `registros: RegistroHidrico[]`: colección controlada que pinta el resumen.
- `onAgregar(registro)`: recibe un registro nuevo con `id`, `estado` y `fechaRegistro` ya asignados.
- `onActualizar(registro)`: recibe el registro editado con el mismo `id` y conserva su fecha de registro.
- `onEliminar(id)`: recibe únicamente el identificador confirmado.

El componente no muta la lista del padre. El integrador debe implementar los callbacks de forma inmutable (reemplazar por `id` al editar, agregar al crear y filtrar por `id` al eliminar) y pasar la lista actualizada nuevamente en `registros`. Así el resumen se refresca después de cada operación.

```tsx
const [registros, setRegistros] = useState<RegistroHidrico[]>([])

<RegistroDatoHidrico
  registros={registros}
  onAgregar={(registro) => setRegistros((actuales) => [...actuales, registro])}
  onActualizar={(registro) => setRegistros((actuales) => actuales.map((actual) => actual.id === registro.id ? registro : actual))}
  onEliminar={(id) => setRegistros((actuales) => actuales.filter((registro) => registro.id !== id))}
  productos={productos}
  buscarProductos={buscarProductos}
/>
```

Los callbacks son síncronos (`void`). Si la persistencia del padre es asíncrona, el asistente debe administrar el estado de carga y errores, y actualizar `registros` solo según el resultado de su flujo de guardado. El mensaje del componente indica que envió el dato al integrador; no confirma persistencia del servidor.

## Estructuras capturadas

El tipo discriminado `RegistroHidrico` (`src/types/hidricos.ts`) puede ser `RegistroVerde`, `RegistroAzul`, `RegistroGris` o `RegistroProducto`. Todos llevan `id`, `tipo`, `estado` (`pendiente` o `validado`) y `fechaRegistro`. Los formularios independientes reciben `initialValue?`, `onSubmit(datos)` y `onCancel?`; sus tipos `DatosVerde`, `DatosAzul`, `DatosGris` y `DatosProducto` omiten los cuatro campos administrados por el contenedor.

- **Verde:** cultivo, área y unidad (`ha`/`m²`), ET0, Kc, precipitación efectiva, evapotranspiración verde, ciclo productivo y rendimiento/unidad opcionales. Los datos de precipitación y evapotranspiración se capturan en mm por ciclo. Kc no tiene unidad.
- **Azul:** actividad, origen, volumen captado, evaporación, cantidad incorporada, retorno y cuenca, destino y fecha. Una unidad común (`m³`/`L`) corresponde a todos los volúmenes; el formulario no deriva consumo.
- **Gris:** actividad, cuerpo receptor, volumen de vertimiento/unidad, contaminante, concentración, concentración natural, criterio, unidad (`mg/L`/`µg/L`), fuente documental y `soporteLaboratorio: File | null`.
- **Producto:** identificador y datos del producto seleccionado, cantidad y unidad de catálogo, procedencia y factor oficial o `null`.

Los campos numéricos rechazan negativos. La cantidad de producto debe ser mayor que cero. Estos son datos de captura; los componentes no ejecutan fórmulas de huella.

## Catálogo y búsqueda de productos

`productos` recibe opciones ya adaptadas al tipo `ProductoCatalogoHidrico`. `buscarProductos(texto)` es opcional y debe resolver una lista de ese tipo desde el servicio real. Sin proveedor remoto, el buscador filtra únicamente la lista recibida. No se incluyen productos ficticios ni se usa el servicio de factores de carbono.

El componente deja el factor como solo lectura. Para registrar un factor completo necesita identificador, valor numérico no negativo, unidad de entrada, unidad de salida, fuente y referencia. El adaptador/backend debe devolver factores hídricos oficiales y vigentes, vinculados al producto y unidad correctos; el frontend no puede determinar su oficialidad por sí mismo. Si no hay factor o está incompleto, permite capturar el producto con estado `pendiente` y no lo presenta como cálculo.

## Archivo de soporte de laboratorio

El formulario entrega el objeto `File` intacto en `soporteLaboratorio`; no lo convierte a URL, base64 ni texto. El tipo aceptado en la interfaz es PDF, PNG o JPEG. El padre debe conservarlo mientras dure la captura y, cuando exista un contrato de carga, enviarlo con el mecanismo definido por el backend (por ejemplo, `multipart/form-data`). Al editar se conserva el objeto `File` en memoria, aunque el control del navegador no puede volver a rellenarse programáticamente. Si se recarga la página o solo se persiste el resto del registro, el archivo no sobrevive: se necesita una URL/identificador de archivo y flujo de carga del backend para persistencia.

## Estado y pendientes

`validado` significa que los campos de captura requeridos pasaron la validación del formulario; no equivale a revisión ni aprobación del backend. Un producto sin factor completo y un registro gris sin archivo quedan como `pendiente`. Los demás estados de revisión deben definirse con el contrato de dominio antes de integrarlos.

Pendiente para integración: montar el componente en el asistente (fuera de estos archivos), conectar persistencia de registros y adjuntos, definir el catálogo/factor hídrico oficial y su contrato, establecer criterios de validación del servidor, y acordar si `fechaRegistro`/estado son generados por cliente o backend. Actualmente no hay una API de factores hídricos identificada; no adaptar ni reutilizar factores de emisiones de carbono.
