import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FiArrowLeft, FiMapPin, FiPackage } from "react-icons/fi";

import api, { getImageUrl } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import OrderProgress from "../components/Orders/OrderProgress";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

export default function OrderTracking() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const loadOrder = useCallback(async () => {
    try {
      const response = await api.get(`/orders/${encodeURIComponent(orderId)}`);
      setOrder(response.order);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
      return undefined;
    }
    loadOrder();
    const timer = window.setInterval(loadOrder, 30_000);
    return () => window.clearInterval(timer);
  }, [isAuthenticated, loadOrder, navigate]);

  if (loading) return <div className="flex min-h-[65vh] items-center justify-center"><div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-brand-primary" /></div>;

  if (failed || !order) {
    return (
      <main className="flex min-h-[65vh] flex-col items-center justify-center px-5 text-center">
        <FiPackage className="mb-4 text-5xl text-gray-300" />
        <h1 className="font-serif text-3xl text-brand-dark">Order not found</h1>
        <p className="mt-2 text-gray-500">We couldn’t load this order. Check the order number and try again.</p>
        <Link to="/orders" className="mt-6 rounded-full bg-brand-primary px-6 py-3 font-semibold text-white">Back to my orders</Link>
      </main>
    );
  }

  const address = order.shippingAddress || {};
  return (
    <main className="min-h-screen bg-gray-50 py-10 sm:py-14">
      <div className="mx-auto max-w-4xl space-y-5 px-5">
        <Link to="/orders" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-brand-primary"><FiArrowLeft /> My orders</Link>
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-primary">Order tracking</p>
            <h1 className="mt-2 font-serif text-3xl text-brand-dark sm:text-4xl">Order {order.id}</h1>
            <p className="mt-2 text-sm text-gray-500">Placed {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
          </div>
          <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand-dark shadow-sm">{order.status}</span>
        </header>

        <OrderProgress order={order} />

        <div className="grid gap-5 md:grid-cols-[1.4fr_1fr]">
          <section className="rounded-2xl border border-gray-200 bg-white p-6">
            <h2 className="font-serif text-xl text-brand-dark">Items in this order</h2>
            <div className="mt-4 divide-y divide-gray-100">
              {order.items?.map((item) => (
                <div key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <img src={getImageUrl(item.image)} alt={item.name || ""} className="h-14 w-14 rounded-xl bg-gray-50 object-cover" />
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-brand-dark">{item.name}</p><p className="mt-1 text-xs text-gray-500">Qty {item.quantity}</p></div>
                  <p className="text-sm font-semibold">{money(item.lineTotal ?? item.price * item.quantity)}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-between border-t border-gray-100 pt-4 font-bold text-brand-dark"><span>Order total</span><span>{money(order.total)}</span></div>
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-6">
            <h2 className="flex items-center gap-2 font-serif text-xl text-brand-dark"><FiMapPin /> Delivery address</h2>
            <p className="mt-4 text-sm font-semibold text-gray-700">{[address.firstName, address.lastName].filter(Boolean).join(" ")}</p>
            <p className="mt-1 text-sm leading-6 text-gray-600">{address.address}{address.apartment ? `, ${address.apartment}` : ""}<br />{[address.city, address.state, address.pincode].filter(Boolean).join(", ")}</p>
            {address.phone && <p className="mt-2 text-sm text-gray-500">{address.phone}</p>}
          </section>
        </div>
      </div>
    </main>
  );
}
