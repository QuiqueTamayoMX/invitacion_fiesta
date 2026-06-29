const { google } = require('googleapis');
const { buildColumnMap, requireColumns } = require('./sheet-helpers');

const SHEET_NAME = 'Directorio';
const CACHE_TTL_MS = 60000;

let _cache = null; // { data: string, ts: number }

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  const now = Date.now();
  if (_cache && now - _cache.ts < CACHE_TTL_MS) {
    return {
      statusCode: 200,
      headers: { 'Cache-Control': 'public, max-age=30' },
      body: _cache.data,
    };
  }

  try {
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
      range: `${SHEET_NAME}!A:Z`,
    });

    const rows = res.data.values || [];
    const col = buildColumnMap(rows[0] || []);
    requireColumns(col, ['NOMBRE_COMPLETO', 'ESTATUS', 'SELFIE_URL']);
    const photos = rows
      .filter(r => r[col.ESTATUS] === 'Confirmado' && r[col.SELFIE_URL])
      .map(r => ({
        url: r[col.SELFIE_URL],
        nombreCompleto: r[col.NOMBRE_COMPLETO] || '',
        nombre: (r[col.NOMBRE_COMPLETO] || '').split(' ')[0],
      }));

    const body = JSON.stringify({ photos });
    _cache = { data: body, ts: Date.now() };

    return {
      statusCode: 200,
      headers: { 'Cache-Control': 'public, max-age=30' },
      body,
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Error al cargar el muro' }) };
  }
};
