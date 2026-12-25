import path from "node:path";
import { mkdir } from "node:fs/promises";
import { bundle } from "@remotion/bundler";
import {
  renderMedia,
  selectComposition,
  ensureBrowser,
} from "@remotion/renderer";

let bundledUrlPromise: Promise<string> | null = null;

async function getBundle(): Promise<string> {
  if (bundledUrlPromise) return bundledUrlPromise;
  bundledUrlPromise = (async () => {
    const entry = path.join(process.cwd(), "remotion", "index.ts");
    const bundled = await bundle({ entryPoint: entry });
    return bundled;
  })();
  return bundledUrlPromise;
}

async function renderComposition(
  compositionId: string,
  outName: string,
  inputProps: Record<string, unknown>
): Promise<{ publicPath: string; filePath: string }> {
  // Vercel/serverless no soporta Chromium bundled (>50MB) ni los ~45s de
  // render. El renderer solo corre en el PC local del coach.
  if (process.env.VERCEL) {
    throw new Error(
      "Los vídeos solo se pueden generar desde el PC local. Arranca la app en tu ordenador (npm run dev) y renderiza desde ahí; el .mp4 se guardará en tu PC."
    );
  }

  const outputDir = path.join(process.cwd(), "public", "videos");
  await mkdir(outputDir, { recursive: true });
  const outPath = path.join(outputDir, outName);

  await ensureBrowser();
  const serveUrl = await getBundle();

  const composition = await selectComposition({
    serveUrl,
    id: compositionId,
    inputProps,
  });

  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    outputLocation: outPath,
    inputProps,
    concurrency: 2,
    chromiumOptions: {
      disableWebSecurity: true,
    },
  });

  return {
    publicPath: `/videos/${outName}`,
    filePath: outPath,
  };
}

export function renderWrappedMp4(
  wrappedId: string,
  inputProps: Record<string, unknown>
) {
  return renderComposition("WrappedVideo", `${wrappedId}.mp4`, inputProps);
}

export function renderSessionMp4(
  sessionId: string,
  inputProps: Record<string, unknown>
) {
  return renderComposition(
    "SessionVideo",
    `session-${sessionId}.mp4`,
    inputProps
  );
}
