import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiArrowLeft, FiFilter, FiRefreshCw, FiSearch } from "react-icons/fi";

import ProductCard from "../ProductCard/ProductCard";
import ProductGridSkeleton from "../Skeleton/ProductGridSkeleton";
import api from "../../services/api";

const CategoryPage = ({ slug, title, description }) => {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("All brands");
  const [size, setSize] = useState("All sizes");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState("Featured");

  const brands = useMemo(
    () => [...new Set(products.map((product) => product.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [products]
  );
  const sizes = useMemo(
    () => [...new Set(products.flatMap((product) => Array.isArray(product.sizes) ? product.sizes : []))].sort((a, b) => a.localeCompare(b)),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const min = minPrice === "" ? null : Number(minPrice);
    const max = maxPrice === "" ? null : Number(maxPrice);
    const result = products.filter((product) => {
      const nameMatch = !query || `${product.name || ""} ${product.brand || ""}`.toLowerCase().includes(query);
      const brandMatch = brand === "All brands" || product.brand === brand;
      const sizeMatch = size === "All sizes" || (Array.isArray(product.sizes) && product.sizes.includes(size));
      const price = Number(product.price || 0);
      return nameMatch && brandMatch && sizeMatch && (min === null || price >= min) && (max === null || price <= max);
    });

    if (sortBy === "Price: low to high") result.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    if (sortBy === "Price: high to low") result.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    if (sortBy === "Top rated") result.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
    if (sortBy === "Newest") result.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return result;
  }, [products, search, brand, size, minPrice, maxPrice, sortBy]);

  const resetFilters = () => {
    setSearch(""); setBrand("All brands"); setSize("All sizes");
    setMinPrice(""); setMaxPrice(""); setSortBy("Featured");
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    api
      .get(`/products?slug=${slug}&limit=100`)
      .then((res) => { if (active) setProducts(res.products || []); })
      .catch(() => { if (active) setError("Couldn't load products. Is the backend running?"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug]);

  return (
    <section className="max-w-7xl mx-auto py-12 px-6">

      {/* Back Button */}
      <button
        onClick={() => navigate("/")}
        className="inline-flex items-center gap-3 px-5 py-3 mb-8 rounded-xl bg-gray-100 hover:bg-brand-brown hover:text-white transition-all duration-300 shadow-md hover:shadow-lg text-xl font-bold"
      >
        <FiArrowLeft className="text-xl" />
        <span className="font-medium">Back</span>
      </button>

      {/* Heading */}
      <div className="mb-10">
        <h1 className="text-4xl font-bold">{title}</h1>
        <p className="text-gray-500 mt-2">{description}</p>
      </div>

      {!loading && !error && products.length > 0 && (
        <div className="mb-8 rounded-2xl border border-gray-200 bg-gray-50 p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-semibold text-brand-dark"><FiFilter />Filter & sort</div>
            <div className="flex items-center gap-3 text-sm text-gray-500">
              <span>{filteredProducts.length} of {products.length} products</span>
              <button type="button" onClick={resetFilters} className="inline-flex items-center gap-1.5 font-semibold text-brand-primary hover:underline"><FiRefreshCw size={14} />Reset</button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <label className="relative text-xs font-semibold text-gray-600 sm:col-span-2 xl:col-span-2">
              Search products
              <FiSearch className="absolute bottom-3 left-3 text-gray-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or brand" className="mt-1 w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-3 text-sm font-normal text-gray-900 outline-none focus:border-brand-primary" />
            </label>
            <label className="text-xs font-semibold text-gray-600">Brand
              <select value={brand} onChange={(e) => setBrand(e.target.value)} className="mt-1 w-full rounded-xl border border-gray-200 bg-white p-2.5 text-sm font-normal text-gray-900 outline-none focus:border-brand-primary"><option>All brands</option>{brands.map((item) => <option key={item}>{item}</option>)}</select>
            </label>
            <label className="text-xs font-semibold text-gray-600">Size
              <select value={size} onChange={(e) => setSize(e.target.value)} className="mt-1 w-full rounded-xl border border-gray-200 bg-white p-2.5 text-sm font-normal text-gray-900 outline-none focus:border-brand-primary"><option>All sizes</option>{sizes.map((item) => <option key={item}>{item}</option>)}</select>
            </label>
            <label className="text-xs font-semibold text-gray-600">Min price
              <input type="number" min="0" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="₹ Min" className="mt-1 w-full rounded-xl border border-gray-200 bg-white p-2.5 text-sm font-normal text-gray-900 outline-none focus:border-brand-primary" />
            </label>
            <label className="text-xs font-semibold text-gray-600">Max price
              <input type="number" min="0" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="₹ Max" className="mt-1 w-full rounded-xl border border-gray-200 bg-white p-2.5 text-sm font-normal text-gray-900 outline-none focus:border-brand-primary" />
            </label>
            <label className="text-xs font-semibold text-gray-600 sm:col-span-2 xl:col-span-2">Sort by
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="mt-1 w-full rounded-xl border border-gray-200 bg-white p-2.5 text-sm font-normal text-gray-900 outline-none focus:border-brand-primary"><option>Featured</option><option>Newest</option><option>Price: low to high</option><option>Price: high to low</option><option>Top rated</option></select>
            </label>
          </div>
        </div>
      )}

      {/* Products */}
      {loading ? (
        <ProductGridSkeleton
          count={8}
          columns="sm:grid-cols-2 lg:grid-cols-4"
        />
      ) : error ? (
        <p className="text-center text-gray-500 py-24">{error}</p>
      ) : products.length === 0 ? (
        <p className="text-center text-gray-500 py-24">
          No products found in this category yet.
        </p>
      ) : filteredProducts.length === 0 ? (
        <div className="py-20 text-center">
          <h2 className="text-xl font-bold text-brand-dark">No matching products</h2>
          <p className="mt-2 text-gray-500">Try changing your filters or search.</p>
          <button type="button" onClick={resetFilters} className="mt-4 rounded-full bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white">Clear filters</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

    </section>
  );
};

export default CategoryPage;
