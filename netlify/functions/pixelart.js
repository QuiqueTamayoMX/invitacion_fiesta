// Genera el avatar pixel art del invitado con un modelo real de generación de
// imágenes (Google Gemini). Recibe la selfie en base64 y devuelve la imagen
// pixel art ya generada, también en base64. Claude NO genera imágenes, por eso
// este flujo usa Gemini en su lugar.

const { google } = require('googleapis');
const { buildColumnMap, requireColumns } = require('./sheet-helpers');

const GEMINI_MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image';
const REQUEST_TIMEOUT_MS = 25000;

const PROMPT = `Convierte esta selfie en un retrato pixel art de 16 bits para una tarjeta coleccionable de unos XV años.
Mantén FIELMENTE el parecido: la misma forma de rostro, los mismos rasgos (ojos, nariz, boca, cejas), peinado, vello facial, tono de piel, edad y expresión. La persona debe quedar CLARAMENTE reconocible — NO la conviertas en otra persona ni alteres su estructura facial ni sus proporciones.
Dale un ligero "glow up" favorecedor pero MUY sutil: piel limpia y luminosa, buena iluminación, mirada despierta, aspecto saludable y radiante. NO adelgaces ni cambies la cara, los rasgos, la edad ni la identidad; es solo una versión halagadora de la MISMA persona.
Estilo 16 bits NÍTIDO y CONSISTENTE: bloques de píxel grandes y uniformes, bordes escalonados, rasgos simplificados, dithering controlado. Que se note claramente que es pixel art, NO una foto con filtro ni una ilustración de líneas suaves.
Usa una paleta luminosa de azules claros y rosas: azul cielo claro #d2ebfa, azul cielo #6eb9f0, rosa #ff66e5, magenta #ff00cc, blanco #ffffff, más tonos de piel naturales.
Retrato centrado de busto, silueta fuerte, con espacio suficiente arriba y abajo.
Reemplaza el fondo por un cielo azul CLARO y luminoso (de #d2ebfa a #6eb9f0), limpio y alegre — NUNCA oscuro ni nocturno. Como mucho unos pocos destellos blancos muy sutiles. El fondo debe quedar claro y suave, sin recargar ni tapar a la persona. NADA de globos, confeti, serpentinas ni cielo de noche.
No agregues texto, logos, fechas, marcos ni otras personas. Evita el fotorrealismo, los degradados suaves, el estilo anime realista y el render 3D.`;

async function codigoValido(codigo) {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY.replace(/\\n/g, '\n'),
    },
    scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
  });
  const sheets = google.sheets({ version: 'v4', auth });
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: process.env.GOOGLE_SHEETS_ID,
    range: 'Directorio!A:Z',
  });
  const rows = res.data.values || [];
  const col = buildColumnMap(rows[0] || []);
  requireColumns(col, ['CODIGO']);
  return rows.some((r) => (r[col.CODIGO] || '').trim().toUpperCase() === codigo.trim().toUpperCase());
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  let body;
  try {
    body = JSON.parse(event.body);
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON' }) };
  }

  const { imageBase64, codigo } = body;

  if (!codigo) {
    return { statusCode: 403, body: JSON.stringify({ error: 'Código requerido' }) };
  }

  try {
    const valid = await codigoValido(codigo);
    if (!valid) {
      return { statusCode: 403, body: JSON.stringify({ error: 'Código no autorizado' }) };
    }
  } catch {
    return { statusCode: 500, body: JSON.stringify({ error: 'Error al validar el código' }) };
  }

  if (!imageBase64) {
    return { statusCode: 400, body: JSON.stringify({ error: 'imageBase64 requerido' }) };
  }

  if (imageBase64.length > 2_000_000) {
    return { statusCode: 413, body: JSON.stringify({ error: 'Imagen demasiado grande' }) };
  }

  if (!process.env.GEMINI_API_KEY) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Falta configurar GEMINI_API_KEY en el servidor.' }) };
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'x-goog-api-key': process.env.GEMINI_API_KEY,
        'Content-Type': 'application/json',
      },
      signal: ctrl.signal,
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: PROMPT },
              { inline_data: { mime_type: 'image/jpeg', data: imageBase64 } },
            ],
          },
        ],
        generationConfig: { responseModalities: ['IMAGE'] },
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      const msg = data && data.error && data.error.message ? data.error.message : 'Error al generar el pixel art';
      return { statusCode: 502, body: JSON.stringify({ error: msg }) };
    }

    // La imagen generada llega como inline data dentro de las partes del candidato.
    const parts =
      (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
    let imageOut = null;
    for (const part of parts) {
      const inline = part.inlineData || part.inline_data;
      if (inline && inline.data) {
        imageOut = inline.data;
        break;
      }
    }

    if (!imageOut) {
      return { statusCode: 502, body: JSON.stringify({ error: 'El modelo no devolvió una imagen. Intenta con otra foto.' }) };
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ success: true, imageBase64: imageOut }),
    };
  } catch (err) {
    const msg = err.name === 'AbortError' ? 'Tiempo de espera agotado. Intenta de nuevo.' : 'Error al generar el pixel art';
    return { statusCode: 500, body: JSON.stringify({ error: msg }) };
  } finally {
    clearTimeout(timer);
  }
};
