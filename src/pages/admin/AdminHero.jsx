import { useEffect, useRef, useState } from "react";
import { FiArrowDown, FiArrowUp, FiImage, FiPlus, FiSave, FiTrash2, FiVideo } from "react-icons/fi";
import toast from "react-hot-toast";
import AdminLayout from "../../components/Admin/AdminLayout";
import api, { getImageUrl } from "../../services/api";
import heroData from "../../components/Hero/heroData";

const mediaUrl = (value) => String(value || "").startsWith("/uploads/") ? getImageUrl(value) : value;
const cloneDefaults = () => heroData.map((slide) => ({ ...slide }));

export default function AdminHero() {
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const previewUrls = useRef(new Set());

  useEffect(() => () => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrls.current.clear();
  }, []);

  useEffect(() => {
    let active = true;
    api.get("/settings/hero")
      .then((res) => { if (active) setSlides(Array.isArray(res?.slides) && res.slides.length ? res.slides : cloneDefaults()); })
      .catch((err) => { if (active) { setError(err.message || "Unable to load hero slides."); setSlides(cloneDefaults()); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const addFiles = (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    if (slides.length + files.length > 12) { toast.error("You can add up to 12 hero slides."); return; }
    const additions = files.map((file) => {
      const type = file.type.startsWith("video/") ? "video" : "image";
      const preview = URL.createObjectURL(file);
      previewUrls.current.add(preview);
      return {
        id: `hero-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        type,
        media: preview,
        pendingFile: file,
        tag: "",
        title: "",
        primaryButton: "Shop Now",
        primaryLink: "/shop",
        secondaryButton: "",
        secondaryLink: "/shop",
      };
    });
    setSlides((current) => [...current, ...additions]);
    setError("");
  };

  const updateSlide = (id, field, value) => setSlides((current) => current.map((slide) => slide.id === id ? { ...slide, [field]: value } : slide));

  const replaceMedia = (id, file) => {
    if (!file) return;
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) { toast.error("Choose an image or video file."); return; }
    setSlides((current) => current.map((slide) => {
      if (slide.id !== id) return slide;
      if (slide.pendingFile && slide.media.startsWith("blob:")) {
        URL.revokeObjectURL(slide.media);
        previewUrls.current.delete(slide.media);
      }
      const preview = URL.createObjectURL(file);
      previewUrls.current.add(preview);
      return { ...slide, media: preview, type: file.type.startsWith("video/") ? "video" : "image", pendingFile: file };
    }));
  };

  const moveSlide = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= slides.length) return;
    setSlides((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const removeSlide = (id) => {
    setSlides((current) => {
      const removed = current.find((slide) => slide.id === id);
      if (removed?.pendingFile && removed.media.startsWith("blob:")) {
        URL.revokeObjectURL(removed.media);
        previewUrls.current.delete(removed.media);
      }
      return current.filter((slide) => slide.id !== id);
    });
  };

  const save = async () => {
    if (!slides.length) { setError("Keep at least one hero slide."); return; }
    setSaving(true); setError("");
    try {
      const uploaded = [];
      for (const slide of slides) {
        if (!slide.pendingFile) { uploaded.push(slide); continue; }
        const data = new FormData();
        data.append("media", slide.pendingFile);
        const result = await api.post("/settings/hero/media", data, { isFormData: true });
        uploaded.push({ ...slide, media: result.media, type: result.type, pendingFile: undefined });
      }
      const payload = uploaded.map(({ pendingFile, ...slide }) => slide);
      const result = await api.put("/settings/hero", { slides: payload });
      slides.forEach((slide) => {
        if (slide.pendingFile && slide.media.startsWith("blob:")) {
          URL.revokeObjectURL(slide.media);
          previewUrls.current.delete(slide.media);
        }
      });
      setSlides(result.slides || payload);
      toast.success("Hero media updated.");
    } catch (err) {
      setError(err.message || "Unable to save hero media.");
    } finally { setSaving(false); }
  };

  return <AdminLayout>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-3xl font-black text-brand-dark">Homepage Hero Media</h1><p className="mt-1 text-sm text-gray-500">Add images and videos, replace or remove slides, and set their display order.</p></div>
      <button type="button" onClick={save} disabled={saving || loading} className="inline-flex items-center gap-2 rounded-xl bg-brand-primary px-5 py-3 font-semibold text-white disabled:opacity-50"><FiSave />{saving ? "Saving…" : "Save changes"}</button>
    </div>
    {error && <p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    <label className="mb-6 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-brand-primary bg-white px-5 py-3 font-semibold text-brand-primary hover:bg-blue-50"><FiPlus />Add images or videos<input type="file" accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime" multiple className="hidden" onChange={addFiles} /></label>
    {loading ? <div className="h-56 animate-pulse rounded-2xl bg-white" /> : <div className="space-y-4">
      {slides.map((slide, index) => <article key={slide.id} className="grid gap-5 rounded-2xl bg-white p-4 shadow-sm md:grid-cols-[220px_1fr] md:p-5">
        <div className="relative aspect-video overflow-hidden rounded-xl bg-gray-100 md:aspect-[4/3]">
          {slide.type === "video" ? <video src={mediaUrl(slide.media)} muted playsInline controls className="h-full w-full object-cover" /> : <img src={mediaUrl(slide.media)} alt={slide.title || `Hero slide ${index + 1}`} className="h-full w-full object-cover" />}
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-xs font-semibold text-white">{slide.type === "video" ? <FiVideo /> : <FiImage />}{slide.type} · {index + 1}</span>
        </div>
        <div className="min-w-0">
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-gray-600">Eyebrow<input value={slide.tag || ""} onChange={(e) => updateSlide(slide.id, "tag", e.target.value)} maxLength={120} className="mt-1 w-full rounded-lg border p-2.5 text-sm font-normal text-gray-900" /></label>
            <label className="text-xs font-semibold text-gray-600">Heading<input value={slide.title || ""} onChange={(e) => updateSlide(slide.id, "title", e.target.value)} maxLength={180} className="mt-1 w-full rounded-lg border p-2.5 text-sm font-normal text-gray-900" /></label>
            <label className="text-xs font-semibold text-gray-600">Main button<input value={slide.primaryButton || ""} onChange={(e) => updateSlide(slide.id, "primaryButton", e.target.value)} maxLength={60} className="mt-1 w-full rounded-lg border p-2.5 text-sm font-normal text-gray-900" /></label>
            <label className="text-xs font-semibold text-gray-600">Main button link<input value={slide.primaryLink || ""} onChange={(e) => updateSlide(slide.id, "primaryLink", e.target.value)} maxLength={300} className="mt-1 w-full rounded-lg border p-2.5 text-sm font-normal text-gray-900" /></label>
            <label className="text-xs font-semibold text-gray-600">Second button<input value={slide.secondaryButton || ""} onChange={(e) => updateSlide(slide.id, "secondaryButton", e.target.value)} maxLength={60} className="mt-1 w-full rounded-lg border p-2.5 text-sm font-normal text-gray-900" /></label>
            <label className="text-xs font-semibold text-gray-600">Second button link<input value={slide.secondaryLink || ""} onChange={(e) => updateSlide(slide.id, "secondaryLink", e.target.value)} maxLength={300} className="mt-1 w-full rounded-lg border p-2.5 text-sm font-normal text-gray-900" /></label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
            <label className="cursor-pointer text-sm font-semibold text-brand-primary">Replace media<input type="file" accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime" className="hidden" onChange={(e) => { replaceMedia(slide.id, e.target.files?.[0]); e.target.value = ""; }} /></label>
            <div className="flex gap-2">
              <button type="button" aria-label="Move slide up" title="Move up" disabled={index === 0} onClick={() => moveSlide(index, -1)} className="rounded-lg border p-2 disabled:opacity-30"><FiArrowUp /></button>
              <button type="button" aria-label="Move slide down" title="Move down" disabled={index === slides.length - 1} onClick={() => moveSlide(index, 1)} className="rounded-lg border p-2 disabled:opacity-30"><FiArrowDown /></button>
              <button type="button" aria-label="Remove slide" title="Remove slide" disabled={slides.length === 1} onClick={() => removeSlide(slide.id)} className="rounded-lg border border-red-200 p-2 text-red-600 disabled:opacity-30"><FiTrash2 /></button>
            </div>
          </div>
        </div>
      </article>)}
    </div>}
  </AdminLayout>;
}
