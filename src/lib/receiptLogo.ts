import { readFile } from "fs/promises";
import { resolve, join, basename } from "path";
import sharp from "sharp";
import { getUploadDir, UPLOAD_URL_PREFIX } from "./uploadStorage";

// Loads whatever logo the site's own header shows (an admin-uploaded logo via
// uploadStorage, or the static public/images/logo.png fallback), normalised
// to PNG so pdfkit (JPEG/PNG only -- see buildOrderReceiptPdf) can always
// decode it.
//
// The two receipt PDF routes used to fetch this back over HTTP from this
// same server (`fetch(`${origin}${logoUrl}`)`). That worked in local dev but
// can silently fail in production behind a CDN/edge proxy treating a
// server-to-self request differently than a real browser request (confirmed
// on cosmetics.ke's own Cloudflare front end -- see that project's
// src/lib/receiptLogo.ts). Reading storage directly sidesteps that network
// hop entirely. `basename()` on the upload filename guards against a
// malformed/legacy logoUrl value ever escaping the uploads directory.
export async function getReceiptLogo(logoUrl: string | null): Promise<Buffer | null> {
  try {
    let raw: Buffer | null = null;

    if (logoUrl && logoUrl.startsWith(`${UPLOAD_URL_PREFIX}/`)) {
      const filename = basename(logoUrl.slice(UPLOAD_URL_PREFIX.length + 1));
      try {
        raw = await readFile(join(getUploadDir(), filename));
      } catch {
        // Uploaded logo missing/unreadable -- fall through to the static one.
      }
    }

    if (!raw) {
      // The static fallback -- bundled into dist/client at build time
      // (production), or served straight from public/ in dev.
      const relative = (logoUrl && !logoUrl.startsWith(`${UPLOAD_URL_PREFIX}/`) ? logoUrl : "/images/logo.png").replace(/^\//, "");
      for (const base of ["dist/client", "public"]) {
        try {
          raw = await readFile(resolve(process.cwd(), base, relative));
          break;
        } catch {
          // Try the next candidate location.
        }
      }
    }

    if (!raw) return null;
    return await sharp(raw).png().toBuffer();
  } catch {
    // Logo is cosmetic -- never fail the PDF over it.
    return null;
  }
}
