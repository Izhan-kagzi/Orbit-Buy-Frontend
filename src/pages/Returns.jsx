import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiRotateCcw, FiClock } from "react-icons/fi";
import toast from "react-hot-toast";
import api, { getImageUrl } from "../services/api";
import { useAuth } from "../hooks/useAuth";

const WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const deliveredAt = (order) => order.timeline?.find((entry) => entry.status === "Delivered")?.at || order.updatedAt || order.createdAt;
const statusStyle = { requested: "bg-amber-100 text-amber-800", approved: "bg-emerald-100 text-emerald-800", rejected: "bg-red-100 text-red-700" };

export default function Returns() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [orders, setOrders] = useState([]);
  const [returns, setReturns] = useState([]);
  const [reasons, setReasons] = useState({});
  const [busy, setBusy] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const [ordersRes, returnsRes] = await Promise.all([api.get("/orders"), api.get("/returns")]);
      setOrders(ordersRes.orders || []);
      setReturns(returnsRes.returns || []);
    } catch (error) { toast.error(error.message || "Couldn't load return information."); }
    finally { setLoading(false); }
  };
  useEffect(() => { if (!isAuthenticated) navigate("/login"); else load(); }, [isAuthenticated, navigate]);

  const returnMap = useMemo(() => new Map(returns.map((item) => [`${item.orderId}:${item.itemId}`, item])), [returns]);
  const submit = async (order, item) => {
    const key = `${order.id}:${item.id}`;
    if (!reasons[key]?.trim()) { toast.error("Please tell us why you are returning this item."); return; }
    setBusy(key);
    try {
      await api.post("/returns", { orderId: order.id, itemId: item.id, reason: reasons[key] });
      toast.success("Return request submitted for review.");
      await load();
    } catch (error) { toast.error(error.message || "Couldn't submit return request."); }
    finally { setBusy(""); }
  };

  if (loading) return <div className="flex min-h-[60vh] items-center justify-center"><div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-brand-primary" /></div>;
  return <main className="min-h-screen bg-white py-12"><div className="mx-auto max-w-5xl px-5">
    <p className="text-sm font-semibold uppercase tracking-[5px] text-brand-primary">Customer service</p>
    <h1 className="mt-3 font-serif text-4xl text-brand-dark">Returns</h1>
    <p className="mt-2 text-gray-600">Request a return within 7 days after delivery. Our team will review each request.</p>
    <div className="mt-8 space-y-5">
      {orders.length === 0 ? <div className="rounded-2xl border border-gray-200 p-10 text-center text-gray-500">No orders available. <Link className="text-brand-primary underline" to="/shop">Browse the store</Link></div> : orders.map((order) => {
        const delivered = new Date(deliveredAt(order));
        const eligible = order.status === "Delivered" && Date.now() - delivered.getTime() <= WINDOW_MS;
        return <section key={order.id} className="rounded-2xl border border-gray-200 p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-brand-dark">Order #{order.id}</h2><p className="mt-1 text-sm text-gray-500">{order.status} · Delivered {Number.isFinite(delivered.getTime()) ? delivered.toLocaleDateString("en-IN") : "date unavailable"}</p></div><span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">{eligible ? "Return window open" : "Not eligible"}</span></div>
          <div className="space-y-4">{(order.items || []).map((item) => {
            const key = `${order.id}:${item.id}`; const existing = returnMap.get(key);
            return <div key={key} className="grid gap-4 rounded-xl bg-gray-50 p-4 sm:grid-cols-[64px_1fr]">
              <img src={getImageUrl(item.image || item.images?.[0])} alt={item.name} className="h-16 w-16 rounded-lg bg-white object-cover" />
              <div><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-semibold">{item.name}</p><p className="text-sm text-gray-500">Qty: {item.quantity}</p></div>{existing && <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle[existing.status]}`}>Return {existing.status}</span>}</div>
                {existing ? <p className="mt-2 text-sm text-gray-600">Reason: {existing.reason}</p> : eligible ? <div className="mt-3"><textarea value={reasons[key] || ""} onChange={(event) => setReasons((prev) => ({ ...prev, [key]: event.target.value }))} maxLength={1000} rows={2} placeholder="Tell us why you want to return this item" className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-brand-primary" /><button onClick={() => submit(order, item)} disabled={busy === key} className="mt-2 inline-flex items-center gap-2 rounded-xl bg-brand-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-brown disabled:opacity-50"><FiRotateCcw />{busy === key ? "Submitting…" : "Request Return"}</button></div> : <p className="mt-2 inline-flex items-center gap-2 text-sm text-gray-500"><FiClock />Returns are available only within 7 days of delivery.</p>}</div>
            </div>;
          })}</div>
        </section>;
      })}
    </div>
  </div></main>;
}
