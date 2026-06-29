const { google } = require('googleapis');
const { buildColumnMap, requireColumns } = require('./sheet-helpers');

const SHEET_NAME = 'Directorio';

async function getSheetsClient() {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY.replace(/\\n/g, '\n'),
    },
    scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
  });
  return google.sheets({ version: 'v4', auth });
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

  const codigo = (body.codigo || '').trim().toUpperCase();
  if (!codigo) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Código requerido' }) };
  }

  try {
    const sheets = await getSheetsClient();
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: process.env.GOOGLE_SHEETS_ID,
      range: `${SHEET_NAME}!A:Z`,
    });

    const rows = res.data.values || [];
    const col = buildColumnMap(rows[0] || []);
    requireColumns(col, ['CODIGO', 'ASIGNADOS', 'CONFIRMADOS', 'ESTATUS', 'NOMBRE_COMPLETO', 'SELFIE_URL']);
    const row = rows.find((r) => (r[col.CODIGO] || '').trim().toUpperCase() === codigo);

    if (!row) {
      return {
        statusCode: 200,
        body: JSON.stringify({ success: false, error: 'Código no encontrado' }),
      };
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        codigo: row[col.CODIGO],
        asignados: parseInt(row[col.ASIGNADOS] || '1', 10),
        confirmados: parseInt(row[col.CONFIRMADOS] || '0', 10),
        estatus: row[col.ESTATUS] || 'Pendiente',
        nombreCompleto: row[col.NOMBRE_COMPLETO] || '',
        selfieUrl: row[col.SELFIE_URL] || '',
      }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Error al consultar la base de datos' }),
    };
  }
};
