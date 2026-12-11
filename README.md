# MercadoEnVivo Lima — Propuesta UX/UI (HCI)

Aplicación web responsiva diseñada bajo principios de **Human-Computer Interaction (HCI)** para la planificación inteligente de recetas, compras por presupuesto en Soles (`S/`), selección de mercados en Lima, Perú, rutas y cálculo separado de estacionamiento.

Compatible con **GitHub Pages** (HTML5, CSS3 y JavaScript puro sin dependencias externas) y persistencia local mediante `localStorage`.

---

## Estructura del Proyecto

```text
mercado-en-vivo-ux/
├── index.html   # Estructura semántica y barra de navegación entre los 3 segmentos
├── styles.css   # Sistema de diseño, alertas de presupuesto y estilos de alto contraste
├── app.js       # Lógica de cálculo, persistencia localStorage, voz (Web Speech API) y filtros
├── data.json    # Datos simulados de recetas peruanas, ingredientes, precios en S/, mercados y descuentos
└── README.md    # Documentación del proyecto y arquitectura UX
```

---

## Pantallas y Segmentos de Usuario

La barra superior permite alternar entre las tres vistas manteniendo sincronizado el estado del carrito, presupuesto y mercado seleccionado:

1. **Pantalla 1: Planificador Semanal y Lugares (Segmento 1 — Personas Jóvenes)**
   - Mensaje de bienvenida con indicador activo de **MODO SEMANAL SELECCIONADO**.
   - Selector de días de la semana mediante checkboxes (`Lunes` a `Domingo`).
   - Input numérico editable de presupuesto en Soles (`S/`) con **indicador visual verde** (*No excede presupuesto*) o **alerta roja** (*Supera el presupuesto*).
   - Filtro de gustos culinarios y gestión de despensa (*Con mis ingredientes disponibles*) que descuenta automáticamente lo que ya se tiene en casa.
   - **Sección Lugares**: comparación de mercados y supermercados en Lima (Magdalena, San Miguel, Surquillo, Jesús María) con rutas, descuentos y costo de estacionamiento separado.

2. **Pantalla 2: Compra en Tienda y Estacionamiento (Segmento 2 — Personas que Trabajan)**
   - Vista ejecutiva orientada a compras rápidas después de la jornada laboral.
   - Desglose separado entre **Costo de Compras** y **Costo de Estacionamiento** (tarifa por hora, ubicación de cochera y cálculo ajustable por horas).
   - Lista de compras ordenada por pasillos con barra de progreso en tiempo real y opción para añadir productos extra en tienda.

3. **Pantalla 3: Modo Accesible (Segmento 3 — Adultos Mayores)**
   - Interfaz de alto contraste, tipografía ampliada y controles táctiles grandes.
   - Botones de **Búsqueda por Voz** y **Lectura en Voz Alta** (Web Speech API).
   - Checkboxes grandes para restricciones alimentarias (`Harinas`, `Azúcares`, `Salados`) y botón `+ Agregar (ESCRIBE)`.
   - **Tarjeta de Glosarios** lateral en lenguaje sencillo explicando qué evitar.
   - Bloque de **Ubicación** y **Asistente IA** con consultas rápidas.

---

## Despliegue en GitHub Pages

1. Sube todos los archivos de la carpeta a un repositorio en GitHub.
2. Ve a **Settings → Pages**.
3. En **Source**, selecciona `Deploy from a branch`, elige la rama `main` y la carpeta `/ (root)`.
4. Guarda los cambios y abre la URL generada por GitHub Pages.
