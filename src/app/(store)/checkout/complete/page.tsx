import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "@/components/ui/link";
import { Suspense } from "react";

import { ClearCartOnPaid, RefreshWhilePending } from "@/components/cart/payment-status-helpers";
import { ReusePrescription } from "@/components/account/reuse-prescription";
import { PrescriptionUpload } from "@/components/cart/prescription-upload";
import { buttonClass } from "@/components/ui/button";
import { db } from "@/db";
import { checkouts, orders } from "@/db/schema";
import { reusablePrescriptions } from "@/lib/account/prescriptions";
import { getCustomer } from "@/lib/account/session";
import { orderNumberLabel } from "@/lib/commerce/order-email";
import { emailConfigured } from "@/lib/email";
import { USAGE_LABEL } from "@/lib/commerce/types";
import { formatNaira } from "@/lib/money";
import { OrderStatusSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Order status",
  robots: { index: false, follow: false },
};

/**
 * Where Paystack sends the customer back. This page only READS status; it never
 * creates or changes an order (that's the webhook's job).
 */
export default function CompletePage({ searchParams }: PageProps<"/checkout/complete">) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:py-16">
      <Suspense fallback={<OrderStatusSkeleton />}>
        <Status searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Status({ searchParams }: { searchParams: PageProps<"/checkout/complete">["searchParams"] }) {
  const params = await searchParams;
  // We set ?reference= on the callback URL; Paystack may also add reference/trxref.
  const pick = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const reference = pick(params.reference) ?? pick(params.trxref);

  const checkout =
    reference && /^eye-[0-9a-f]{24}$/.test(reference)
      ? await db.query.checkouts.findFirst({ where: eq(checkouts.reference, reference) })
      : undefined;

  if (!checkout) {
    return (
      <Message title="We couldn't find that order" body="Look it up with your order number and email instead, or contact us if you were charged.">
        <Link href="/orders" className={buttonClass("primary")}>
          Find your order
        </Link>
      </Message>
    );
  }

  const order = await db.query.orders.findFirst({
    where: eq(orders.checkoutId, checkout.id),
    with: { items: true, prescriptions: { orderBy: (p, { asc }) => [asc(p.createdAt)] } },
  });

  if (order) {
    const number = orderNumberLabel(order.number);
    // The signed-in owner gets account extras: back to orders, save or reuse a prescription.
    const session = await getCustomer();
    const owner = session !== null && order.customerId === session.user.id;
    const reusable = owner && order.status === "awaiting_prescription" ? await reusablePrescriptions(session.user.id) : [];
    return (
      <div className="flex flex-col gap-8">
        <ClearCartOnPaid />
        {owner && (
          <Link href="/account/orders" className="w-fit text-sm font-semibold underline decoration-accent decoration-2 underline-offset-4">
            Back to your orders
          </Link>
        )}
        <div className="flex flex-col gap-3" role="status">
          <p className="flex items-center gap-2 text-sm font-medium tracking-wide uppercase">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 text-accent-strong" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M8 12.5l2.7 2.5L16 9.5" />
            </svg>
            Payment confirmed
          </p>
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Thank you. Order {number} is in.</h1>
          <p className="text-lg text-stone">
            {order.prescriptionRequired
              ? "Next, we need your prescription. Send it below; we start making your lenses once we've checked it."
              : "We're preparing your order and will let you know when it ships."}
          </p>
        </div>
        {order.prescriptionRequired && (
          <PrescriptionSection
            order={order}
            canSave={owner}
            reusable={reusable.map((p) => ({ id: p.id, label: `${p.mimeType === "application/pdf" ? "PDF" : "Photo"} sent ${dateFmt.format(p.createdAt)}` }))}
          />
        )}
        <section aria-labelledby="items-heading" className="rounded-3xl bg-panel p-6">
          <h2 id="items-heading" className="font-display text-2xl">
            Your order
          </h2>
          <ul className="mt-4 flex flex-col gap-3">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-4">
                <span>
                  {i.quantity} × {i.productName}, {i.colourName}
                  <span className="block text-sm text-stone">
                    {[USAGE_LABEL[i.lensUsage], i.lensOptionName].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="whitespace-nowrap">{formatNaira(i.lineTotalKobo)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-col gap-1 border-t border-ink/10 pt-4">
            <p className="flex justify-between">
              <span>Delivery</span>
              <span>{formatNaira(order.deliveryKobo)}</span>
            </p>
            <p className="flex justify-between text-lg font-medium">
              <span>Total paid</span>
              <span>{formatNaira(order.totalKobo)}</span>
            </p>
          </div>
        </section>
        <p className="text-stone">
          {emailConfigured()
            ? `A confirmation is on its way to ${order.email}.`
            : `Keep your order number, ${number}. To come back to this page, use Find your order (at the bottom of every page) with that number and ${order.email}.`}
        </p>
        <Link href="/eyeglasses" className={buttonClass("secondary", "lg", "w-fit")}>
          Keep shopping
        </Link>
      </div>
    );
  }

  if (checkout.status === "failed") {
    return (
      <Message
        title="We need to check your payment"
        body={`The amount we received didn't match your order. Nothing more will be charged; we'll contact you at ${checkout.email}. Your reference is ${checkout.reference}.`}
      />
    );
  }

  return (
    <Message
      title="Confirming your payment…"
      body={`If you completed payment, this page updates on its own within a minute. If you closed the payment page, your bag is still saved. Your reference is ${checkout.reference}.`}
    >
      <RefreshWhilePending />
      <Link href="/bag" className={buttonClass("secondary", "lg")}>
        Back to your bag
      </Link>
    </Message>
  );
}

function Message({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-5" role="status">
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{title}</h1>
      <p className="max-w-prose text-lg text-stone">{body}</p>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </div>
  );
}

type OrderWithPrescriptions = NonNullable<
  Awaited<ReturnType<typeof db.query.orders.findFirst<{ with: { prescriptions: true } }>>>
>;

const dateFmt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** The customer's view of their prescription: what we've received, what we decided, and the upload form. */
function PrescriptionSection({ order, canSave, reusable }: { order: OrderWithPrescriptions; canSave: boolean; reusable: { id: string; label: string }[] }) {
  const list = order.prescriptions;
  const approved = list.some((p) => p.status === "approved");
  const waiting = list.some((p) => p.status === "submitted");
  const lastRejected = [...list].reverse().find((p) => p.status === "rejected");
  const canUpload = order.status === "awaiting_prescription";

  return (
    <section aria-labelledby="rx-heading" className="flex flex-col gap-5 rounded-3xl border-2 border-ink p-6">
      <h2 id="rx-heading" className="font-display text-2xl">
        Your prescription
      </h2>
      {approved ? (
        <p>We&apos;ve checked your prescription. Your lenses are being made.</p>
      ) : waiting ? (
        <p>
          Thank you, we&apos;ve received it. We&apos;ll check it and contact you at {order.email} if we need
          anything else.
        </p>
      ) : lastRejected ? (
        <div role="alert" className="flex flex-col gap-1">
          <p className="font-medium">We couldn&apos;t use the prescription you sent.</p>
          {lastRejected.reviewNote && <p className="text-stone">{lastRejected.reviewNote}</p>}
          <p className="text-stone">Please send another below.</p>
        </div>
      ) : (
        <p className="text-stone">
          Send a photo or PDF of a recent prescription from your optometrist. It&apos;s encrypted as soon as it
          arrives, and only the people who check prescriptions can see it.
        </p>
      )}
      {list.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm text-stone">
          {list.map((p, i) => (
            <li key={p.id}>
              File {i + 1}, sent {dateFmt.format(p.createdAt)}:{" "}
              {p.status === "submitted" ? "being checked" : p.status === "approved" ? "approved" : "not usable"}
            </li>
          ))}
        </ul>
      )}
      {canUpload && !approved && !waiting && reusable.length > 0 && <ReusePrescription reference={order.reference} saved={reusable} />}
      {canUpload && !approved && <PrescriptionUpload reference={order.reference} hasPrevious={list.length > 0} canSave={canSave} />}
    </section>
  );
}
