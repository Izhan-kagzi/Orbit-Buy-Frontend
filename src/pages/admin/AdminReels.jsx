import { useEffect, useMemo, useRef, useState } from "react";
import {
  FiPlus,
  FiTrash2,
  FiEdit2,
  FiImage,
  FiEye,
  FiEyeOff,
  FiExternalLink,
  FiInstagram,
  FiPlay,
  FiUploadCloud,
  FiRotateCcw,
} from "react-icons/fi";
import toast from "react-hot-toast";

import AdminLayout from "../../components/Admin/AdminLayout";
import api, { getImageUrl } from "../../services/api";

/* ============================================================
   CONSTANTS
============================================================ */

const MAX_COVER_BYTES = 8 * 1024 * 1024; // keep in sync with the backend
const ACCEPTED_COVER_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];

const emptyForm = {
  reelUrl: "",
  title: "",
  category: "",
  section: "men",
  order: "",
  active: true,
};

const sectionLabels = { men: "Men", women: "Women" };

const filterTabs = [
  { value: "all", label: "All" },
  { value: "men", label: "Men" },
  { value: "women", label: "Women" },
];

const validateCover = (file) => {
  if (!ACCEPTED_COVER_TYPES.includes(file.type)) {
    return "Cover must be a JPG, PNG, WEBP or AVIF image.";
  }

  if (file.size > MAX_COVER_BYTES) {
    return "Cover is too large. Maximum size is 8 MB.";
  }

  return null;
};

const shortLink = (url) =>
  String(url || "").replace(/^https:\/\/www\./, "").replace(/\/$/, "");

const inputClass =
  "w-full border border-gray-200 rounded-xl p-3 focus:outline-none focus:border-brand-primary";

const iconButtonClass =
  "flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100 transition disabled:opacity-50";

/* ============================================================
   PAGE
============================================================ */

