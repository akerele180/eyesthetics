/**
 * The only way to read a prescription: signed-in admins, every access logged.
 * Decrypted in memory and streamed with no-cache headers; never written
 * anywhere in plaintext.
 */

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { prescriptions } from "@/db/schema";
import { recordAudit } from "@/lib/admin/audit";
import { getAdmin } from "@/lib/admin/session";
import { decrypt } from "@/lib/prescriptions/crypto";
import { canPreviewInline } from "@/lib/prescriptions/files";
import { getEncrypted } from "@/lib/prescriptions/storage";

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "application/pdf": "pdf",
};

export async function GET(request: Request, { params }: RouteContext<"/admin/prescriptions/[id]/file">) {
  const admin = await getAdmin();
  if (!admin) return new Response("Sign in required", { status: 401 });

  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response("Not found", { status: 404 });
  const rx = await db.query.prescriptions.findFirst({ where: eq(prescriptions.id, id) });
  if (!rx) return new Response("Not found", { status: 404 });

  const download = new URL(request.url).searchParams.has("download") || !canPreviewInline(rx.mimeType);
  // Log before releasing the data: no record, no file.
  await recordAudit({
    actor: admin.actor,
    action: "prescription.view",
    targetType: "prescription",
    targetId: rx.id,
    details: { orderId: rx.orderId, download },
  });

  const plain = decrypt(await getEncrypted(rx.storageKey), rx.keyId);
  return new Response(new Uint8Array(plain), {
    headers: {
      "Content-Type": rx.mimeType,
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="prescription-${rx.id.slice(0, 8)}.${EXT[rx.mimeType] ?? "bin"}"`,
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      // Images open in a sandboxed tab (no scripts, no access to the admin
      // session). Chrome's PDF viewer renders blank under `sandbox`, so PDFs
      // get a strict policy without it.
      "Content-Security-Policy":
        rx.mimeType === "application/pdf"
          ? "default-src 'none'; object-src 'self'; frame-ancestors 'none'"
          : "sandbox; default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'",
      "Referrer-Policy": "no-referrer",
    },
  });
}
