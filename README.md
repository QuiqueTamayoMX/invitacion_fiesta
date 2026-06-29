# Digital Event Invitation — Template

A fully-featured **digital invitation system** for social events (quinceañeras, weddings, birthdays, etc.). Open-sourced as a reusable template.

Guests access via a unique code, RSVP, generate an AI pixel-art avatar, and receive a scannable QR entry pass. The organizer uses a door-validator page to scan passes on event day.

---

## ✦ Features

- **Code-based login** — each guest gets a unique `PREFIX-XXXX` code; no accounts or passwords
- **AI pixel art avatar** — guest takes a selfie; Gemini converts it to a pixel-art portrait matching the event palette
- **Animated invitation** — film-strip photo carousel, countdown timer, itinerary, dress code, gift registry
- **RSVP + ticket count** — guests confirm attendance and choose how many seats they need
- **QR entry pass** — generated on confirmation; personal and non-transferable
- **Door validator** — `/puerta` page scans QR codes with the device camera (uses `BarcodeDetector` API, falls back to jsQR) and shows guest photo + authorized seats
- **Manual lookup** — door staff can also search by code directly
- **Guest wall** — pixel art portraits of confirmed guests displayed in a live mosaic
- **Three visual themes** — switchable in real time (Pearl · Night · Pink)
- **Demo mode** — works without a backend on `localhost` for UI preview
- **Zero JS frameworks** — plain HTML + CSS + vanilla JS; Netlify Functions for backend

---

## Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5 · CSS3 · Vanilla JS |
| Backend | Netlify Functions (Node.js 18+) |
| Database | Google Sheets (API v4) |
| AI | Google Gemini (`gemini-2.5-flash`) |
| Hosting | Netlify |

---

## Project structure

```
├── netlify/
│   └── functions/
│       ├── validar.js        # Validates guest code against Sheets
│       ├── confirmar.js      # Saves RSVP + uploads pixel art to Drive
│       ├── pixelart.js       # Gemini proxy → generates pixel art
│       ├── validar-qr.js     # Door validator endpoint
│       └── sheet-helpers.js  # Shared column mapping utilities
├── public/
│   ├── index.html            # Post-event thank-you page with guest wall
│   ├── puerta.html           # Door QR validator (event staff only)
│   ├── muro.html             # Full-screen guest wall (for projector/display)
│   ├── audio/                # Background music
│   └── img/
│       └── carrousel/        # Event photos (1.png – N.png)
├── .env.example
├── netlify.toml
└── package.json
```

---

## Quick start

```bash
git clone https://github.com/YOUR_USERNAME/digital-event-invite.git
cd digital-event-invite

# Preview UI without any backend (demo mode)
npx serve public
# → open http://localhost:3000, use any name + code format PREFIX-XXXX

# Full backend (requires .env — see SETUP.md)
npm install
netlify dev
# → open http://localhost:8888
```

See [SETUP.md](SETUP.md) for full configuration instructions.

---

## Environment variables

Copy `.env.example` to `.env` and fill in your values:

```
GEMINI_API_KEY=AIza...
GEMINI_IMAGE_MODEL=gemini-2.5-flash
GOOGLE_SHEETS_ID=your_sheet_id
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-account@your-project.iam.gserviceaccount.com
GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

---

## Google Sheets schema

Sheet name must be exactly `Directorio`:

| Col | Header | Description |
|-----|--------|-------------|
| A | Codigo | Unique token, e.g. `PREFIX-X7K9` |
| B | Nombre | Internal nickname (not shown to guest) |
| C | Conjunto | Internal grouping |
| D | Save_the_date | Internal use |
| E | Boletos_Asignados | Maximum seats allowed for this guest |
| F | Boletos_Confirmados | Seats confirmed by the guest |
| G | Nombre_Completo | Full name captured on RSVP |
| H | Correo | Email captured on RSVP |
| I | Teléfono | Phone captured on RSVP |
| J | Estatus | `Pendiente` / `Confirmado` / `Declinado` |
| K | Prioridad | Internal use |
| L | Selfie_URL | Pixel art image stored as a Drive URL |

---

## Adapting for your event

The main things to change when forking this for your own event:

1. **Event data** — dates, venue, itinerary in `public/index.html` (search for `[Tu Nombre]`, `[Evento]`, `[Fecha]` placeholders)
2. **Guest codes** — populate your Sheet with `YOUR_PREFIX-XXXX` codes and update the `ALM-` prefix in `index.html` and `puerta.html`
3. **QR prefix** — search for `EVENTO15|` in `puerta.html` and replace with your own event identifier; update the matching prefix in `index.html` where QR codes are generated
4. **Photos** — replace `public/img/carrousel/1.png – N.png`
5. **Music** — replace `public/audio/musica.mp3`
6. **Color palette** — CSS variables at the top of `index.html` (`:root { --rosa: ... }`)
7. **Gemini prompt** — in `netlify/functions/pixelart.js`, adjust the pixel art style prompt to match your event aesthetic
8. **Gift registry links** — in `public/index.html`, replace the `href="#"` placeholders with your actual registry URLs

---

## How the door validator works

1. Staff opens `/puerta` on their phone before guests arrive
2. Camera activates automatically — point at guest's QR code
3. Validator queries Google Sheets in real time and shows:
   - ✅ Green card: guest is **Confirmado** — name, seat count, pixel art portrait
   - ❌ Red card: code not found or guest declined
4. "Escanear siguiente" resets the scanner for the next guest
5. Manual code search available as fallback if camera is unavailable

---

## Guest flow

1. Receives invite link + unique code via WhatsApp or SMS
2. Enters name + code → validated against Google Sheets
3. Sees personalized greeting, photo carousel, countdown, itinerary
4. Takes a selfie → AI generates pixel art portrait
5. Confirms attendance with full name, WhatsApp, email and seat count
6. Receives QR entry pass (stored in browser, accessible anytime)

---

## Visual identity (default palette)

| Token | Value | Usage |
|---|---|---|
| `--rosa` | `#ff00cc` | Primary — buttons, accents, QR |
| `--lavanda` | `#c084fc` | Secondary — highlights |
| `--azul` | `#38bdf8` | Tertiary — links |
| Background | Canvas 2D animated | Radial blobs + sine waves, reacts to mouse/touch |
| Cards | Glassmorphism | `rgba(255,255,255,0.88)` + blur |
| Fonts | Pixelify Sans · VT323 · Share Tech | Display · mono · body |

---

## License

[MIT](LICENSE) — free to use, modify, and distribute. Attribution appreciated but not required.
