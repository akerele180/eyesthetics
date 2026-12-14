/**
 * Loading placeholders shaped like the content that's coming, so the page
 * doesn't jump when it arrives. Announced once to screen readers ("Loading
 * your orders"); the shapes themselves are hidden from them. The pulse stops
 * under prefers-reduced-motion.
 */

import type { ReactNode } from "react";

export function Bone({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`rounded-xl bg-ink/[0.07] motion-safe:animate-pulse ${className}`} />;
}

function Loading({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

/** Account pages: title, then cards. */
export function AccountSkeleton({ label = "Loading your account" }: { label?: string }) {
  return (
    <Loading label={label} className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <Bone className="h-12 w-64 max-w-full" />
        <Bone className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Bone key={i} className="h-24 rounded-[1.5rem]" />
        ))}
      </div>
      <Bone className="h-64 rounded-[2rem]" />
    </Loading>
  );
}

/** Checkout: form on the left, order summary on the right. */
export function CheckoutSkeleton() {
  return (
    <Loading label="Loading checkout" className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
      <div className="flex flex-col gap-5">
        <Bone className="h-8 w-40" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col gap-2">
            <Bone className="h-4 w-28" />
            <Bone className="h-12" />
          </div>
        ))}
      </div>
      <Bone className="h-80 rounded-3xl" />
    </Loading>
  );
}

/** Order status page. */
export function OrderStatusSkeleton() {
  return (
    <Loading label="Checking your order" className="flex flex-col gap-6">
      <Bone className="h-4 w-40" />
      <Bone className="h-12 w-full max-w-lg" />
      <Bone className="h-5 w-full max-w-md" />
      <Bone className="h-56 rounded-3xl" />
    </Loading>
  );
}

/** A heading and a short form (sign-in, confirm pages). */
export function FormSkeleton({ label = "Loading" }: { label?: string }) {
  return (
    <Loading label={label} className="flex flex-col gap-5">
      <Bone className="h-12 w-48" />
      <Bone className="h-4 w-full max-w-sm" />
      <Bone className="h-12" />
      <Bone className="h-12 rounded-full" />
    </Loading>
  );
}

/** Admin: cards then table rows. */
export function AdminSkeleton() {
  return (
    <Loading label="Loading" className="flex flex-col gap-6">
      <Bone className="h-10 w-56" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Bone key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
      <div className="flex flex-col gap-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <Bone key={i} className="h-12" />
        ))}
      </div>
    </Loading>
  );
}

/** The bag: a couple of lines and a summary. */
export function BagSkeleton() {
  return (
    <Loading label="Loading your bag" className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
      <div className="flex flex-col gap-4">
        {[0, 1].map((i) => (
          <div key={i} className="flex items-center gap-4">
            <Bone className="h-24 w-32 shrink-0 rounded-2xl" />
            <div className="flex flex-1 flex-col gap-2">
              <Bone className="h-5 w-40" />
              <Bone className="h-4 w-56 max-w-full" />
            </div>
          </div>
        ))}
      </div>
      <Bone className="h-64 rounded-3xl" />
    </Loading>
  );
}
