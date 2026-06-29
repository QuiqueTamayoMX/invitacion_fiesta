# Invitación Digital para Eventos

Sistema completo de invitación digital para eventos sociales — quinceañeras, bodas, cumpleaños y más. Sin frameworks, sin base de datos propia: funciona con HTML, CSS, JavaScript vanilla, Netlify Functions y Google Sheets como backend.

Los invitados acceden con un código único, confirman asistencia, generan un avatar en pixel art con inteligencia artificial y reciben un pase QR escaneable. El organizador usa una página de validación para registrar entradas en tiempo real desde su teléfono.

---

## Características principales

- **Acceso por código** — cada invitado recibe un código único tipo `PREFIX-XXXX`; sin cuentas ni contraseñas
- **Avatar pixel art con IA** — el invitado se toma una selfie y Gemini la convierte en un retrato en pixel art con la paleta del evento
- **Invitación animada** — carrusel de fotos, cuenta regresiva, itinerario, código de vestimenta y mesa de regalos
- **RSVP con número de boletos** — el invitado confirma asistencia y elige cuántos lugares necesita
- **Pase QR personal** — se genera al confirmar; es personal e intransferible
- **Validador de puerta** — la página `/puerta` escanea códigos QR con la cámara del teléfono (usa `BarcodeDetector` nativo con fallback a jsQR) y muestra la foto del invitado junto con los lugares autorizados
- **Búsqueda manual** — el staff puede también buscar por código directamente
- **Muro de invitados** — mosaico en vivo con los retratos en pixel art de quienes confirmaron; ideal para proyectar durante el evento
- **Tres temas visuales** — cambiables en tiempo real: Perla · Noche · Rosa
- **Modo demo** — funciona sin backend en `localhost` para revisar la interfaz antes de conectar Google Sheets
- **Cero frameworks** — HTML + CSS + JS vanilla; Netlify Functions para el backend

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | HTML5 · CSS3 · JavaScript vanilla |
| Backend | Netlify Functions (Node.js 18+) |
| Base de datos | Google Sheets (API v4) |
| Inteligencia artificial | Google Gemini (`gemini-2.5-flash`) |
| Hosting | Netlify |

---

## Estructura del proyecto

```
├── netlify/
│   └── functions/
│       ├── validar.js        # Valida el código del invitado contra Google Sheets
│       ├── confirmar.js      # Guarda el RSVP y sube el pixel art a Drive
│       ├── pixelart.js       # Proxy a Gemini para generar el avatar en pixel art
│       ├── validar-qr.js     # Endpoint del validador de puerta
│       └── sheet-helpers.js  # Utilidades compartidas de mapeo de columnas
├── public/
│   ├── index.html            # Página de agradecimiento post-evento con muro de invitados
│   ├── puerta.html           # Validador QR para el personal de entrada
│   ├── muro.html             # Muro de invitados a pantalla completa (para proyector)
│   ├── audio/                # Música de fondo
│   └── img/
│       └── carrousel/        # Fotos del evento (1.png – N.png)
├── .env.example
├── netlify.toml
└── package.json
```

---

## Inicio rápido

```bash
git clone https://github.com/QuiqueTamayoMX/invitacion_fiesta.git
cd invitacion_fiesta

# Vista previa de la interfaz sin backend (modo demo)
npx serve public
# → abre http://localhost:3000 y usa cualquier nombre + código formato PREFIX-XXXX
```

Para el sistema completo con backend, consulta [SETUP.md](SETUP.md).

---

## Variables de entorno

Copia `.env.example` a `.env` y llena los valores:

