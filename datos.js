/* Todo lo que se cambia seguido vive aquí. */
const CONTACTO = {
  whatsapp: "525530344255",   // con lada de México (52) y sin signos
  formulario: "https://rafasutton5.app.n8n.cloud/webhook/clickflow-contacto",   // de aquí pasa al Telegram de Rafa
};

/* Quién responde por los datos que deja la gente. La ley pide las dos cosas; el domicilio vacío no se muestra. */
const AVISO = {
  responsable: "Rafael Sutton e Isaac Duek (ClickFlow)",
  domicilio: "",
};

/* El tablero de ejemplo, todo inventado. sem = ventas por semana en miles; ped = [qué, cliente, monto, columna, atraso]; cob = [cliente, monto, días vencidos];
   cli = [cliente, estado, detalle]; ok = [qué, por qué, botón, qué pasó]. Los totales y lo que contesta el asistente se calculan de aquí. */
const TABLERO = [
  { n: "Tienda en línea", neg: "Tu tienda", con: "Tienda, WhatsApp y Sheets", uno: "pedido", P: "Pedidos", cols: ["Por surtir", "En camino", "Entregados"], sem: [38, 42, 40, 47, 45, 52, 49, 58],
    ped: [["Pedido 1042", "Laura M.", 1850, 0, "2 días sin salir"], ["Pedido 1047", "Jorge A.", 2400, 0], ["Pedido 1039", "Sofía R.", 990, 1, "detenido en paquetería"], ["Pedido 1041", "Diego P.", 3100, 1], ["Pedido 1036", "Ana T.", 1450, 2]],
    cob: [["Boutique Norte", 18400, 12], ["Laura M.", 1850, 3], ["Tienda del Parque", 9600, 0]],
    cli: [["Marina C.", "Se enfrió", "Compraba cada mes. Lleva 94 días sin volver."], ["Jorge A.", "Nuevo", "Primera compra esta semana."], ["Boutique Norte", "Frecuente", "Seis pedidos este año."], ["Sofía R.", "Frecuente", "Siempre compra en talla S."]],
    ok: [["Reponer chamarra negra en M", "Quedan 4 y se venden 9 por semana.", "Pedir 40", "Pedido hecho al proveedor"], ["Mandar cupón a 32 carritos", "Se quedaron a un paso de pagar ayer.", "Mandar", "32 mensajes enviados"]] },
  { n: "Constructora", neg: "Tu constructora", con: "Sheets, Drive y WhatsApp", uno: "obra", P: "Obras", cols: ["En diseño", "En obra", "Por entregar"], sem: [210, 180, 260, 240, 300, 280, 310, 345],
    ped: [["Casa Encinos", "Familia Vega", 4200000, 1, "la cancelería no ha llegado"], ["Oficinas Norte", "Grupo Delta", 2800000, 1], ["Departamento 402", "Paula S.", 950000, 0, "falta aprobar acabados"], ["Local Centro", "Café Olmo", 640000, 2], ["Casa Arrayán", "Familia Soto", 3600000, 0]],
    cob: [["Grupo Delta", 280000, 18], ["Familia Vega", 145000, 6], ["Café Olmo", 64000, 0]],
    cli: [["Paula S.", "Se enfrió", "No contesta desde que recibió los acabados, hace 11 días."], ["Familia Soto", "Nuevo", "Aprobó el anteproyecto el lunes."], ["Grupo Delta", "Frecuente", "Tercera obra contigo."], ["Familia Vega", "Frecuente", "Pide avance con fotos cada viernes."]],
    ok: [["Pagar estimación de plomería", "Coincide con el contrato y el avance.", "Autorizar", "Pago autorizado"], ["Estimación de pintura", "Cobra 40 m² más de lo medido.", "Devolver", "Devuelta con la diferencia marcada"]] },
  { n: "Distribuidora", neg: "Tu distribuidora", con: "Tu sistema, Excel y correo", uno: "pedido", P: "Pedidos", cols: ["Por armar", "En ruta", "Entregados"], sem: [120, 135, 128, 140, 152, 149, 160, 154],
    ped: [["Pedido 318", "Ferretería Sol", 24500, 0], ["Pedido 315", "Minisúper 24", 13200, 0, "falta una caja en almacén"], ["Pedido 312", "Papelería Nube", 8700, 1], ["Pedido 309", "Abarrotes Luz", 31800, 1, "la ruta salió tarde"], ["Pedido 304", "Ferretería Sol", 19900, 2]],
    cob: [["Abarrotes Luz", 46300, 34], ["Minisúper 24", 21700, 15], ["Papelería Nube", 8700, 0]],
    cli: [["Tlapalería Río", "Se enfrió", "Pedía cada 15 días. Lleva 41 sin pedir."], ["Café Olmo", "Nuevo", "Pidió lista de precios ayer."], ["Ferretería Sol", "Frecuente", "Pide todos los martes."], ["Abarrotes Luz", "Frecuente", "Compra más, pero paga más tarde."]],
    ok: [["Comprar cinta de empaque", "Se acaba el jueves al ritmo de esta semana.", "Comprar", "Orden de compra enviada"], ["Subir el límite de Ferretería Sol", "Paga a tiempo desde hace 14 meses.", "Subirlo", "Límite actualizado"]] },
];

