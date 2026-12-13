"use client";

import { useActionState, useId } from "react";

import {
  approvePrescription,
  inviteAdmin,
  rejectPrescription,
  setOrderStatus,
  type ActionState,
} from "@/app/admin/actions";
import { buttonClass } from "@/components/ui/button";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/admin/order-status";

const field = "rounded-xl border border-ink/25 bg-surface px-3 py-2";

function Result({ state }: { state: ActionState }) {
  if (state.error) return <p role="alert" className="text-sm font-medium text-accent-strong">{state.error}</p>;
  if (state.ok) return <p role="status" className="text-sm font-medium">{state.ok}</p>;
  return null;
}

export function ReviewPrescription({ prescriptionId }: { prescriptionId: string }) {
  const [approveState, approve, approving] = useActionState(approvePrescription, {});
  const [rejectState, reject, rejecting] = useActionState(rejectPrescription, {});
  const noteId = useId();
  return (
    <div className="flex flex-col gap-4">
      <form action={approve} className="flex flex-col gap-2">
        <input type="hidden" name="prescriptionId" value={prescriptionId} />
        <button type="submit" disabled={approving} className={buttonClass("primary", "md", "w-fit")}>
          {approving ? "Approving…" : "Approve and start making"}
        </button>
        <Result state={approveState} />
      </form>
      <form action={reject} className="flex flex-col gap-2">
        <input type="hidden" name="prescriptionId" value={prescriptionId} />
        <label htmlFor={noteId} className="text-sm font-medium">
          Or mark as not usable. Reason, shown to the customer:
        </label>
        <textarea id={noteId} name="note" rows={2} maxLength={500} className={field} placeholder="e.g. The photo is blurry; the numbers can't be read" />
        <button type="submit" disabled={rejecting} className={buttonClass("secondary", "md", "w-fit")}>
          {rejecting ? "Saving…" : "Not usable: ask for another"}
        </button>
        <Result state={rejectState} />
      </form>
    </div>
  );
}

export function OrderStatusForm({ orderId, allowed }: { orderId: string; allowed: OrderStatus[] }) {
  const [state, action, pending] = useActionState(setOrderStatus, {});
  const ids = { status: useId(), note: useId() };
  if (allowed.length === 0) return <p className="text-sm text-stone">No further changes for this status.</p>;
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="orderId" value={orderId} />
      <label htmlFor={ids.status} className="text-sm font-medium">Move to</label>
      <select id={ids.status} name="status" className={field} defaultValue={allowed[0]}>
        {allowed.map((s) => (
          <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>
        ))}
      </select>
      <label htmlFor={ids.note} className="text-sm font-medium">Note for the log (optional)</label>
      <input id={ids.note} name="note" maxLength={500} className={field} placeholder="e.g. GIG Logistics, waybill 12345" />
      <button type="submit" disabled={pending} className={buttonClass("secondary", "md", "w-fit")}>
        {pending ? "Saving…" : "Update status"}
      </button>
      <Result state={state} />
    </form>
  );
}

export function InviteAdminForm() {
  const [state, action, pending] = useActionState(inviteAdmin, {});
  const ids = { name: useId(), email: useId() };
  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor={ids.name} className="text-sm font-medium">Name</label>
      <input id={ids.name} name="name" required className={field} />
      <label htmlFor={ids.email} className="text-sm font-medium">Email</label>
      <input id={ids.email} name="email" type="email" required className={field} />
      <button type="submit" disabled={pending} className={buttonClass("secondary", "md", "w-fit")}>
        {pending ? "Creating…" : "Create invite link"}
      </button>
      <Result state={state} />
      {state.inviteLink && (
        <p className="rounded-xl bg-panel p-3 text-sm break-all">
          <span className="sr-only">Invite link: </span>
          {state.inviteLink}
        </p>
      )}
    </form>
  );
}
