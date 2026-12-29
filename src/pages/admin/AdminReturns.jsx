import { useEffect, useState } from "react";
import { FiCheck, FiX, FiClock, FiUser } from "react-icons/fi";
import toast from "react-hot-toast";
import AdminLayout from "../../components/Admin/AdminLayout";
import TableSkeleton from "../../components/Skeleton/TableSkeleton";
import api, { getImageUrl } from "../../services/api";

export default function AdminReturns() {
  const [requests, setRequests] = useState([]); const [loading, setLoading] = useState(true); const [busy, setBusy] = useState("");
  const load = () => { setLoading(true); api.get("/returns/admin/all").then((res) => setRequests(res.returns || [])).catch(() => setRequests([])).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, []);
  const resolve = async (item, action) => { setBusy(item.id); try { await api.put(`/returns/${item.id}/review`, { action }); toast.success(action === "approve" ? "Return approved." : "Return rejected."); setRequests((prev) => prev.map((row) => row.id === item.id ? { ...row, status: action === "approve" ? "approved" : "rejected" } : row)); } catch (error) { toast.error(error.message || "Couldn't review return."); } finally { setBusy(""); } };
  return <AdminLayout><div className="mb-8"><h1 className="font-serif text-3xl text-brand-dark">Return Requests</h1><p className="mt-1 text-gray-500">Review and approve or reject customer return requests.</p></div>
    {loading ? <div className="overflow-hidden rounded-2xl bg-white shadow"><TableSkeleton rows={5} cols={4} /></div> : requests.length === 0 ? <div className="rounded-2xl bg-white py-20 text-center text-gray-500 shadow"><FiClock className="mx-auto mb-3 text-4xl text-gray-300" />No return requests yet.</div> : <div className="space-y-5">{requests.map((item) => <article key={item.id} className="rounded-2xl bg-white p-5 shadow sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4"><div className="flex items-center gap-4"><img src={getImageUrl(item.itemImage)} alt={item.itemName} className="h-16 w-16 rounded-xl bg-gray-100 object-cover" /><div><h2 className="font-bold text-brand-dark">{item.itemName}</h2><p className="text-sm text-gray-500">Order #{item.orderId} · Qty {item.quantity}</p></div></div><span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${item.status === "requested" ? "bg-amber-100 text-amber-800" : item.status === "approved" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"}`}>{item.status}</span></div>
      <div className="mt-4 rounded-xl bg-gray-50 p-4"><p className="flex items-center gap-2 text-sm font-semibold"><FiUser />{item.customer?.name || "Customer"} · {item.customer?.email || ""}</p><p className="mt-2 text-sm text-gray-700">{item.reason}</p><p className="mt-2 text-xs text-gray-400">Requested {new Date(item.requestedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p></div>
      {item.status === "requested" && <div className="mt-4 flex flex-wrap gap-3"><button disabled={Boolean(busy)} onClick={() => resolve(item, "approve")} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"><FiCheck />Approve Return</button><button disabled={Boolean(busy)} onClick={() => resolve(item, "reject")} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gray-100 px-4 py-3 font-semibold text-gray-700 hover:bg-red-500 hover:text-white disabled:opacity-50"><FiX />Reject</button></div>}
    </article>)}</div>}
  </AdminLayout>;
}