/* t = la parte del negocio, hoy = lo que pasa hoy, pieza = lo que se construye */
const GIROS = [
  { n: "Tienda en línea", p: [
    { t: "Ventas", hoy: "Preguntan por una talla en la noche. Para cuando contestas, ya compraron en otro lado.", pieza: "Un vendedor con inteligencia artificial en tu sitio", d: "Conoce tu catálogo, recomienda y resuelve dudas a cualquier hora." },
    { t: "Pago", hoy: "Llenan el carrito, se distraen y no regresan. Nadie va tras ellos.", pieza: "Un rescate de carritos", d: "Le escribe a cada persona con lo que dejó pendiente y un código que solo le sirve a ella." },
    { t: "Entrega", hoy: "Medio día se va en contestar «¿dónde está mi pedido?».", pieza: "Un rastreo que contesta solo", d: "El cliente pregunta y ve su envío. Tú recibes la lista de los que están atorados." } ] },
  { n: "Importadora", p: [
    { t: "Pedido", hoy: "Alguien pasa horas acomodando un contenedor en Excel para que no viaje medio vacío.", pieza: "Un armador de contenedores", d: "Reparte el pedido con tus reglas de espacio, valor y modelos, y entrega el archivo listo." },
    { t: "Tránsito", hoy: "Los papeles se revisan cuando el barco ya viene encima.", pieza: "Un vigilante de documentos", d: "Revisa fechas, permisos y pedimentos, y avisa lo que falta con tiempo para resolverlo." },
    { t: "Clientes nuevos", hoy: "Vendes a los mismos de siempre, porque nadie tiene tiempo de salir a buscar más.", pieza: "Un buscador de compradores", d: "Encuentra empresas que sí compran lo que traes y deja lista la primera conversación." } ] },
  { n: "Constructora o despacho", p: [
    { t: "Diseño", hoy: "El cliente aprobó algo por mensaje y nadie encuentra dónde.", pieza: "Aprobaciones con historial", d: "Cada decisión queda ligada a su producto y a su costo en el presupuesto." },
    { t: "Obra", hoy: "Las estimaciones de contratistas se revisan a mano, renglón por renglón.", pieza: "Un validador de estimaciones", d: "Compara contra contrato y avances, y marca lo que no cuadra antes de pagar." },
    { t: "Terrenos", hoy: "Buscar propiedades es abrir portales y calcular una por una.", pieza: "Un radar de propiedades", d: "Busca, corre tus números y te enseña solo las que dan." } ] },
  { n: "Mayorista", p: [
    { t: "Clientes", hoy: "Un cliente dejó de pedir y te diste cuenta tres meses después.", pieza: "Una alerta por ritmo de compra", d: "Aprende cada cuánto pide cada quien y te avisa cuando se sale de su costumbre." },
    { t: "Cobranza", hoy: "Cobrar incomoda, se pospone y la cartera crece.", pieza: "Una cobranza que se manda sola", d: "Tú apruebas la lista y cada deudor recibe sus facturas con un mensaje amable." },
    { t: "Prospectos", hoy: "Tus vendedores buscan a quién venderle en lugar de vender.", pieza: "Un buscador de compradores", d: "Encuentra empresas que sí compran lo que vendes y empieza la conversación." } ] },
  { n: "Restaurante", p: [
    { t: "Reservas", hoy: "El teléfono suena en plena hora pico y nadie contesta.", pieza: "Un anfitrión por WhatsApp", d: "Toma reservas, contesta del menú y confirma el mismo día para evitar mesas vacías." },
    { t: "Compras", hoy: "Se pide de más o se acaba lo que más se vende.", pieza: "Una lista de compra que se arma sola", d: "Cruza ventas e inventario y te propone el pedido de mañana." },
    { t: "Regreso", hoy: "Alguien comió increíble y nunca volvió a saber de ti.", pieza: "Un seguimiento con memoria", d: "Lo invita de regreso con algo que sí le interesa, en el momento correcto." } ] },
  { n: "Clínica o consultorio", p: [
    { t: "Citas", hoy: "La recepción contesta lo mismo cuarenta veces al día.", pieza: "Una agenda que contesta", d: "Resuelve dudas de horarios y costos, agenda y mueve citas." },
    { t: "Ausencias", hoy: "El paciente no llegó y ese hueco ya no se llenó.", pieza: "Confirmación con lista de espera", d: "Confirma antes y, si alguien cancela, le ofrece el lugar al siguiente." },
    { t: "Seguimiento", hoy: "Quien debía volver en seis meses se olvidó, y tú también.", pieza: "Un recordatorio por paciente", d: "Sabe a quién le toca regresar y lo busca en la fecha que tú definiste." } ] },
  { n: "Inmobiliaria", p: [
    { t: "Interesados", hoy: "Llegan veinte mensajes por un anuncio y se contestan al día siguiente.", pieza: "Una respuesta inmediata que filtra", d: "Contesta al momento, pregunta presupuesto y fechas, y te agenda solo las visitas serias." },
    { t: "Seguimiento", hoy: "Alguien vio tres departamentos y nadie le volvió a escribir.", pieza: "Un seguimiento por comprador", d: "Le avisa cuando entra algo que sí se parece a lo que buscaba." },
    { t: "Contratos", hoy: "Cada contrato se arma copiando el anterior y rezando que no quede otro nombre.", pieza: "Contratos que se llenan solos", d: "Toma los datos una vez, llena el documento y te lo deja para revisión." } ] },
  { n: "Hotel", p: [
    { t: "Reservas", hoy: "Preguntan por mensaje, no contestas a tiempo y reservan por una plataforma que te cobra comisión.", pieza: "Reserva directa por WhatsApp", d: "Contesta tarifas y disponibilidad al momento, y cierra contigo." },
    { t: "Temporada baja", hoy: "Las semanas flojas se ven venir y nadie hace nada hasta que llegan.", pieza: "Campañas para huéspedes anteriores", d: "Invita a quien ya se hospedó contigo, con una oferta para esas fechas." },
    { t: "Operación", hoy: "La recepción avisa por radio, limpieza no oye y el cuarto no está listo.", pieza: "Un tablero de cuartos", d: "Cada área ve qué sigue y lo pendiente se avisa solo." } ] },
  { n: "Fábrica", p: [
    { t: "Cotizaciones", hoy: "Una cotización tarda tres días y el cliente ya pidió con otro.", pieza: "Un cotizador con tus costos", d: "Arma la cotización con tus precios y reglas. Tú la revisas y sale el mismo día." },
    { t: "Producción", hoy: "Para saber en qué va un pedido hay que ir a preguntar al piso.", pieza: "Un seguimiento de pedidos", d: "Cada pedido tiene su estado, y te avisa cuando uno se va a retrasar." },
    { t: "Clientes nuevos", hoy: "Tienes capacidad de sobra y dependes de tres clientes.", pieza: "Un buscador de compradores", d: "Encuentra empresas que usan lo que fabricas y empieza la conversación." } ] },
  { n: "Escuela o cursos", p: [
    { t: "Inscripciones", hoy: "Piden informes, reciben un PDF y nadie vuelve a hablarles.", pieza: "Un seguimiento de informes", d: "Resuelve dudas, invita a conocer y te dice quién está listo para inscribirse." },
    { t: "Pagos", hoy: "Cobrar colegiaturas es una persona mandando mensajes toda la semana.", pieza: "Una cobranza amable", d: "Recuerda antes, avisa después y te enseña quién sigue pendiente." },
    { t: "Alumnos en riesgo", hoy: "Te enteras de que alguien se va cuando ya se fue.", pieza: "Una alerta temprana", d: "Junta faltas, pagos y calificaciones, y te avisa con quién hablar." } ] },
  { n: "Despacho contable o legal", p: [
    { t: "Documentos", hoy: "La mitad del mes se va en pedirle papeles a los clientes.", pieza: "Un recolector de documentos", d: "Los pide, revisa que sean los correctos y te dice qué falta." },
    { t: "Vencimientos", hoy: "Las fechas importantes viven en la cabeza de una persona.", pieza: "Un calendario que vigila", d: "Avisa con tiempo a quien le toca, por cliente y por asunto." },
    { t: "Clientes nuevos", hoy: "Creces solo cuando alguien te recomienda.", pieza: "Una búsqueda constante", d: "Encuentra empresas con el problema que tú resuelves y les escribe por ti, con tu aprobación." } ] },
  { n: "Taller o agencia de autos", p: [
    { t: "Regreso", hoy: "Al auto le tocaba servicio hace dos meses y nadie le avisó al dueño.", pieza: "Un recordatorio por vehículo", d: "Sabe a quién le toca, le escribe y le agenda la cita." },
    { t: "Avances", hoy: "El teléfono suena todo el día: «¿ya está mi coche?».", pieza: "Avisos de avance", d: "El cliente recibe fotos y estado, y autoriza el presupuesto por mensaje." },
    { t: "Ventas", hoy: "Alguien preguntó por un modelo y se quedó esperando la llamada.", pieza: "Un vendedor que no suelta", d: "Contesta, agenda la prueba de manejo y le recuerda a tu asesor." } ] },
  { n: "Gimnasio o estudio", p: [
    { t: "Prueba", hoy: "Vienen a la clase gratis y no se vuelve a saber de ellos.", pieza: "Un seguimiento de primera clase", d: "Pregunta cómo les fue y los invita a inscribirse esa misma semana." },
    { t: "Bajas", hoy: "Dejan de venir en marzo y cancelan en abril.", pieza: "Una alerta de ausencia", d: "Detecta a quien dejó de venir y lo busca antes de que cancele." },
    { t: "Cupos", hoy: "La clase se llena, tres faltan y otros se quedaron fuera.", pieza: "Una lista de espera viva", d: "Si alguien cancela, el lugar se le ofrece al siguiente en segundos." } ] },
  { n: "Transporte y logística", p: [
    { t: "Cotizar", hoy: "Cada flete se cotiza a mano y gana quien contesta primero.", pieza: "Un cotizador de rutas", d: "Calcula con tus tarifas y contesta en minutos." },
    { t: "Carga", hoy: "Las unidades salen medio vacías o con una vuelta de más.", pieza: "Un armador de cargas y rutas", d: "Acomoda pedidos por espacio, peso y destino, con tus reglas." },
    { t: "Avisos", hoy: "Tu cliente pregunta dónde va su carga y tú le preguntas al chofer.", pieza: "Un rastreo que avisa solo", d: "El cliente recibe cada avance, y tú solo ves los que van tarde." } ] },
  { n: "Otro giro", p: [
    { t: "Lo que entra", hoy: "Los clientes llegan por cinco lados y alguno siempre se queda sin respuesta.", pieza: "Una sola puerta de entrada", d: "Todo mensaje cae en un lugar, se contesta y se le asigna a alguien." },
    { t: "Lo que haces", hoy: "Hay una tarea que solo sabe hacer una persona. Si falta, se detiene todo.", pieza: "Un sistema que sigue ese criterio", d: "Convertimos lo que esa persona sabe en reglas que el sistema aplica igual cada vez." },
    { t: "Lo que no ves", hoy: "Tienes años de datos y las decisiones se siguen tomando por corazonada.", pieza: "Una lectura de tus datos", d: "Te dice qué está cambiando y en qué conviene fijarse esta semana." } ] },
];

