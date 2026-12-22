import { useEffect, useState } from "react";
import { FiDownload, FiMessageCircle, FiRefreshCw, FiSend } from "react-icons/fi";
import AdminLayout from "../../components/Admin/AdminLayout";
import api, { getImageUrl } from "../../services/api";

const downloadComplaint = (item) => {
  const text = [
    `Complaint: ${item.subject || item.category}`,
    `Customer: ${item.userName} <${item.userEmail}>`,
    `Order: ${item.orderId || "N/A"}`,
    `Category: ${item.category}`,
    `Status: ${item.status}`,
    `Submitted: ${new Date(item.createdAt).toLocaleString()}`,
    "", item.message, "",
    ...((item.replies || []).flatMap((reply) => [`Reply from ${reply.repliedByName} (${new Date(reply.repliedAt).toLocaleString()}):`, reply.message, ""])),
    ...((item.attachments || []).map((file) => `Attachment: ${file.name} — ${getImageUrl(file.url)}`)),
  ].join("\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `complaint-${item.id}.txt`;
  anchor.click();
  URL.revokeObjectURL(url);
};

export default function AdminComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [replyId, setReplyId] = useState(null);
  const [reply, setReply] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true); setError("");
    try { const res = await api.get("/complaints/admin/all"); setComplaints(res?.complaints || []); }
    catch (err) { setError(err.message || "Unable to load customer complaints."); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const sendReply = async (id) => {
    if (!reply.trim()) return;
    setSaving(true); setError("");
    try {
      await api.put(`/complaints/${id}/reply`, { reply: reply.trim() });
      setReplyId(null); setReply(""); await load();
    } catch (err) { setError(err.message || "Unable to send reply."); }
    finally { setSaving(false); }
  };

  return <AdminLayout>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-3xl font-black text-brand-dark">Customer Complaints</h1><p className="mt-1 text-sm text-gray-500">Review customer care requests, download details and reply.</p></div>
      <button onClick={load} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border bg-white px-4 py-2.5 text-sm font-semibold"><FiRefreshCw className={loading ? "animate-spin" : ""} />Refresh</button>
    </div>
    {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    {loading ? <div className="grid gap-4">{[1, 2, 3].map((n) => <div key={n} className="h-40 animate-pulse rounded-2xl bg-white" />)}</div> : complaints.length === 0 ? <div className="rounded-2xl bg-white p-12 text-center text-gray-500">No customer complaints have been submitted.</div> : <div className="space-y-4">
      {complaints.map((item) => <article key={item.id} className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-bold text-brand-dark">{item.subject || item.category}</h2><p className="mt-1 text-sm text-gray-600">{item.userName} · <a className="text-brand-primary underline" href={`mailto:${item.userEmail}`}>{item.userEmail}</a></p><p className="mt-1 text-xs text-gray-500">{item.category}{item.orderId ? ` · Order ${item.orderId}` : ""} · {new Date(item.createdAt).toLocaleString()}</p></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold capitalize text-blue-800">{item.status}</span></div>
        <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-gray-700">{item.message}</p>
        {!!item.attachments?.length && <div className="mt-3 flex flex-wrap gap-3">{item.attachments.map((file, i) => <a key={`${file.url}-${i}`} href={getImageUrl(file.url)} download={file.name} target="_blank" rel="noreferrer" className="text-sm font-semibold text-brand-primary underline">Download {file.name}</a>)}</div>}
        {!!item.replies?.length && <div className="mt-4 space-y-3 border-l-2 border-brand-tan pl-4">{item.replies.map((entry, i) => <div key={i}><p className="text-xs font-semibold text-gray-500">{entry.repliedByName} · {new Date(entry.repliedAt).toLocaleString()}</p><p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">{entry.message}</p></div>)}</div>}
        {replyId === item.id && <div className="mt-4"><textarea value={reply} onChange={(e) => setReply(e.target.value)} maxLength={3000} rows={4} placeholder="Write a reply for the customer…" className="w-full rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-brand-primary" /><div className="mt-2 flex justify-end gap-2"><button onClick={() => { setReplyId(null); setReply(""); }} className="rounded-lg px-4 py-2 text-sm">Cancel</button><button onClick={() => sendReply(item.id)} disabled={saving || !reply.trim()} className="inline-flex items-center gap-2 rounded-lg bg-brand-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><FiSend />{saving ? "Sending…" : "Send reply"}</button></div></div>}
        <div className="mt-5 flex flex-wrap justify-end gap-2 border-t pt-4"><button onClick={() => downloadComplaint(item)} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold"><FiDownload />Download complaint</button><button onClick={() => { setReplyId(item.id); setReply(item.replies?.at(-1)?.message || ""); }} className="inline-flex items-center gap-2 rounded-lg bg-brand-primary px-3 py-2 text-sm font-semibold text-white"><FiMessageCircle />{item.replies?.length ? "Reply again" : "Reply"}</button></div>
      </article>)}
    </div>}
  </AdminLayout>;
}
