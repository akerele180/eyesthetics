"use client";

import Link from "@/components/ui/link";
import { useState } from "react";

import { confirmAction, unsubscribeAction } from "@/app/(store)/newsletter/actions";
import { buttonClass } from "@/components/ui/button";

/**
 * A button, not an automatic action on page load: email security scanners open
 * links, and they mustn't confirm or unsubscribe anyone by doing so.
 */
export function NewsletterConfirm({ purpose, email, token }: { purpose: "confirm" | "unsubscribe"; email: string; token: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "bad">("idle");
  const copy =
    purpose === "confirm"
      ? { button: "Yes, sign me up", done: "You're on the list. Thank you.", doneBody: "Look out for us in your inbox. Every email has an unsubscribe link." }
      : { button: "Unsubscribe", done: "You're unsubscribed.", doneBody: "You won't get the newsletter any more. Order emails still arrive if you buy from us." };

  if (state === "done" || state === "bad") {
    return (
      <div role="status" className="flex flex-col gap-3">
        <p className="font-display text-3xl">{state === "done" ? copy.done : "That link didn't work."}</p>
        <p className="text-stone">{state === "done" ? copy.doneBody : "It may be incomplete. Try the link from the email again, or sign up afresh at the bottom of any page."}</p>
        <Link href="/" className={buttonClass("secondary", "md", "w-fit")}>
          Back to the shop
        </Link>
      </div>
    );
  }
  return (
    <button
      type="button"
      disabled={state === "busy"}
      onClick={async () => {
        setState("busy");
        const fn = purpose === "confirm" ? confirmAction : unsubscribeAction;
        const res = await fn(email, token).catch(() => ({ ok: false }));
        setState(res.ok ? "done" : "bad");
      }}
      className={buttonClass("primary", "lg", "w-fit")}
    >
      {state === "busy" ? "One moment…" : copy.button}
    </button>
  );
}
