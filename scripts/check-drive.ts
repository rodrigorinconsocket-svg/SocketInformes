import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const { neon } = await import("@neondatabase/serverless");
  const { google } = await import("googleapis");

  const dbUrl = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL;
  if (!dbUrl) throw new Error("DATABASE_URL is not set");
  const sql = neon(dbUrl);

  const rows = (await sql`SELECT value FROM app_settings WHERE key = 'drive_oauth'`) as Array<{ value: { refreshToken: string; email: string | null; connectedAt: string } }>;
  if (!rows.length) {
    console.log("No hay registro drive_oauth en app_settings. Conéctate primero en /settings/drive.");
    return;
  }
  const rec = rows[0].value;
  console.log("Cuenta conectada:", rec.email);
  console.log("Refresh token (prefix):", rec.refreshToken.slice(0, 15) + "...");
  console.log("Conectado en:", rec.connectedAt);

  const client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
  client.setCredentials({ refresh_token: rec.refreshToken });

  let token: string | null | undefined;
  try {
    const r = await client.getAccessToken();
    token = r.token;
    console.log("Access token obtenido:", !!token);
  } catch (e) {
    console.error("Error obteniendo access token:", (e as Error).message);
    return;
  }

  // Scopes reales del token
  try {
    const infoRes = await fetch(
      `https://www.googleapis.com/oauth2/v2/tokeninfo?access_token=${token}`
    );
    const info = await infoRes.json();
    console.log("---- tokeninfo ----");
    console.log(JSON.stringify(info, null, 2));
  } catch (e) {
    console.error("Error fetching tokeninfo:", (e as Error).message);
  }

  // Prueba real: listar algo que haya creado la app (debería devolver lista vacía la primera vez)
  try {
    const drive = google.drive({ version: "v3", auth: client });
    const list = await drive.files.list({
      q: "'root' in parents and trashed=false",
      pageSize: 3,
      fields: "files(id,name,mimeType)",
      spaces: "drive",
    });
    console.log("---- drive.files.list (root, lo que ve la app) ----");
    console.log(JSON.stringify(list.data.files, null, 2));
  } catch (e) {
    const err = e as Error & { errors?: unknown; code?: number };
    console.error("Error en drive.files.list:", err.message);
    if (err.errors) console.error("Detalles:", JSON.stringify(err.errors, null, 2));
  }

  // Intento de crear una carpeta mínima
  try {
    const drive = google.drive({ version: "v3", auth: client });
    const created = await drive.files.create({
      requestBody: {
        name: "_socketInformes_test_" + Date.now(),
        mimeType: "application/vnd.google-apps.folder",
        parents: ["root"],
      },
      fields: "id,name,webViewLink",
    });
    console.log("---- drive.files.create folder ----");
    console.log(JSON.stringify(created.data, null, 2));
    if (created.data.id) {
      await drive.files.delete({ fileId: created.data.id });
      console.log("Carpeta de prueba borrada.");
    }
  } catch (e) {
    const err = e as Error & { errors?: unknown; code?: number };
    console.error("Error creando carpeta:", err.message);
    if (err.errors) console.error("Detalles:", JSON.stringify(err.errors, null, 2));
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
