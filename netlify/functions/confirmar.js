const { google } = require('googleapis');
const { buildColumnMap, columnLetter, requireColumns } = require('./sheet-helpers');

const SHEET_NAME = 'Directorio';
async function getAuthClient() {
  return new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY.replace(/\\n/g, '\n'),
    },
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
}

// Drive no soporta Service Accounts sin cuota propia.
// Guardamos la imagen como data URL directamente en Sheets (pixel art ~10-20 KB).
function buildDataUrl(base64Image) {
  const mime = base64Image.startsWith('/9j/') ? 'image/jpeg' : 'image/png';
  return `data:${mime};base64,${base64Image}`;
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

  const { codigo, nombreCompleto, correo, telefono, boletos, asiste, selfieBase64 } = body;
  if (!codigo) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Código requerido' }) };
  }

  try {
    const auth = await getAuthClient();
    const sheets = google.sheets({ version: 'v4', auth });

    const readRes = await sheets.spreadsheets.values.get({
      spreadsheetId: process.env.GOOGLE_SHEETS_ID,
      range: `${SHEET_NAME}!A:Z`,
    });

    const rows = readRes.data.values || [];
    const col = buildColumnMap(rows[0] || []);
    requireColumns(col, [
      'CODIGO', 'ASIGNADOS', 'CONFIRMADOS', 'NOMBRE_COMPLETO',
      'CORREO', 'TELEFONO', 'ESTATUS', 'SELFIE_URL',
    ]);
    const rowIndex = rows.findIndex(
      (r) => (r[col.CODIGO] || '').trim().toUpperCase() === codigo.trim().toUpperCase()
    );

    if (rowIndex === -1) {
      return { statusCode: 200, body: JSON.stringify({ success: false, error: 'Código no encontrado' }) };
    }

    const row = rows[rowIndex];
    const estatus = row[col.ESTATUS] || 'Pendiente';

    if (estatus === 'Declinado') {
      return { statusCode: 200, body: JSON.stringify({ success: false, error: 'Este código ya fue declinado' }) };
    }

    const sheetRow = rowIndex + 1; // Sheets is 1-indexed
    let selfieUrl = row[col.SELFIE_URL] || '';

    // Selfie: guardar como data URL en Sheets (pixel art ~10-20 KB, cabe en celda)
    if (selfieBase64 && asiste) {
      selfieUrl = buildDataUrl(selfieBase64);
      console.log('Selfie data URL generada, longitud:', selfieUrl.length);
    }

    const nuevoEstatus = asiste ? 'Confirmado' : 'Declinado';
    const max = parseInt(row[col.ASIGNADOS] || '1', 10);
    const nuevosBoletos = asiste ? Math.min(Math.max(parseInt(boletos, 10) || 1, 1), max) : 0;

    const updates = [
      { range: `${SHEET_NAME}!${columnLetter(col.NOMBRE_COMPLETO)}${sheetRow}`, values: [[nombreCompleto || '']] },
      { range: `${SHEET_NAME}!${columnLetter(col.CORREO)}${sheetRow}`, values: [[correo || '']] },
      { range: `${SHEET_NAME}!${columnLetter(col.TELEFONO)}${sheetRow}`, values: [[telefono || '']] },
      { range: `${SHEET_NAME}!${columnLetter(col.CONFIRMADOS)}${sheetRow}`, values: [[nuevosBoletos]] },
      { range: `${SHEET_NAME}!${columnLetter(col.ESTATUS)}${sheetRow}`, values: [[nuevoEstatus]] },
      { range: `${SHEET_NAME}!${columnLetter(col.SELFIE_URL)}${sheetRow}`, values: [[selfieUrl]] },
    ];

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: process.env.GOOGLE_SHEETS_ID,
      requestBody: { valueInputOption: 'RAW', data: updates },
    });

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        estatus: nuevoEstatus,
        nombreCompleto: nombreCompleto || '',
        boletos: nuevosBoletos,
        selfieUrl,
      }),
    };
  } catch (err) {
    // Log completo para debug en Netlify dashboard
    const detail = err?.response?.data ? JSON.stringify(err.response.data) : err.message;
    console.error('confirmar error:', detail, err.stack);
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: 'Error al guardar la confirmación',
        detail,
      }),
    };
  }
};
