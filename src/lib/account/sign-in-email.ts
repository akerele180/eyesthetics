/** The sign-in code email. Server only. */

import "server-only";

import { emailConfigured, sendEmail } from "@/lib/email";

export async function sendSignInCode(email: string, code: string) {
  if (!emailConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Email isn't set up (RESEND_API_KEY, EMAIL_FROM), so sign-in codes can't be sent.");
    }
    // Local development only, so sign-in works before Resend is set up. Never in production.
    console.info(`[dev] Sign-in code for ${email}: ${code}`);
    return;
  }
  const spaced = `${code.slice(0, 3)} ${code.slice(3)}`;
  await sendEmail({
    to: email,
    subject: `${spaced} is your Eyesthetics sign-in code`,
    text: `Your Eyesthetics sign-in code is ${spaced}.\n\nIt works for 10 minutes. If you didn't ask for it, you can ignore this email; nobody can sign in without the code.`,
    html: `<div style="font-family:Arial,Helvetica,sans-serif;color:#2d1b4e;background:#faf5ff;padding:32px">
  <p style="font-size:16px;margin:0 0 16px">Your Eyesthetics sign-in code:</p>
  <p style="font-size:32px;font-weight:800;letter-spacing:6px;margin:0 0 24px">${spaced}</p>
  <p style="font-size:14px;color:#645775;margin:0">It works for 10 minutes. If you didn't ask for it, you can ignore this email; nobody can sign in without the code.</p>
</div>`,
  });
}
