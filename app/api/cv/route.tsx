import type { NextRequest } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import CvDocument from "@/lib/cv/CvDocument";
import { buildCv } from "@/lib/cv/buildCv";
import { defaultLocale, locales } from "@/i18n";
import type { CVLang } from "@/types";

export const runtime = "nodejs";

// Language: ?lang=id|en  →  the site's "locale" cookie  →  the site default.
function pickLang(req: NextRequest): CVLang {
  const requested =
    req.nextUrl.searchParams.get("lang") ?? req.cookies.get("locale")?.value;
  return locales.find((l) => l === requested) ?? defaultLocale;
}

export async function GET(req: NextRequest) {
  const cv = await buildCv(pickLang(req));
  if (!cv) {
    return Response.json({ error: "CV data not found" }, { status: 404 });
  }

  const pdf = await renderToBuffer(<CvDocument cv={cv} />);

  // RFC 5987 filename* keeps spaces/unicode safe; plain filename is the ASCII fallback.
  const fileName = cv.meta.fileName;
  const ascii = fileName.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