```
GEMINI_API_KEY=AIza...
GEMINI_IMAGE_MODEL=gemini-2.5-flash
GOOGLE_SHEETS_ID=tu_id_de_hoja
GOOGLE_SERVICE_ACCOUNT_EMAIL=tu-cuenta@tu-proyecto.iam.gserviceaccount.com
GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

El archivo `.env` está en `.gitignore` y **nunca se sube al repositorio**.

---

## Esquema de Google Sheets

La hoja debe llamarse exactamente `Directorio` con estos encabezados en la fila 1:

| Col | Encabezado | Descripción |
|-----|------------|-------------|
| A | Codigo | Token único del invitado, p.ej. `PREFIX-X7K9` |
| B | Nombre | Apodo interno (no se muestra al invitado) |
| C | Conjunto | Agrupación interna |
| D | Save_the_date | Uso interno |
| E | Boletos_Asignados | Máximo de lugares permitidos para este invitado |
| F | Boletos_Confirmados | Lugares confirmados (lo escribe la app) |
| G | Nombre_Completo | Nombre capturado en el RSVP (lo escribe la app) |
| H | Correo | Correo electrónico capturado en el RSVP |
| I | Teléfono | Teléfono capturado en el RSVP |
| J | Estatus | `Pendiente` / `Confirmado` / `Declinado` |
| K | Prioridad | Uso interno |
| L | Selfie_URL | URL del pixel art en Drive (lo escribe la app) |

Las columnas pueden estar en cualquier orden — la app las mapea por nombre de encabezado. Las variantes con y sin acento se normalizan automáticamente.

---

## Cómo adaptar el proyecto a tu evento

Todos los datos del evento original fueron reemplazados con marcadores entre corchetes para facilitar la personalización:

| Qué cambiar | Dónde |
|---|---|
| Nombre, fecha y lugar | `public/index.html` — busca `[Tu Nombre]`, `[Evento]`, `[Fecha]` |
| Prefijo de códigos (`ALM-`) | `public/index.html` y `public/puerta.html` — busca `ALM-` |
| Identificador QR (`EVENTO15\|`) | `public/puerta.html` — cambia la constante `QR_PREFIX` por la clave de tu evento; debe coincidir con el prefijo que uses al generar los QR en `index.html` |
| Paleta de colores | Variables CSS al inicio de `public/index.html` (`:root { --rosa: ... }`) |
| Tipografías | Tags `<link>` de Google Fonts en el `<head>` de cada página |
| Carrusel de fotos | Reemplaza `public/img/carrousel/1.png` – `N.png` |
| Música de fondo | Reemplaza `public/audio/musica.mp3` |
| Estilo del pixel art | `netlify/functions/pixelart.js` — edita el prompt de Gemini |
| Diseño del validador de puerta | `public/puerta.html` — encabezado y colores |
| Links de mesa de regalos | `public/index.html` — reemplaza los `href="#"` con tus URLs reales |

---

## Flujo del invitado

```
Recibe link + código único
        ↓
Ingresa nombre + código → validación en Google Sheets
        ↓
Ve la invitación personalizada: carrusel, cuenta regresiva, itinerario
        ↓
Se toma una selfie → IA genera su avatar en pixel art
        ↓
Confirma asistencia: nombre completo, WhatsApp, correo, número de acompañantes
        ↓
Recibe su pase QR (guardado en el navegador, siempre accesible)
        ↓
En el evento: personal escanea el QR → ✅ acceso autorizado
```

---

## Cómo funciona el validador de puerta

1. El staff abre `/puerta` en su teléfono antes de que lleguen los invitados
2. La cámara se activa automáticamente — apunta al código QR del invitado
3. El validador consulta Google Sheets en tiempo real y muestra:
   - ✅ **Verde** → invitado confirmado, nombre, lugares autorizados y foto en pixel art
   - ❌ **Rojo** → código no encontrado o invitado que declinó
   - ⚠️ **Amarillo** → código válido pero sin confirmar asistencia
4. "Escanear siguiente" reinicia el scanner para el próximo invitado
5. Búsqueda manual disponible como respaldo si la cámara no está disponible

---

## Identidad visual (paleta por defecto)

| Variable | Valor | Uso |
|---|---|---|
| `--rosa` | `#ff00cc` | Principal — botones, acentos, QR |
| `--lavanda` | `#c084fc` | Secundario — resaltados |
| `--azul` | `#38bdf8` | Terciario — enlaces |
| Fondo | Canvas 2D animado | Blobs radiales + ondas sinusoidales, reactivos al mouse/touch |
| Tarjetas | Glassmorphism | `rgba(255,255,255,0.88)` + blur |
| Tipografías | Pixelify Sans · VT323 · Share Tech | Display · mono · cuerpo |

---

## Licencia

[MIT](LICENSE) — libre para usar, modificar y distribuir. Atribución apreciada, no requerida.
