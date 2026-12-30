import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiTrash2, FiCheckCircle, FiAlertCircle, FiSend, FiMessageCircle } from "react-icons/fi";
import { HiSparkles } from "react-icons/hi2";

import { useCompare } from "../context/CompareContext";
import { getImageUrl } from "../services/api";
import api from "../services/api";
import ProductCard from "../components/ProductCard/ProductCard";

const PRODUCT_FILTERS = [
  { label: "Shop All", value: "all" },
  { label: "Sale", value: "sale" },
  { label: "Best Sellers", value: "best-sellers" },
  { label: "New Arrivals", value: "new-arrivals" },
];

const formatPrice = (price) => `₹${Number(price || 0).toLocaleString("en-IN")}`;

const ROWS = [
  { key: "price", label: "Price", render: (p) => <strong>{formatPrice(p.price)}</strong> },
  {
    key: "discount",
    label: "Discount",
    render: (p) => {
      const oldPrice = Number(p.oldPrice);
      const price = Number(p.price);
      if (!oldPrice || oldPrice <= price) return "No listed discount";
      const percent = Math.round(((oldPrice - price) / oldPrice) * 100);
      return <><span className="text-gray-400 line-through">{formatPrice(oldPrice)}</span><br /><span className="font-semibold text-emerald-700">{percent}% off</span></>;
    },
  },
  { key: "rating", label: "Rating", render: (p) => p.rating ? <>{p.rating} ★{p.reviews ? <span className="block text-xs text-gray-500">{p.reviews} reviews</span> : null}</> : "Not rated" },
  { key: "sizes", label: "Available sizes", render: (p) => p.sizes?.length ? p.sizes.join(", ") : "—" },
  { key: "stock", label: "Availability", render: (p) => Number(p.stock) > 0 ? `${p.stock} in stock` : "Out of stock" },
  { key: "brand", label: "Brand" },
  { key: "category", label: "Category" },
  { key: "type", label: "Style / type" },
  { key: "description", label: "Product details", render: (p) => p.description || "No details provided" },
];

