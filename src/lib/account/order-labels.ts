import type { OrderStatus } from "@/lib/admin/order-status";

/** How each order status reads to the shopper (admin wording lives in order-status.ts). */
export const CUSTOMER_STATUS: Record<OrderStatus, { label: string; detail: string; step: number }> = {
  awaiting_prescription: { label: "Waiting for your prescription", detail: "Send it from the order page so we can make your lenses.", step: 1 },
  processing: { label: "Being made", detail: "We're making your lenses and checking your pair.", step: 2 },
  needs_attention: { label: "We're looking into it", detail: "Something needs a closer look. We'll contact you.", step: 2 },
  shipped: { label: "On its way", detail: "Your pair has left us.", step: 3 },
  delivered: { label: "Delivered", detail: "Enjoy your new pair.", step: 4 },
  cancelled: { label: "Cancelled", detail: "This order was cancelled.", step: 0 },
  refunded: { label: "Refunded", detail: "This order was refunded.", step: 0 },
};

export const ORDER_STEPS = ["Paid", "Being made", "On its way", "Delivered"] as const;
