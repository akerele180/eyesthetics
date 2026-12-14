"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { buyAgainAction } from "@/app/(store)/account/actions";
import { addToCart } from "@/components/cart/cart-store";
import { buttonClass } from "@/components/ui/button";
import { IconRepeat } from "@/components/ui/icons";
import { useNavigationPending } from "@/components/ui/navigation-progress";

/** Adds the same frames, colours and lenses (at today's prices) to the bag. */
export function BuyAgainButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [state, setState] = useState<{ busy: boolean; msg?: string }>({ busy: false });
  const [navigating, startNavigation] = useTransition();
  useNavigationPending(navigating);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={state.busy}
        onClick={async () => {
          setState({ busy: true });
          const res = await buyAgainAction(orderId).catch(() => ({ error: "That didn't work. Please try again." }));
          if ("error" in res) return setState({ busy: false, msg: res.error });
          res.items.forEach((i) => addToCart(i, i.quantity));
          if (res.dropped && res.items.length === 0) return setState({ busy: false, msg: "These frames aren't on sale any more." });
          startNavigation(() => router.push(res.dropped ? "/bag?some-unavailable=1" : "/bag"));
        }}
        className={buttonClass("secondary", "md", "gap-2")}
      >
        <IconRepeat size={18} />
        {state.busy ? "Adding…" : "Buy again"}
      </button>
      <p role="status" aria-live="polite" className="text-sm font-medium text-error">
        {state.msg ?? ""}
      </p>
    </div>
  );
}
