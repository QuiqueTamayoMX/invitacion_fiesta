# SETUP.md

Step-by-step instructions to configure and run the project.

---

## Prerequisites

- Node.js 18+
- npm
- Google account (Sheets + Drive)
- Google Gemini API key (for pixel art generation)
- Netlify account (for deployment)

---

## 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/digital-event-invite.git
cd digital-event-invite
npm install
```

---

## 2. Preview without backend (demo mode)

To review the UI without any configuration:

```bash
npx serve public
```

Open `http://localhost:3000`, enter any name and a code in the format `PREFIX-XXXX`.  
Demo mode activates automatically when the backend is unavailable on `localhost`. In production, it always validates against Google Sheets.

---

## 3. Google Cloud — Service Account

### 3a. Create a project and enable APIs

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a new project (e.g. `my-event-invite`)
3. Enable **Google Sheets API**: `APIs & Services → Library → Google Sheets API → Enable`
4. Enable **Google Drive API**: `APIs & Services → Library → Google Drive API → Enable`

### 3b. Create a Service Account and download the key

1. Go to `IAM & Admin → Service Accounts → + Create Service Account`
2. Name it (e.g. `event-sheets`) → Create and continue → Done
3. Open the created account → **Keys** tab → `Add key → Create new key → JSON`
4. A `.json` file downloads — keep it safe, **never commit it to the repo**

### 3c. Share your Google Sheet with the service account

1. Copy the `client_email` from the downloaded JSON
2. Open your Google Sheet → **Share** → paste the email → role **Editor** → Send

---

## 4. Environment variables

Create a `.env` file in the project root (copy from `.env.example`):

```
GEMINI_API_KEY=AIza...
GEMINI_IMAGE_MODEL=gemini-2.5-flash
GOOGLE_SHEETS_ID=1aBcDeFgHiJkLmNoPqRsTuVwXyZ
GOOGLE_SERVICE_ACCOUNT_EMAIL=event-sheets@my-project.iam.gserviceaccount.com
GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nXXXX\n-----END PRIVATE KEY-----\n"
```

**Where to get each value:**
- `GEMINI_API_KEY`: [aistudio.google.com](https://aistudio.google.com/apikey) → Get API key
- `GEMINI_IMAGE_MODEL`: use `gemini-2.5-flash` (default, fast) — change only if you need a different model
- `GOOGLE_SHEETS_ID`: the long block in your Sheet URL → `spreadsheets/d/`**`THIS_BLOCK`**`/edit`
- `GOOGLE_SERVICE_ACCOUNT_EMAIL`: `client_email` field from the downloaded JSON
- `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`: `private_key` field from the JSON (include literal `\n`, inside double quotes)

---

## 5. Run with full backend (local)

```bash
npm install -g netlify-cli   # first time only
netlify dev
```

Open `http://localhost:8888` and enter a real code from your Sheet (e.g. `PREFIX-X7K9`).

---

## 6. Google Sheet structure

The sheet must be named exactly `Directorio` with these column headers in row 1:

| Col | Header | Notes |
|-----|--------|-------|
| A | Codigo | Unique guest token, format `PREFIX-XXXX` |
| B | Nombre | Internal nickname |
| C | Conjunto | Internal grouping |
| D | Save_the_date | Internal use |
| E | Boletos_Asignados | Max seats allowed |
| F | Boletos_Confirmados | Seats confirmed (written by the app) |
| G | Nombre_Completo | Full name (written by the app on RSVP) |
| H | Correo | Email (written by the app) |
| I | Teléfono | Phone (written by the app) |
| J | Estatus | `Pendiente` / `Confirmado` / `Declinado` |
| K | Prioridad | Internal use |
| L | Selfie_URL | Pixel art Drive URL (written by the app) |

Columns can be in any order — the app maps them by header name. Accented/unaccented variants are handled automatically.

**Guest codes** should use the format `PREFIX-XXXX` (uppercase letters and digits, avoid `O`, `0`, `I`, `1` to prevent confusion).

---

## 7. Deploy to Netlify

1. Go to [app.netlify.com](https://app.netlify.com) → **Add new site → Import an existing project → GitHub**
2. Select your repo
3. Build settings:
   - Build command: *(leave empty)*
   - Publish directory: `public`
   - Functions directory: `netlify/functions`
4. Click **Deploy site**

### Add environment variables in Netlify

1. `Site configuration → Environment variables`
2. Add the same variables from your `.env` file
3. `Deploys → Trigger deploy` so the new variables take effect

---

## 8. Customizing for your event

| What to change | Where |
|---|---|
| Event name, dates, venue | `public/index.html` — search for `[Tu Nombre]`, `[Evento]`, `[Fecha]` |
| Guest code prefix (`ALM-`) | `public/index.html` and `public/puerta.html` — search for `ALM-` |
| QR identifier (`EVENTO15\|`) | `public/puerta.html` — replace `QR_PREFIX` constant with your own event key |
| Color palette | `:root { --rosa: ... }` at the top of `public/index.html` |
| Fonts | Google Fonts `<link>` tags in `<head>` |
| Photo carousel | Replace `public/img/carrousel/1.png` – `N.png` |
| Background music | Replace `public/audio/musica.mp3` |
| Pixel art prompt / style | `netlify/functions/pixelart.js` — edit the Gemini prompt |
| Door validator branding | `public/puerta.html` — header text and colors |
| Gift registry links | `public/index.html` — replace `href="#"` with your actual URLs |

---

## 9. Included assets

| Path | Description |
|------|-------------|
| `public/audio/musica.mp3` | Background music |
| `public/img/carrousel/1–N.png` | Photo carousel images |

These files are committed and need no additional configuration.

---

## Notes

- The `.env` file is **never** committed (listed in `.gitignore`)
- The service account JSON is **never** committed
- Valid values for the `Estatus` column: `Pendiente`, `Confirmado`, `Declinado`
- `Declinado` is irreversible from the frontend
- Demo mode (`npx serve public`) only works on `localhost`
