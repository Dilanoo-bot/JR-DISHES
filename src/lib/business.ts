export const RESTAURANT = {
  lat: -1.2565475,
  lng: 36.9490035,
  name: "JR DISHES",
  location: "New Njiru, Kenya",
  whatsapp: "254741970716",
  whatsappDisplay: "+254 741 970 716",
  tillNumber: "3634420",
  hours: "Monday – Sunday, 6:00 AM – 9:00 PM",
};

/**
 * Delivery fee: KSh 10 per 100 m of ROAD distance (rounded up).
 * 100 m = 10, 500 m = 50, 1 000 m = 100, 2 000 m = 200.
 */
export function deliveryFeeKes(distanceMeters: number): number {
  return Math.ceil(distanceMeters / 100) * 10;
}

export const ORDER_STATUSES = [
  "order_received",
  "pending_payment",
  "payment_verified",
  "confirmed",
  "preparing",
  "ready",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;

export const STATUS_LABELS: Record<string, string> = {
  order_received: "Order Received",
  pending_payment: "Pending Payment",
  payment_verified: "Payment Verified",
  confirmed: "Order Confirmed",
  preparing: "Preparing",
  ready: "Ready for Collection",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  not_required: "Pay on site/collection",
  pending: "Awaiting M-Pesa payment",
  claimed: "Payment submitted — pending verification",
  verified: "Payment verified",
  rejected: "Payment rejected — please resubmit",
};

export function formatKes(n: number | string): string {
  return `KSh ${Number(n).toLocaleString("en-KE")}`;
}
