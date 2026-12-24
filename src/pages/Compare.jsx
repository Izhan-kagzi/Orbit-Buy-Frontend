import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiTrash2, FiCheckCircle, FiAlertCircle } from "react-icons/fi";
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

const ROWS = [
  { key: "price", label: "Price", render: (p) => `₹${p.price}` },
  { key: "brand", label: "Brand" },
  { key: "category", label: "Category" },
  { key: "rating", label: "Rating", render: (p) => (p.rating ? `${p.rating} ★` : "—") },
  { key: "stock", label: "Stock", render: (p) => (p.stock > 0 ? `${p.stock} available` : "Out of stock") },
  { key: "sizes", label: "Sizes", render: (p) => (p.sizes?.length ? p.sizes.join(", ") : "—") },
];

const Compare = () => {
  const { compareItems, removeFromCompare, clearCompare } = useCompare();
  const navigate = useNavigate();

  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [browseProducts, setBrowseProducts] = useState([]);
  const [browseLoading, setBrowseLoading] = useState(true);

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
    if (compareItems.length < 2) return;

    setAiLoading(true);
    setAiError("");

    api
      .post("/ai/compare", { productIds: compareItems.map((p) => p.id) })
      .then((res) => {
        if (!res?.success) {
          throw new Error(res?.message || "Couldn't get an AI comparison.");
        }
        setAiResult(res.comparison || null);
      })
      .catch((err) => setAiError(err.message || "Couldn't get an AI comparison."))
      .finally(() => setAiLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compareItems.map((p) => p.id).join(",")]);

  const findProduct = (id) => compareItems.find((p) => p.id === id);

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

      {/* Comparison Table */}
      <div className="overflow-x-auto rounded-3xl border border-gray-200">
        <table className="w-full text-left border-collapse min-w-[600px]">
          <thead>
            <tr className="bg-gray-50">
              <th className="p-5 text-gray-400 text-sm font-medium w-40">Product</th>
              {compareItems.map((product) => (
                <th key={product.id} className="p-5 min-w-[180px]">
                  <div className="relative">
                    <button
                      onClick={() => removeFromCompare(product.id)}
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
                {compareItems.map((product) => (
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