const CHAT = [
  { p: "¿Tienen algo para nieve en talla M?", r: ["Sí hay. Para nieve te conviene la que es impermeable y con forro térmico.", "En M quedan negra y verde. ¿Vas a caminar mucho o es para ciudad? Con eso te digo cuál."] },
  { p: "¿Me llega antes del viernes?", r: ["Depende de tu código postal. Si me lo pasas, reviso la fecha de entrega antes de que pagues.", "Así no te quedas con la duda."] },
  { p: "Compré una y me quedó chica", r: ["Qué lata, lo vemos. El cambio de talla sí se puede.", "Esto lo cierra mejor una persona del equipo. Ya le pasé tu caso con la conversación completa para que no lo repitas. Te escribe en cuanto abra."] },
];

const TODO = ["Rescate de carritos", "Armado de contenedores", "Búsqueda de compradores", "Cobranza a deudores", "Vendedor en tu sitio web", "Validación de estimaciones", "Campañas con códigos personales", "Radar de propiedades", "Clientes que regresan", "Aprobaciones de clientes", "Comparar precios por foto", "Freno a pagos sospechosos", "Reportes para socios", "Tableros sobre tus hojas", "Lectura de miles de comentarios", "Rastreo de pedidos", "Contratos que se llenan solos", "Revisión de documentos", "Publicación en redes", "Recorridos en 3D desde un plano", "Avisos por Telegram"];

