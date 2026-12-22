import { google } from "googleapis";
import MailComposer from "nodemailer/lib/mail-composer";
import { getAuthenticatedClient } from "@/lib/drive/oauth";

export interface SendOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
  attachments?: Array<{
    filename: string;
    content: Buffer;
    contentType?: string;
  }>;
  /** Nombre que aparece junto al "From" (p.ej. "Rodrigo – socketInformes"). */
  fromName?: string;
}

export interface SendResult {
  messageId: string;
  fromEmail: string;
}

/**
 * Construye un mensaje MIME completo y lo envía con la API de Gmail
 * usando la cuenta autorizada del coach.
 */
export async function sendEmailViaGmail(opts: SendOptions): Promise<SendResult> {
  const auth = await getAuthenticatedClient();
  const oauth2 = google.oauth2({ version: "v2", auth });
  const info = await oauth2.userinfo.get();
  const fromEmail = info.data.email;
  if (!fromEmail) {
    throw new Error("No se pudo obtener el email de la cuenta de Google conectada.");
  }
  const from = opts.fromName
    ? `${opts.fromName} <${fromEmail}>`
    : fromEmail;

  const mail = new MailComposer({
    from,
    to: opts.to,
    subject: opts.subject,
    text: opts.text,
    html: opts.html,
    attachments: opts.attachments?.map((a) => ({
      filename: a.filename,
      content: a.content,
      contentType: a.contentType ?? "application/octet-stream",
    })),
  });

  const message: Buffer = await new Promise((resolve, reject) => {
    mail.compile().build((err, msg) => {
      if (err) reject(err);
      else resolve(msg);
    });
  });

  const encoded = message
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const gmail = google.gmail({ version: "v1", auth });
  const res = await gmail.users.messages.send({
    userId: "me",
    requestBody: { raw: encoded },
  });

  if (!res.data.id) throw new Error("Gmail no devolvió messageId.");
  return { messageId: res.data.id, fromEmail };
}
