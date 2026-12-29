import { FiCheck, FiClock, FiPackage, FiTruck, FiHome, FiXCircle } from "react-icons/fi";

const STEPS = [
  { status: "Confirmed", label: "Order confirmed", detail: "Your order is confirmed." },
  { status: "Processing", label: "Preparing your order", detail: "Your items are being packed." },
  { status: "Shipped", label: "On the way", detail: "Your package has left the warehouse." },
  { status: "Delivered", label: "Delivered", detail: "Your package has arrived." },
];

const STATUS_INDEX = { Pending: -1, Confirmed: 0, Processing: 1, Shipped: 2, Delivered: 3 };
const ICONS = [FiCheck, FiPackage, FiTruck, FiHome];

function addBusinessDays(value, amount) {
  const date = new Date(value);
  let remaining = amount;
  while (remaining > 0) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== 0 && date.getDay() !== 6) remaining -= 1;
  }
  return date;
}

function formatDate(value, options = { day: "numeric", month: "short" }) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-IN", options);
}

export function estimatedDelivery(order) {
  if (!order?.createdAt) return null;
  return {
    from: addBusinessDays(order.createdAt, 3),
    to: addBusinessDays(order.createdAt, 7),
  };
}

export default function OrderProgress({ order, compact = false }) {
  const currentIndex = STATUS_INDEX[order.status] ?? -1;
  const eta = estimatedDelivery(order);
  const latestAt = [...(order.timeline || [])].reverse().find((entry) => entry.status === order.status)?.at;
  const isCancelled = order.status === "Cancelled";
  const etaPassed = eta && Date.now() > eta.to.getTime();

  return (
    <section className={`rounded-2xl border border-gray-200 bg-white ${compact ? "p-5" : "p-6 sm:p-8"}`} aria-label="Order delivery progress">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-primary">Delivery progress</p>
          <h2 className="mt-1 text-xl font-serif text-brand-dark">{isCancelled ? "This order was cancelled" : STEPS[currentIndex]?.label || "Order received"}</h2>
          {!isCancelled && eta && (
            <p className="mt-2 text-sm text-gray-600">
              {order.status === "Delivered" ? (
                <>Delivered {formatDate(latestAt || order.updatedAt, { day: "numeric", month: "long", year: "numeric" })}</>
              ) : (
                <>
                  Estimated arrival: <span className="font-semibold text-brand-dark">{formatDate(eta.from)} – {formatDate(eta.to)}</span>
                  <span className="ml-1 text-gray-500">(3–7 business days after ordering)</span>
                </>
              )}
            </p>
          )}
          {etaPassed && order.status !== "Delivered" && !isCancelled && (
            <p className="mt-2 text-sm text-amber-700">This estimate has passed. We’ll update the tracking as soon as the order moves.</p>
          )}
        </div>
        {latestAt && !isCancelled && (
          <p className="inline-flex items-center gap-1.5 rounded-full bg-gray-50 px-3 py-1.5 text-xs text-gray-500">
            <FiClock /> Updated {formatDate(latestAt, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
          </p>
        )}
      </div>

      {isCancelled ? (
        <div className="mt-6 flex items-center gap-3 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
          <FiXCircle className="shrink-0 text-gray-500" size={20} />
          Delivery tracking is no longer active for this order.
        </div>
      ) : (
        <ol className="mt-7 grid gap-4 sm:grid-cols-4" aria-label="Delivery stages">
          {STEPS.map((step, index) => {
            const done = index <= currentIndex;
            const active = index === currentIndex;
            const event = [...(order.timeline || [])].reverse().find((entry) => entry.status === step.status);
            const stageAt = event?.at || (step.status === "Confirmed" && currentIndex >= 0 ? order.createdAt : null);
            const Icon = ICONS[index];
            return (
              <li key={step.status} className="relative flex gap-3 sm:block">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${done ? "bg-brand-primary text-white" : "bg-gray-100 text-gray-400"}`}>
                  <Icon size={17} />
                </div>
                <div className="pt-0.5 sm:pt-3">
                  <p className={`text-sm font-semibold ${done ? "text-brand-dark" : "text-gray-400"}`}>{step.label}</p>
                  <p className="mt-1 text-xs leading-relaxed text-gray-500">{active ? step.detail : stageAt ? formatDate(stageAt, { day: "numeric", month: "short", year: "numeric" }) : "Waiting for this step"}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