const Compare = () => {
  const { compareItems, removeFromCompare, clearCompare } = useCompare();
  const navigate = useNavigate();

  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [priorityInput, setPriorityInput] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [followUpMessages, setFollowUpMessages] = useState([]);
  const [followUpLoading, setFollowUpLoading] = useState(false);
  const [followUpError, setFollowUpError] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [browseProducts, setBrowseProducts] = useState([]);
  const [browseLoading, setBrowseLoading] = useState(true);
  const compareKey = compareItems.map((p) => p.id).join(",");
  const compareKeyRef = useRef(compareKey);
  compareKeyRef.current = compareKey;

  useEffect(() => {
    let cancelled = false;
    setBrowseLoading(true);

    const params = new URLSearchParams({ limit: "8", page: "1" });
    if (activeFilter === "sale") params.set("onSale", "true");
    if (activeFilter === "best-sellers") params.set("bestSeller", "true");
    if (activeFilter === "new-arrivals") params.set("newArrival", "true");

    api.get(`/products?${params.toString()}`)
      .then((res) => {
        if (!cancelled) setBrowseProducts(Array.isArray(res.products) ? res.products : []);
      })
      .catch(() => {
        if (!cancelled) setBrowseProducts([]);
      })
      .finally(() => {
        if (!cancelled) setBrowseLoading(false);
      });

    return () => { cancelled = true; };
  }, [activeFilter]);

  useEffect(() => {
    setFollowUpMessages([]);
    setFollowUp("");
    setFollowUpError("");
    setFollowUpLoading(false);
    setPriorityInput("");
    if (compareItems.length < 2) {
      setAiResult(null);
      setAiLoading(false);
      return;
    }

    setAiLoading(true);
    setAiError("");
    setAiResult(null);
    let cancelled = false;

    api
      .post("/ai/compare", { productIds: compareItems.map((p) => p.id) })
      .then((res) => {
        if (!res?.success) {
          throw new Error(res?.message || "Couldn't get an AI comparison.");
        }
        if (!cancelled) setAiResult({ ...(res.comparison || {}), products: res.products || [] });
      })
      .catch((err) => { if (!cancelled) setAiError(err.message || "Couldn't get an AI comparison."); })
      .finally(() => { if (!cancelled) setAiLoading(false); });

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compareKey]);

  const products = aiResult?.products?.length ? aiResult.products : compareItems;
  const findProduct = (id) => products.find((p) => String(p.id) === String(id));

  const askFollowUp = async (event, question = followUp) => {
    event?.preventDefault();
    const text = question.trim();
    if (!text || compareItems.length < 2 || followUpLoading) return;

    const requestCompareKey = compareKey;
    setFollowUpLoading(true);
    setFollowUpError("");
    try {
      const data = await api.post("/ai/compare/follow-up", {
        productIds: compareItems.map((product) => product.id),
        question: text,
        history: followUpMessages.slice(-4).map(({ question: priorQuestion, answer }) => ({
          question: priorQuestion,
          answer,
        })),
      });
      if (compareKeyRef.current !== requestCompareKey) return;
      setFollowUpMessages((previous) => [...previous, {
        question: text,
        answer: data.answer || "I couldn't make a confident comparison from the product details.",
        recommendedProductId: data.recommendedProductId || "",
      }].slice(-6));
      setFollowUp("");
    } catch (err) {
      if (compareKeyRef.current === requestCompareKey) {
        setFollowUpError(err.message || "Couldn't answer that comparison question.");
      }
    } finally {
      if (compareKeyRef.current === requestCompareKey) setFollowUpLoading(false);
    }
  };

  const personalizeComparison = async (event) => {
    event.preventDefault();
    const needs = priorityInput.trim();
    if (!needs || compareItems.length < 2 || aiLoading) return;

    const requestCompareKey = compareKey;
    setAiLoading(true);
    setAiError("");
    setFollowUpMessages([]);
    try {
      const data = await api.post("/ai/compare", {
        productIds: compareItems.map((product) => product.id),
        needs,
      });
      if (!data?.success) throw new Error(data?.message || "Couldn't personalize this comparison.");
      if (compareKeyRef.current !== requestCompareKey) return;
      setAiResult({ ...(data.comparison || {}), products: data.products || [] });
    } catch (err) {
      if (compareKeyRef.current === requestCompareKey) {
        setAiError(err.message || "Couldn't personalize this comparison.");
      }
    } finally {
      if (compareKeyRef.current === requestCompareKey) setAiLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-5 lg:px-8 py-16">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
        <div>
          <p className="uppercase tracking-[5px] text-brand-primary font-semibold text-sm">AI Powered</p>
          <h1 className="text-4xl font-serif text-brand-dark mt-2">Compare Products</h1>
        </div>
        {compareItems.length > 0 && (
          <button
            onClick={() => { clearCompare(); navigate("/shop"); }}
            className="text-sm font-semibold text-red-600 hover:text-red-800 transition"
          >
            Clear & Browse More
          </button>
        )}
      </div>

      <section className="mb-12" aria-label="Browse products to compare">
        <div className="mb-5">
          <h2 className="text-2xl font-serif text-brand-dark">Find products to compare</h2>
          <p className="text-sm text-gray-500 mt-1">Choose a collection, then add products with the compare button.</p>
        </div>
        <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Product collection filter">
          {PRODUCT_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setActiveFilter(filter.value)}
              aria-pressed={activeFilter === filter.value}
              className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                activeFilter === filter.value
                  ? "bg-brand-dark text-white"
                  : "border border-gray-200 text-gray-600 hover:border-brand-primary hover:text-brand-primary"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
        {browseLoading ? (
          <p className="py-8 text-center text-gray-500" role="status">Loading products…</p>
        ) : browseProducts.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {browseProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-gray-500">No products found in this collection.</p>
        )}
      </section>

      {compareItems.length < 2 ? (
        <div className="rounded-2xl bg-gray-50 p-8 text-center mb-10">
          <HiSparkles className="text-4xl text-gray-300 mx-auto mb-3" />
          <h2 className="text-2xl font-serif text-brand-dark mb-2">Nothing to Compare Yet</h2>
          <p className="text-gray-500">Choose at least 2 products above and add them with the compare button.</p>
        </div>
      ) : (
        <>
      {/* AI Summary */}
      <div className="bg-brand-dark text-white rounded-3xl p-8 mb-10">
        <div className="flex items-center gap-3 mb-4">
          <HiSparkles className="text-brand-tan text-xl" />
          <h2 className="text-xl font-serif">AI Assistant's Take</h2>
        </div>

        {aiLoading ? (
          <div className="space-y-3">
            <div className="skeleton h-4 w-full rounded" />
            <div className="skeleton h-4 w-5/6 rounded" />
            <div className="skeleton h-4 w-2/3 rounded" />
          </div>
        ) : aiError ? (
          <div className="flex items-start gap-3 text-brand-tan">
            <FiAlertCircle className="mt-0.5 shrink-0" />
            <p>{aiError}</p>
          </div>
        ) : aiResult ? (
          <>
            <p className="text-gray-200 leading-relaxed mb-6">{aiResult.summary}</p>

            <div className="grid sm:grid-cols-3 gap-4 mb-6">
              {aiResult.points?.map((point) => {
                const product = findProduct(point.productId);
                return (
                  <div key={point.label} className="bg-white/10 rounded-2xl p-4">
                    <p className="text-xs uppercase tracking-wide text-brand-tan mb-2">{point.label}</p>
                    {product && <p className="font-semibold">{product.name}</p>}
                    <p className="text-sm text-gray-300 mt-1">{point.reason}</p>
                  </div>
                );
              })}
            </div>

            <form onSubmit={personalizeComparison} className="mb-6 rounded-2xl border border-white/15 bg-white/5 p-4 sm:flex sm:items-center sm:gap-3">
              <div className="mb-3 sm:mb-0 sm:flex-1">
                <label htmlFor="comparison-priorities" className="block text-sm font-semibold text-white">What matters most to you?</label>
                <p className="mt-1 text-xs text-gray-300">We’ll update the Best Fit winner for your use case.</p>
              </div>
              <input
                id="comparison-priorities"
                value={priorityInput}
                onChange={(event) => setPriorityInput(event.target.value)}
                maxLength={400}
                placeholder="Daily wear, lower price, more size choices…"
                className="h-11 w-full rounded-full border border-white/20 bg-white px-4 text-sm text-brand-dark outline-none focus:border-brand-tan sm:w-72"
              />
              <button
                type="submit"
                disabled={aiLoading || !priorityInput.trim()}
                className="mt-2 h-11 w-full rounded-full bg-brand-tan px-5 text-sm font-semibold text-brand-dark transition hover:bg-white disabled:opacity-50 sm:mt-0 sm:w-auto"
              >
                {aiLoading ? "Updating…" : "Personalize"}
              </button>
            </form>

            {aiResult.recommendation && (
              <div className="flex items-start gap-3 bg-brand-tan/20 border border-brand-tan/40 rounded-2xl p-5">
                <FiCheckCircle className="text-brand-tan text-xl mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold text-brand-tan">
                    Our Pick: {findProduct(aiResult.recommendation.productId)?.name}
                  </p>
                  <p className="text-sm text-gray-200 mt-1">{aiResult.recommendation.reason}</p>
                </div>
              </div>
            )}
          </>
        ) : null}
      </div>

      <section className="mb-10 rounded-3xl border border-gray-200 bg-white p-6 sm:p-8" aria-labelledby="compare-followup-heading">
        <div className="mb-5 flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-tan/20 text-brand-primary">
            <FiMessageCircle aria-hidden="true" />
          </span>
          <div>
            <h2 id="compare-followup-heading" className="font-serif text-2xl text-brand-dark">Ask about these products</h2>
            <p className="mt-1 text-sm text-gray-500">Your question will use the same products in this comparison.</p>
          </div>
        </div>

        {followUpMessages.length > 0 && (
          <div className="mb-5 space-y-3" aria-live="polite">
            {followUpMessages.map((item, index) => {
              const recommended = findProduct(item.recommendedProductId);
              return (
                <div key={`${item.question}-${index}`} className="rounded-2xl bg-[#f8f6f2] p-4 sm:p-5">
                  <p className="text-sm font-semibold text-brand-dark">{item.question}</p>
                  <p className="mt-2 leading-6 text-gray-700">{item.answer}</p>
                  {recommended && (
                    <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-brand-tan/25 px-3 py-1.5 text-xs font-semibold text-brand-dark">
                      <FiCheckCircle aria-hidden="true" /> Best match: {recommended.name}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="mb-4 flex flex-wrap gap-2">
          {["Which is better for daily wear?", "Which is the best value?", "Which one has more size options?"].map((question) => (
            <button
              key={question}
              type="button"
              onClick={() => askFollowUp(null, question)}
              disabled={followUpLoading}
              className="rounded-full border border-gray-200 px-3.5 py-2 text-xs font-medium text-gray-600 transition hover:border-brand-primary hover:text-brand-primary disabled:opacity-50"
            >
              {question}
            </button>
          ))}
        </div>

        <form onSubmit={askFollowUp} className="flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="compare-follow-up">Ask a follow-up question about these products</label>
          <input
            id="compare-follow-up"
            value={followUp}
            onChange={(event) => setFollowUp(event.target.value)}
            maxLength={400}
            placeholder="e.g. Which one is better for daily wear?"
            disabled={followUpLoading}
            className="h-12 min-w-0 flex-1 rounded-full border border-gray-200 px-5 text-sm text-brand-dark outline-none transition focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 disabled:bg-gray-50"
          />
          <button
            type="submit"
            disabled={followUpLoading || !followUp.trim()}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-primary px-6 text-sm font-semibold text-white transition hover:bg-brand-brown disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FiSend aria-hidden="true" /> {followUpLoading ? "Thinking…" : "Ask"}
          </button>
        </form>
        {followUpError && <p role="alert" className="mt-3 text-sm text-red-600">{followUpError}</p>}
      </section>

      {/* Comparison Table */}
      <div className="overflow-x-auto rounded-3xl border border-gray-200">
        <table className="w-full min-w-[850px] border-collapse text-left">
          <thead>
            <tr className="bg-gray-50">
              <th className="p-5 text-gray-400 text-sm font-medium w-40">Product</th>
              {products.map((product) => (
                <th key={product.id} className="p-5 min-w-[180px]">
                  <div className="relative">
                    <button
                      onClick={() => removeFromCompare(product.id)}
                      type="button"
                      className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-100 text-red-500 hover:bg-red-500 hover:text-white transition flex items-center justify-center"
                      aria-label="Remove from comparison"
                    >
                      <FiTrash2 size={12} />
                    </button>
                    <Link to={`/product/${product.id}`}>
                      <img
                        src={getImageUrl(product.image)}
                        alt={product.name}
                        className="w-full h-32 object-cover rounded-xl mb-3"
                      />
                      <p className="font-serif font-semibold text-brand-dark leading-snug">{product.name}</p>
                    </Link>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.key} className="border-t border-gray-200">
                <td className="p-5 text-gray-500 font-medium">{row.label}</td>
                {products.map((product) => (
                  <td key={product.id} className="p-5 text-brand-dark">
                    {row.render ? row.render(product) : product[row.key] || "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
        </>
      )}
    </div>
  );
};

export default Compare;
