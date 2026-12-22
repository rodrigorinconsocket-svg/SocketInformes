import QRCode from "qrcode";

export async function qrDataUrl(data: string, size = 240): Promise<string> {
  return QRCode.toDataURL(data, {
    margin: 1,
    width: size,
    errorCorrectionLevel: "M",
    color: {
      dark: "#0f172a",
      light: "#ffffff",
    },
  });
}