const QUIERO = ["Vender más", "Conseguir clientes", "Recuperar clientes", "Quitarme trabajo manual", "Ordenar mi operación", "No sé, díganme ustedes"];

/* Buscador de clientes: todo inventado. e = empresa, l = lugar, s = por qué sirve (o por qué no), c = a quién buscar, a = arranque del mensaje */
const PROSPECTOS = [
  { n: "Hoteles", r: [
    { e: "Hotel de 38 cuartos", l: "Mérida", s: "Abre su segunda sede en dos meses", c: "gerente de operaciones", a: "vi que están por abrir su segunda sede" },
    { e: "Hotel boutique", l: "San Miguel de Allende", s: "Está contratando personal", c: "dirección", a: "vi que están creciendo el equipo" },
    { e: "Hotel de playa", l: "Mazatlán", s: "Cerró el año pasado", no: 1 },
    { e: "Cadena de 4 hoteles", l: "Querétaro", s: "Remodela antes de verano", c: "compras", a: "vi que van a remodelar antes de verano" } ] },
  { n: "Restaurantes", r: [
    { e: "Grupo con 5 restaurantes", l: "Ciudad de México", s: "Inaugura el sexto este mes", c: "socio fundador", a: "vi que inauguran su sexto restaurante este mes" },
    { e: "Taquería con 2 locales", l: "Guadalajara", s: "Ya compra con tu competencia directa", no: 1 },
    { e: "Cafetería de especialidad", l: "Puebla", s: "Empezó a vender a oficinas", c: "dueño", a: "vi que empezaron a surtir oficinas" },
    { e: "Comedor industrial", l: "Monterrey", s: "Ganó un contrato grande", c: "compras", a: "vi que acaban de ganar un contrato grande" } ] },
  { n: "Constructoras", r: [
    { e: "Constructora mediana", l: "Querétaro", s: "Arranca 60 casas en marzo", c: "director de obra", a: "vi que arrancan 60 casas en marzo" },
    { e: "Despacho de interiores", l: "Ciudad de México", s: "Publicó tres proyectos nuevos", c: "socia de diseño", a: "vi los tres proyectos que acaban de publicar" },
    { e: "Desarrolladora", l: "Tulum", s: "Sin obra activa desde hace un año", no: 1 },
    { e: "Constructora industrial", l: "Saltillo", s: "Busca proveedores en su sitio", c: "compras", a: "vi en su sitio que buscan proveedores" } ] },
  { n: "Tiendas", r: [
    { e: "Tienda de ropa en línea", l: "León", s: "Lanza colección en tres semanas", c: "fundadora", a: "vi que lanzan colección en tres semanas" },
    { e: "Cadena de 12 zapaterías", l: "Guadalajara", s: "Abrió dos sucursales", c: "gerente comercial", a: "vi que abrieron dos sucursales" },
    { e: "Bazar de fin de semana", l: "Toluca", s: "Muy chico para tu pedido mínimo", no: 1 },
    { e: "Tienda de regalos", l: "Mérida", s: "Se prepara para temporada alta", c: "dueño", a: "vi que se preparan para temporada alta" } ] },
];
