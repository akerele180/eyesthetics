import Link from "@/components/ui/link";

import { FrameDrawing } from "@/components/catalogue/frame-drawing";
import { buttonClass } from "@/components/ui/button";
import { IconCheck } from "@/components/ui/icons";
import { CUSTOMER_STATUS, ORDER_STEPS } from "@/lib/account/order-labels";
import type { AccountOrder } from "@/lib/account/orders";
import { orderNumberLabel } from "@/lib/commerce/order-email";
import { USAGE_LABEL } from "@/lib/commerce/types";
import { formatNaira } from "@/lib/money";

import { BuyAgainButton } from "./buy-again-button";
import { dateShort } from "./ui";

/** One order in the account: status in words and steps (not colour alone), its pairs, and what to do next. */
export function OrderCard({ order }: { order: AccountOrder }) {
  const status = CUSTOMER_STATUS[order.status];
  const needsRx = order.status === "awaiting_prescription";
  const rxWaiting = order.prescriptions.some((p) => p.status === "submitted");
  const href = `/checkout/complete?reference=${order.reference}`;

  return (
    <article className="flex flex-col gap-5 rounded-[2rem] bg-panel p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl">{orderNumberLabel(order.number)}</h2>
          <p className="text-sm text-stone">
            Placed {dateShort.format(order.createdAt)} · {formatNaira(order.totalKobo)}
          </p>
        </div>
        <p className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-sm font-semibold">
          <span aria-hidden="true" className={`size-2 rounded-full ${status.step === 0 ? "bg-stone" : needsRx || order.status === "needs_attention" ? "bg-accent" : "bg-brand"}`} />
          {needsRx && rxWaiting ? "Checking your prescription" : status.label}
        </p>
      </div>

      {status.step > 0 && (
        <ol className="grid grid-cols-4 gap-2" aria-label="Progress">
          {ORDER_STEPS.map((label, i) => {
            const done = i + 1 <= status.step;
            return (
              <li key={label} className="flex flex-col gap-2">
                <span aria-hidden="true" className={`h-1.5 rounded-full ${done ? "bg-brand" : "bg-ink/10"}`} />
                <span className={`flex items-center gap-1 text-xs ${done ? "font-semibold text-ink" : "text-stone"}`}>
                  {done && <IconCheck size={14} />}
                  {label}
                  <span className="sr-only">{done ? ", done" : ", not yet"}</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <ul className="flex flex-col gap-3">
        {order.items.map((i) => (
          <li key={i.id} className="flex items-center gap-4">
            <div className="flex h-14 w-24 shrink-0 items-center justify-center rounded-2xl bg-surface/70 px-2">
              {i.frame ? <FrameDrawing frame={i.frame} idPrefix={`order-${i.id}`} /> : null}
            </div>
            <div className="min-w-0">
              <p className="font-semibold">
                {i.quantity > 1 && `${i.quantity} × `}
                {i.href ? (
                  <Link href={i.href} className="underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ink">
                    {i.productName}
                  </Link>
                ) : (
                  i.productName
                )}
                , {i.colourName}
              </p>
              <p className="text-sm text-stone">{[USAGE_LABEL[i.lensUsage], i.lensOptionName].filter(Boolean).join(" · ")}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-3">
        <Link href={href} className={buttonClass(needsRx && !rxWaiting ? "primary" : "secondary")}>
          {needsRx && !rxWaiting ? "Send your prescription" : "View order"}
        </Link>
        <BuyAgainButton orderId={order.id} />
      </div>
    </article>
  );
}
