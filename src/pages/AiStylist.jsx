import { useState } from "react";
import { Link } from "react-router-dom";
import {
  FiAlertCircle,
  FiArrowRight,
  FiHeart,
  FiRefreshCw,
  FiSend,
  FiShoppingCart,
  FiSliders,
  FiTag,
  FiThumbsDown,
  FiThumbsUp,
} from "react-icons/fi";
import { HiSparkles } from "react-icons/hi2";

import api, { getImageUrl } from "../services/api";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";

const SUGGESTIONS = [
  "Casual college look under ₹2,000",
  "Smart outfit for a job interview",
  "Comfortable clothes for a weekend workout",
  "Festive look for a family celebration",
];

const formatPrice = (price) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(price) || 0);

const AiStylist = () => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [conversation, setConversation] = useState([]);
  const [feedback, setFeedback] = useState({ likedProductIds: [], dislikedProductIds: [] });

  const { addToCart } = useCart();
  const { addToWishlist, isInWishlist } = useWishlist();

  const askAi = async (text = query, nextFeedback = feedback) => {
    const finalQuery = text.trim();
    if (!finalQuery) {
      setError("Tell us a little about the look you have in mind.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const data = await api.post("/ai/recommend", {
        query: finalQuery,
        category,
        conversation: conversation.slice(-8),
        feedback: nextFeedback,
      });

      if (!data?.success) {
        throw new Error(data?.message || "The AI stylist is unavailable right now.");
      }

      const nextResult = {
        message: data.message || "Here are a few picks for your look.",
        recommendations: Array.isArray(data.recommendations)
          ? data.recommendations
          : [],
      };
      setResult(nextResult);
      setConversation((previous) => [
        ...previous,
        { role: "user", content: finalQuery },
        { role: "assistant", content: nextResult.message },
      ].slice(-8));
    } catch (err) {
      console.error("AI Stylist error:", err);
      setError(
        err?.message || "We couldn't reach the stylist. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    askAi();
  };

  const handleSuggestion = (suggestion) => {
    setQuery(suggestion);
    askAi(suggestion);
  };

  const handleFeedback = (product, kind) => {
    const id = String(product.id);
    const liked = new Set(feedback.likedProductIds);
    const disliked = new Set(feedback.dislikedProductIds);

    if (kind === "like") {
      disliked.delete(id);
      liked.add(id);
    } else {
      liked.delete(id);
      disliked.add(id);
    }

    const nextFeedback = {
      likedProductIds: [...liked].slice(-6),
      dislikedProductIds: [...disliked].slice(-6),
    };
    setFeedback(nextFeedback);

    const followUp = kind === "like"
      ? `Show me more pieces with a similar style to ${product.name}.`
      : `Keep my original request in mind, but avoid the style of ${product.name} and show me different options.`;
    setQuery(followUp);
    askAi(followUp, nextFeedback);
  };

  const handleFollowUp = (followUp) => {
    setQuery(followUp);
    askAi(followUp);
  };

  const handleStartOver = () => {
    setConversation([]);
    setFeedback({ likedProductIds: [], dislikedProductIds: [] });
    setResult(null);
    setError("");
    setQuery("");
  };

  return (
    <main className="min-h-screen bg-[#f7f5f1]">
      <section className="relative overflow-hidden bg-brand-dark px-5 pb-16 pt-14 text-center sm:px-8 sm:pb-20 sm:pt-20">
        <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-brand-tan/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-brand-primary/20 blur-3xl" />

        <div className="relative mx-auto max-w-4xl">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-brand-tan/30 bg-white/5 text-brand-tan">
            <HiSparkles size={24} aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-brand-tan sm:text-sm">
            Your personal shopping companion
          </p>
          <h1 className="mt-3 font-serif text-4xl text-white sm:text-5xl md:text-6xl">
            Meet your AI Stylist
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-white/70 sm:text-lg">
            Tell us where you’re going, what you love, or what you want to spend.
            We’ll find real pieces from the Orbit Buy collection that fit.
          </p>

          <form onSubmit={handleSubmit} className="mx-auto mt-9 max-w-4xl">
            <label htmlFor="stylist-query" className="sr-only">
              Describe the outfit you are looking for
            </label>
            <div className="flex flex-col gap-3 rounded-[1.75rem] bg-white p-3 shadow-2xl shadow-black/20 md:flex-row md:items-center md:rounded-full md:p-2">
              <div className="flex min-w-0 flex-1 items-center gap-3 px-3 md:pl-5">
                <HiSparkles className="shrink-0 text-brand-primary" size={20} aria-hidden="true" />
                <input
                  id="stylist-query"
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={conversation.length ? "Refine your look… e.g. make it more casual" : "e.g. Office wear for men under ₹3,000"}
                  maxLength={500}
                  className="h-12 min-w-0 flex-1 bg-transparent text-brand-dark outline-none placeholder:text-gray-400"
                  disabled={loading}
                />
              </div>
              <label className="flex h-12 items-center gap-2 rounded-full border border-gray-200 px-4 text-sm text-gray-500 md:border-0 md:border-l md:rounded-none">
                <FiSliders aria-hidden="true" />
                <span className="sr-only">Shop for</span>
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="w-full bg-transparent font-medium text-brand-dark outline-none md:w-28"
                  disabled={loading}
                  aria-label="Shop for"
                >
                  <option value="All">Everyone</option>
                  <option value="Men">Men</option>
                  <option value="Women">Women</option>
                </select>
              </label>
              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-tan px-7 font-semibold text-brand-dark transition hover:bg-brand-primary hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <FiRefreshCw className="animate-spin" aria-hidden="true" />
                ) : (
                  <FiSend aria-hidden="true" />
                )}
                {loading ? "Styling…" : "Find my look"}
              </button>
            </div>
            <p className="mt-3 px-3 text-left text-xs text-white/50">
              Add an occasion, color, clothing type, or budget for more personal picks.
            </p>
          </form>

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => handleSuggestion(suggestion)}
                disabled={loading}
                className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/75 transition hover:border-brand-tan/60 hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14" aria-live="polite">
        {loading && (
          <div>
            <div className="mb-6 h-7 w-56 animate-pulse rounded bg-gray-200" />
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="overflow-hidden rounded-3xl bg-white shadow-sm">
                  <div className="h-72 animate-pulse bg-gray-200" />
                  <div className="space-y-3 p-5">
                    <div className="h-5 w-3/4 animate-pulse rounded bg-gray-200" />
                    <div className="h-4 w-1/3 animate-pulse rounded bg-gray-100" />
                    <div className="h-12 animate-pulse rounded-xl bg-gray-100" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {error && !loading && (
          <div role="alert" className="mx-auto max-w-xl rounded-3xl border border-red-200 bg-white p-8 text-center shadow-sm">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500">
              <FiAlertCircle size={22} aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-serif text-2xl text-brand-dark">We hit a snag</h2>
            <p className="mt-2 text-sm leading-6 text-gray-600">{error}</p>
            <button
              type="button"
              onClick={() => askAi()}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand-primary px-5 py-2.5 font-semibold text-white transition hover:bg-brand-brown"
            >
              <FiRefreshCw size={14} aria-hidden="true" /> Try again
            </button>
          </div>
        )}

        {result && !loading && !error && (
          <>
            <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-primary">Picked for you</p>
                <h2 className="mt-2 font-serif text-3xl text-brand-dark sm:text-4xl">Your outfit edit</h2>
              </div>
              {result.recommendations.length > 0 && (
                <p className="text-sm text-gray-500">
                  {result.recommendations.length} {result.recommendations.length === 1 ? "piece" : "pieces"} from the collection
                </p>
              )}
            </div>

            <div className="mb-8 flex items-start gap-3 rounded-2xl border border-brand-tan/30 bg-white p-5 shadow-sm sm:p-6">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-tan/20 text-brand-primary">
                <HiSparkles size={19} aria-hidden="true" />
              </span>
              <p className="leading-7 text-gray-700">{result.message}</p>
            </div>

            {conversation.length >= 2 && (
              <div className="mb-8 rounded-2xl border border-gray-200 bg-white p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">Keep refining your look</p>
                  <button
                    type="button"
                    onClick={handleStartOver}
                    className="text-xs font-semibold text-brand-primary hover:text-brand-brown"
                  >
                    Start a new look
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Make it more casual",
                    "Show options under ₹2,000",
                    "Try a different color",
                  ].map((followUp) => (
                    <button
                      key={followUp}
                      type="button"
                      onClick={() => handleFollowUp(followUp)}
                      disabled={loading}
                      className="rounded-full border border-brand-primary/20 px-4 py-2 text-sm font-medium text-brand-primary transition hover:bg-brand-primary hover:text-white disabled:opacity-50"
                    >
                      {followUp}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {result.recommendations.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-gray-300 bg-white/60 px-6 py-14 text-center">
                <HiSparkles className="mx-auto text-4xl text-brand-tan" aria-hidden="true" />
                <h3 className="mt-4 font-serif text-2xl text-brand-dark">No close matches yet</h3>
                <p className="mx-auto mt-2 max-w-md leading-6 text-gray-500">
                  Try a different clothing type, occasion, or budget and we’ll take another look.
                </p>
                <button
                  type="button"
                  onClick={() => document.getElementById("stylist-query")?.focus()}
                  className="mt-5 inline-flex items-center gap-2 font-semibold text-brand-primary hover:text-brand-brown"
                >
                  Refine your request <FiArrowRight aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {result.recommendations.map((product) => {
                  const saved = isInWishlist(product.id);
                  const available = Number(product.stock) > 0;
                  const imageUrl = getImageUrl(product.image);

                  return (
                    <article key={product.id} className="group overflow-hidden rounded-3xl border border-black/5 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
                      <div className="relative bg-[#eeeae4]">
                        <Link to={`/product/${product.id}`} className="block">
                          {imageUrl ? (
                            <img
                              src={imageUrl}
                              alt={product.name}
                              loading="lazy"
                              className="h-72 w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                            />
                          ) : (
                            <div className="flex h-72 items-center justify-center text-brand-primary/60">
                              <HiSparkles size={34} aria-hidden="true" />
                            </div>
                          )}
                        </Link>
                        <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-brand-dark shadow-sm">
                          <HiSparkles className="text-brand-primary" aria-hidden="true" /> Stylist pick
                        </span>
                        <button
                          type="button"
                          onClick={() => addToWishlist(product)}
                          aria-label={saved ? "Saved to wishlist" : "Add to wishlist"}
                          aria-pressed={saved}
                          className={`absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full shadow-sm transition ${saved ? "bg-red-500 text-white" : "bg-white/95 text-brand-dark hover:bg-red-500 hover:text-white"}`}
                        >
                          <FiHeart className={saved ? "fill-current" : ""} aria-hidden="true" />
                        </button>
                      </div>

                      <div className="p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            {product.brand && <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-gray-400">{product.brand}</p>}
                            <Link to={`/product/${product.id}`} className="font-serif text-xl font-semibold text-brand-dark transition hover:text-brand-primary">
                              {product.name}
                            </Link>
                          </div>
                          <p className="shrink-0 font-bold text-brand-primary">{formatPrice(product.price)}</p>
                        </div>

                        <div className="mt-4 flex items-start gap-2 rounded-2xl bg-[#f8f6f2] p-3.5">
                          <FiTag className="mt-0.5 shrink-0 text-brand-primary" size={15} aria-hidden="true" />
                          <p className="text-sm leading-5 text-gray-600">
                            {product.reason || "A great match for the look you described."}
                          </p>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleFeedback(product, "like")}
                            disabled={loading}
                            aria-pressed={feedback.likedProductIds.includes(String(product.id))}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition disabled:opacity-50 ${feedback.likedProductIds.includes(String(product.id)) ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-600 hover:bg-emerald-50 hover:text-emerald-800"}`}
                          >
                            <FiThumbsUp size={13} aria-hidden="true" /> More like this
                          </button>
                          <button
                            type="button"
                            onClick={() => handleFeedback(product, "dislike")}
                            disabled={loading}
                            aria-pressed={feedback.dislikedProductIds.includes(String(product.id))}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition disabled:opacity-50 ${feedback.dislikedProductIds.includes(String(product.id)) ? "bg-rose-100 text-rose-800" : "bg-gray-100 text-gray-600 hover:bg-rose-50 hover:text-rose-800"}`}
                          >
                            <FiThumbsDown size={13} aria-hidden="true" /> Not my style
                          </button>
                        </div>

                        {Array.isArray(product.sizes) && product.sizes.length > 0 && (
                          <p className="mt-3 text-xs text-gray-500">Sizes: {product.sizes.join(" · ")}</p>
                        )}

                        <div className="mt-5 flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => addToCart(product)}
                            disabled={!available}
                            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-brand-primary px-4 text-sm font-semibold text-white transition hover:bg-brand-brown disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <FiShoppingCart size={15} aria-hidden="true" />
                            {available ? "Add to bag" : "Sold out"}
                          </button>
                          <Link
                            to={`/product/${product.id}`}
                            aria-label={`View ${product.name}`}
                            className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 text-brand-dark transition hover:border-brand-primary hover:text-brand-primary"
                          >
                            <FiArrowRight aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {!loading && !error && !result && (
          <div className="mx-auto max-w-3xl py-8 text-center sm:py-12">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-tan/20 text-brand-primary">
              <HiSparkles size={28} aria-hidden="true" />
            </div>
            <h2 className="mt-5 font-serif text-2xl text-brand-dark sm:text-3xl">A great outfit starts with an idea</h2>
            <p className="mx-auto mt-3 max-w-xl leading-7 text-gray-500">
              Share the occasion, your style, or a price range above. Your stylist will match it with pieces you can shop right here.
            </p>
          </div>
        )}
      </section>
    </main>
  );
};

export default AiStylist;
