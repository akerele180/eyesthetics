/** Order statuses: labels and which moves an admin may make. Safe anywhere. */

export type OrderStatus =
  | "awaiting_prescription"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded"
  | "needs_attention";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  awaiting_prescription: "Awaiting prescription",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
  needs_attention: "Needs attention",
};

/**
 * Allowed manual moves. Approving a prescription moves awaiting_prescription to
 * processing automatically. Refunds themselves are made in the Paystack
 * dashboard; "refunded" records that it was done.
 */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  awaiting_prescription: ["cancelled", "needs_attention"],
  processing: ["shipped", "cancelled", "needs_attention"],
  shipped: ["delivered", "needs_attention"],
  delivered: ["needs_attention"],
  cancelled: ["refunded"],
  refunded: [],
  needs_attention: ["awaiting_prescription", "processing", "cancelled", "refunded"],
};

export const ORDER_STATUS_ORDER: OrderStatus[] = [
  "needs_attention",
  "awaiting_prescription",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];