const AdminReels = () => {
  const [reels, setReels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState("all");

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const formRef = useRef(null);
  const coverInputRef = useRef(null); // file input inside the form
  const quickCoverInputRef = useRef(null); // "change cover" on a card
  const quickCoverTarget = useRef(null);

  /* ----------------------------------------------------------
     LOAD
  ---------------------------------------------------------- */

  const loadReels = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);

    try {
      const res = await api.get("/reels/admin/all");
      setReels(res.reels || []);
      setLoadError("");
    } catch (error) {
      setLoadError(error.message || "Couldn't load reels.");
      if (!silent) setReels([]);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadReels();
  }, []);

  // Free the temporary preview URL when it's replaced or the page closes.
  useEffect(
    () => () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    },
    [coverPreview]
  );

  /* ----------------------------------------------------------
     FORM HELPERS
  ---------------------------------------------------------- */

  const clearSelectedCover = () => {
    setCoverFile(null);
    setCoverPreview("");
    if (coverInputRef.current) coverInputRef.current.value = "";
  };

  const scrollToForm = () => {
    setTimeout(
      () =>
        formRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        }),
      50
    );
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    clearSelectedCover();
    setShowForm(true);
    scrollToForm();
  };

  const openEdit = (reel) => {
    setEditing(reel);
    setForm({
      reelUrl: reel.reelUrl || "",
      title: reel.title || "",
      category: reel.category || "",
      section: reel.section || "men",
      order: reel.order === undefined ? "" : String(reel.order),
      active: reel.active !== false,
    });
    clearSelectedCover();
    setShowForm(true);
    scrollToForm();
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    clearSelectedCover();
  };

  const handleChange = (field) => (e) => {
    const value =
      e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const selectCover = (file) => {
    if (!file) return;

    const problem = validateCover(file);

    if (problem) {
      toast.error(problem);
      if (coverInputRef.current) coverInputRef.current.value = "";
      return;
    }

    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  /* ----------------------------------------------------------
     ADD / EDIT
  ---------------------------------------------------------- */

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.reelUrl.trim()) {
      toast.error("Paste the Instagram reel link.");
      return;
    }

    if (!editing && !coverFile) {
      toast.error("Please choose a cover image.");
      return;
    }

    // Sent as FormData because the cover file rides along with the text.
    const formData = new FormData();
    formData.append("reelUrl", form.reelUrl.trim());
    formData.append("section", form.section);
    formData.append("title", form.title.trim());
    formData.append("category", form.category.trim());
    formData.append("active", String(form.active));

    if (String(form.order).trim() !== "") {
      formData.append("order", String(form.order).trim());
    }

    if (coverFile) formData.append("cover", coverFile);

    setSaving(true);

    try {
      if (editing) {
        await api.put(`/reels/${editing.id}`, formData, {
          isFormData: true,
        });
        toast.success(coverFile ? "Reel updated and cover changed." : "Reel updated.");
      } else {
        await api.post("/reels", formData, { isFormData: true });
        toast.success("Reel added.");
      }

      closeForm();
      loadReels({ silent: true });
    } catch (error) {
      toast.error(error.message || "Couldn't save the reel.");
    } finally {
      setSaving(false);
    }
  };

  /* ----------------------------------------------------------
     CHANGE COVER (straight from a card)
  ---------------------------------------------------------- */

  const startCoverChange = (reel) => {
    quickCoverTarget.current = reel;
    quickCoverInputRef.current?.click();
  };

  const handleQuickCover = async (e) => {
    const file = e.target.files?.[0];
    const reel = quickCoverTarget.current;

    // Reset so choosing the same file again still fires onChange.
    e.target.value = "";
    quickCoverTarget.current = null;

    if (!file || !reel) return;

    const problem = validateCover(file);

    if (problem) {
      toast.error(problem);
      return;
    }

    const formData = new FormData();
    formData.append("cover", file);

    setBusyId(reel.id);

    try {
      await api.patch(`/reels/${reel.id}`, formData, { isFormData: true });
      toast.success("Cover changed.");
      await loadReels({ silent: true });
    } catch (error) {
      toast.error(error.message || "Couldn't change the cover.");
    } finally {
      setBusyId(null);
    }
  };

  /* ----------------------------------------------------------
     SHOW / HIDE + DELETE
  ---------------------------------------------------------- */

  const toggleActive = async (reel) => {
    setBusyId(reel.id);

    try {
      const res = await api.patch(`/reels/${reel.id}`, {
        active: !reel.active,
      });

      setReels((prev) =>
        prev.map((item) =>
          item.id === reel.id ? { ...item, ...res.reel } : item
        )
      );

      toast.success(reel.active ? "Reel hidden from the store." : "Reel is live.");
    } catch (error) {
      toast.error(error.message || "Couldn't update the reel.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (reel) => {
    const name = reel.title || reel.category || "this reel";

    if (!window.confirm(`Delete "${name}"? This also removes its cover image.`)) {
      return;
    }

    setBusyId(reel.id);

    try {
      await api.delete(`/reels/${reel.id}`);
      setReels((prev) => prev.filter((item) => item.id !== reel.id));

      if (editing?.id === reel.id) closeForm();

      toast.success("Reel deleted.");
    } catch (error) {
      toast.error(error.message || "Couldn't delete the reel.");
    } finally {
      setBusyId(null);
    }
  };

  /* ----------------------------------------------------------
     DERIVED
  ---------------------------------------------------------- */

  const counts = useMemo(
    () => ({
      all: reels.length,
      men: reels.filter((reel) => reel.section === "men").length,
      women: reels.filter((reel) => reel.section === "women").length,
    }),
    [reels]
  );

  const visibleReels = useMemo(
    () =>
      filter === "all"
        ? reels
        : reels.filter((reel) => reel.section === filter),
    [reels, filter]
  );

  const currentCover = editing
    ? reels.find((reel) => reel.id === editing.id)?.cover ?? editing.cover
    : "";

  const previewSrc =
    coverPreview || (currentCover ? getImageUrl(currentCover) : "");

  /* ----------------------------------------------------------
     RENDER
  ---------------------------------------------------------- */

  return (
    <AdminLayout>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black">Instagram Reels</h1>
          <p className="mt-1 text-gray-500">
            {counts.all} reel{counts.all !== 1 ? "s" : ""} · shown in the
            “Orbit Fashion” section on the home page
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-primary px-5 py-3 font-semibold text-white transition hover:bg-brand-brown"
        >
          <FiPlus />
          Add Reel
        </button>
      </div>

      {/* ======================================================
          ADD / EDIT FORM
      ====================================================== */}

      {showForm && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="mb-8 grid scroll-mt-24 grid-cols-1 gap-5 rounded-2xl bg-white p-6 shadow md:grid-cols-2"
        >
          <div className="md:col-span-2">
            <h2 className="text-xl font-bold">
              {editing ? "Edit Reel" : "Add a New Reel"}
            </h2>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="reel-url" className="mb-2 block font-semibold">
              Instagram reel link <span className="text-red-500">*</span>
            </label>
            <input
              id="reel-url"
              type="url"
              value={form.reelUrl}
              onChange={handleChange("reelUrl")}
              placeholder="https://www.instagram.com/reel/…"
              className={inputClass}
            />
            <p className="mt-1.5 text-xs text-gray-500">
              Open the reel on Instagram → Share → Copy link, then paste it
              here.
            </p>
          </div>

          <div>
            <label htmlFor="reel-title" className="mb-2 block font-semibold">
              Title <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <input
              id="reel-title"
              type="text"
              maxLength={120}
              value={form.title}
              onChange={handleChange("title")}
              placeholder="e.g. Winter hoodie drop"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="reel-category" className="mb-2 block font-semibold">
              Category tag <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <input
              id="reel-category"
              type="text"
              maxLength={40}
              value={form.category}
              onChange={handleChange("category")}
              placeholder="e.g. Hoodies"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="reel-section" className="mb-2 block font-semibold">
              Show in
            </label>
            <select
              id="reel-section"
              value={form.section}
              onChange={handleChange("section")}
              className={`${inputClass} bg-white`}
            >
              <option value="men">Men’s Fashion</option>
              <option value="women">Women’s Fashion</option>
            </select>
          </div>

          <div>
            <label htmlFor="reel-order" className="mb-2 block font-semibold">
              Display order <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <input
              id="reel-order"
              type="number"
              step="1"
              value={form.order}
              onChange={handleChange("order")}
              placeholder={editing ? "" : "Blank = add at the end"}
              className={inputClass}
            />
            <p className="mt-1.5 text-xs text-gray-500">
              Lower numbers appear first.
            </p>
          </div>

          {/* COVER */}

          <div className="md:col-span-2">
            <label className="mb-2 block font-semibold">
              Cover image{" "}
              {!editing && <span className="text-red-500">*</span>}
            </label>

            <div className="flex items-start gap-4">
              <div className="relative aspect-[3/4] w-32 shrink-0 overflow-hidden rounded-xl border border-dashed border-gray-300 bg-gray-50 sm:w-40">
                {previewSrc ? (
                  <img
                    src={previewSrc}
                    alt="Cover preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-xs text-gray-400">
                    <FiImage className="text-2xl" />
                    No cover yet
                  </div>
                )}
              </div>

              <div className="min-w-0 space-y-3">
                <input
                  ref={coverInputRef}
                  type="file"
                  accept={ACCEPTED_COVER_TYPES.join(",")}
                  className="hidden"
                  aria-label="Cover image file"
                  onChange={(e) => selectCover(e.target.files?.[0])}
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold transition hover:bg-gray-50"
                  >
                    <FiUploadCloud />
                    {previewSrc ? "Change cover" : "Choose cover"}
                  </button>

                  {coverFile && (
                    <button
                      type="button"
                      onClick={clearSelectedCover}
                      className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-100"
                    >
                      <FiRotateCcw />
                      {editing ? "Keep current cover" : "Remove"}
                    </button>
                  )}
                </div>

                {coverFile && (
                  <p className="truncate text-xs text-green-700">
                    {editing ? "New cover selected: " : "Selected: "}
                    {coverFile.name}
                  </p>
                )}

                <p className="text-xs leading-5 text-gray-500">
                  Instagram doesn’t share a reel’s thumbnail, so upload the
                  image you want shown. A portrait image (3:4) fits best.
                  JPG, PNG, WEBP or AVIF, up to 8 MB.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 md:col-span-2">
            <input
              type="checkbox"
              id="reel-active"
              checked={form.active}
              onChange={handleChange("active")}
              className="h-4 w-4"
            />
            <label htmlFor="reel-active" className="text-gray-700">
              Visible on the store
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2 md:col-span-2">
            <button
              type="button"
              onClick={closeForm}
              className="rounded-xl border border-gray-200 px-6 py-3 font-semibold transition hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-primary px-6 py-3 font-semibold text-white transition hover:bg-brand-brown disabled:opacity-60"
            >
              {saving ? "Saving..." : editing ? "Save Changes" : "Add Reel"}
            </button>
          </div>
        </form>
      )}

      {/* Shared hidden input for the per-card “change cover” button. */}
      <input
        ref={quickCoverInputRef}
        type="file"
        accept={ACCEPTED_COVER_TYPES.join(",")}
        className="hidden"
        aria-label="New cover image file"
        onChange={handleQuickCover}
      />

      {/* ======================================================
          FILTER TABS
      ====================================================== */}

      <div className="mb-6 flex flex-wrap gap-2">
        {filterTabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setFilter(tab.value)}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
              filter === tab.value
                ? "bg-brand-dark text-white"
                : "bg-white text-gray-600 shadow-sm hover:bg-gray-50"
            }`}
          >
            {tab.label}
            <span className="ml-2 opacity-60">{counts[tab.value]}</span>
          </button>
        ))}
      </div>

      {/* ======================================================
          REELS
      ====================================================== */}

      {loading ? (
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="aspect-[3/4] animate-pulse rounded-2xl bg-white shadow"
            />
          ))}
        </div>
      ) : loadError && reels.length === 0 ? (
        <div className="rounded-2xl bg-white py-20 text-center shadow">
          <p className="font-semibold text-red-600">{loadError}</p>
          <button
            type="button"
            onClick={() => loadReels()}
            className="mt-4 rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold transition hover:bg-gray-50"
          >
            Try again
          </button>
        </div>
      ) : visibleReels.length === 0 ? (
        <div className="rounded-2xl bg-white py-24 text-center text-gray-500 shadow">
          <FiInstagram className="mx-auto mb-3 text-4xl text-gray-300" />
          {reels.length === 0
            ? "No reels yet. Add your first one to replace the default gallery on the home page."
            : "No reels in this section yet."}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-4">
          {visibleReels.map((reel) => {
            const busy = busyId === reel.id;

            return (
              <article
                key={reel.id}
                className="overflow-hidden rounded-2xl bg-white shadow"
              >
                <div className="relative aspect-[3/4] bg-gray-100">
                  <img
                    src={getImageUrl(reel.cover)}
                    alt={reel.title || reel.category || "Reel cover"}
                    loading="lazy"
                    className={`h-full w-full object-cover ${
                      reel.active ? "" : "opacity-50 grayscale"
                    }`}
                  />

                  <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-brand-dark shadow">
                    {sectionLabels[reel.section] || reel.section}
                  </span>

                  <span
                    aria-hidden="true"
                    className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm"
                  >
                    <FiPlay size={14} className="ml-0.5" />
                  </span>

                  {!reel.active && (
                    <span className="absolute bottom-3 left-3 rounded-full bg-red-500 px-3 py-1 text-xs font-bold text-white shadow">
                      Hidden
                    </span>
                  )}

                  {busy && (
                    <div className="absolute inset-0 flex items-center justify-center bg-white/60">
                      <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-brand-primary" />
                    </div>
                  )}
                </div>

                <div className="p-4">
                  <p className="truncate font-semibold">
                    {reel.title || reel.category || "Untitled reel"}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-gray-500">
                    {reel.title && reel.category ? `${reel.category} · ` : ""}
                    {shortLink(reel.reelUrl)}
                  </p>

                  <div className="mt-4 flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(reel)}
                      disabled={busy}
                      title="Edit"
                      aria-label="Edit reel"
                      className={`${iconButtonClass} hover:bg-brand-primary hover:text-white`}
                    >
                      <FiEdit2 />
                    </button>

                    <button
                      type="button"
                      onClick={() => startCoverChange(reel)}
                      disabled={busy}
                      title="Change cover"
                      aria-label="Change cover"
                      className={`${iconButtonClass} hover:bg-brand-primary hover:text-white`}
                    >
                      <FiImage />
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleActive(reel)}
                      disabled={busy}
                      title={reel.active ? "Hide from store" : "Show on store"}
                      aria-label={reel.active ? "Hide reel" : "Show reel"}
                      className={`${iconButtonClass} hover:bg-brand-primary hover:text-white`}
                    >
                      {reel.active ? <FiEye /> : <FiEyeOff />}
                    </button>

                    <a
                      href={reel.reelUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open on Instagram"
                      aria-label="Open on Instagram"
                      className={`${iconButtonClass} hover:bg-brand-primary hover:text-white`}
                    >
                      <FiExternalLink />
                    </a>

                    <button
                      type="button"
                      onClick={() => handleDelete(reel)}
                      disabled={busy}
                      title="Delete"
                      aria-label="Delete reel"
                      className={`${iconButtonClass} hover:bg-red-500 hover:text-white`}
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminReels;