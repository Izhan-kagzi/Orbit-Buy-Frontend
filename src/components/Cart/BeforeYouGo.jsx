import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import api, { getImageUrl } from "../../services/api";
import { useCart } from "../../context/CartContext";

const BeforeYouGo = () => {
  const { cartItems, addToCart } = useCart();
  const [products, setProducts] = useState([]);
  const [index, setIndex] = useState(0);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    api
      .get("/products?limit=100")
      .then((res) => setProducts(res.products || []))
      .catch(() => {});
  }, []);

  const inCart = new Set(cartItems.map((i) => i.id));
  const categories = new Set(
    products.filter((p) => inCart.has(p.id)).map((p) => p.category)
  );

  // Up to 4 in-stock products not in the cart, same categories first.
  const picks = products
    .filter((p) => !inCart.has(p.id) && Number(p.stock) > 0)
    .sort((a, b) => categories.has(b.category) - categories.has(a.category))
    .slice(0, 4);

  if (picks.length === 0) return null;

  const current = Math.min(index, picks.length - 1);
  const product = picks[current];

  const handleAdd = async () => {
    setAdding(true);
    await addToCart(product);
    setAdding(false);
  };

  return (
    <div className="mt-10">
      <h2 className="mb-4 text-xl font-semibold text-brand-dark">Before You Go</h2>

      <div className="flex gap-4 border border-gray-200 bg-white p-3 sm:gap-6">
        <Link to={`/product/${product.id}`} className="shrink-0">
          <img src={getImageUrl(product.image)} alt={product.name} className="h-32 w-24 bg-gray-100 object-cover" />
        </Link>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 py-1">
          <div>
            <Link to={`/product/${product.id}`} className="text-lg tracking-wide text-brand-dark hover:underline">
              {product.name}
            </Link>
            <p className="text-sm text-gray-500">{product.category}</p>
          </div>

          <div className="flex items-end justify-between gap-3">
            <p className="font-semibold text-brand-dark">₹{product.price}</p>
            <button
              type="button"
              onClick={handleAdd}
              disabled={adding}
              className="bg-brand-dark px-6 py-3 text-sm font-semibold tracking-widest text-white hover:bg-brand-brown disabled:opacity-60"
            >
              {adding ? "ADDING" : "ADD"}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-3 flex gap-3">
        {picks.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Show ${p.name}`}
            className={`h-2.5 w-2.5 rounded-full ${i === current ? "bg-brand-dark" : "bg-gray-300"}`}
          />
        ))}
      </div>
    </div>
  );
};

export default BeforeYouGo;