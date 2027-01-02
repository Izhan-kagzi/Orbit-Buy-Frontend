import { useState } from "react";
import { Link, useParams } from "react-router-dom";

import whites from "../assets/categories/woman1.jpg";
import couple from "../assets/instagram/couples.png";
import hoodie from "../assets/instagram/hoodie1.jpg";
import cordset from "../assets/instagram/womencordset.jpg";
import formal from "../assets/instagram/menformal.jpeg";
import party from "../assets/instagram/party2.jpg";
import mens from "../assets/banners/mens-collection.webp";
import womens from "../assets/banners/womens-collection.webp";
import arrivals from "../assets/banners/new-arrival-banner.webp";

import heroImage from "../assets/banners/stories-hero.webp";

// Edit titles and text here. The first six show before "Load more".
const stories = [
  { slug: "winter-whites", tag: "Style", title: "How to Style Winter Whites", image: whites,
    body: ["Mix textures so an all-white outfit doesn’t look flat: a ribbed knit over smooth trousers works well.", "Keep shoes and bag in tan or brown to warm it up."] },
  { slug: "matching-outfits", tag: "Style", title: "Coordinate Your Style: Matching Outfits for Two", image: couple,
    body: ["Share one colour, not the whole outfit.", "Pick a common base such as navy, then let each person choose their own texture."] },
  { slug: "hoodie-layers", tag: "Style", title: "Three Ways to Layer a Hoodie", image: hoodie,
    body: ["Wear it under a jacket, over a longer tee, or on its own with straight jeans.", "Stick to one bold colour at a time."] },
  { slug: "cord-sets", tag: "Style", title: "One Cord Set, Two Looks", image: cordset,
    body: ["Wear the pieces together with sandals for an easy day look.", "Split them and pair the top with denim for something new."] },
  { slug: "formal-fit", tag: "Guides", title: "Getting a Formal Fit Right", image: formal,
    body: ["Start at the shoulders: seams should sit where your shoulder ends.", "Trousers look sharpest with a slight break at the shoe."] },
  { slug: "party-wear", tag: "Style", title: "What to Wear to the Next Party", image: party,
    body: ["Choose one statement piece and keep the rest simple.", "Comfort matters if you plan to dance."] },
  { slug: "garment-care", tag: "Guides", title: "Make Your Clothes Last Longer", image: mens,
    body: ["Wash in cold water, turn prints inside out and dry in shade.", "Fold knits instead of hanging them."] },
  { slug: "fabric-guide", tag: "Guides", title: "Cotton, Linen or Blend?", image: womens,
    body: ["Cotton is soft and versatile. Linen breathes well in heat but creases.", "Blends usually hold their shape better."] },
  { slug: "capsule", tag: "Style", title: "Start a Small Capsule Wardrobe", image: arrivals,
    body: ["Begin with two bottoms, three tops and one layer that all work together.", "Add pieces only when they match at least two you own."] },
];

const Tag = ({ children }) => (
  <span className="mt-3 inline-block rounded-full border border-brand-tan px-5 py-1.5 text-xs font-semibold text-brand-dark">
    {children}
  </span>
);

const Card = ({ story }) => (
  <Link to={`/stories/${story.slug}`} className="group block">
    <div className="aspect-square overflow-hidden rounded-2xl bg-gray-100">
      <img src={story.image} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
    </div>
    <h3 className="mt-5 font-serif text-2xl text-brand-dark group-hover:underline">{story.title}</h3>
    <Tag>{story.tag}</Tag>
  </Link>
);

const Grid = ({ items }) => (
  <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
    {items.map((s) => <Card key={s.slug} story={s} />)}
  </div>
);

const Hero = () => {
  const story = stories[0];
  return (
    <Link to={`/stories/${story.slug}`} className="relative flex min-h-[520px] items-end overflow-hidden bg-brand-dark md:min-h-[640px]">
      <img src={heroImage} alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent md:bg-gradient-to-r md:from-black/75" />
      <div className="relative max-w-2xl px-6 pb-12 text-white md:px-16 md:pb-20">
        <span className="inline-block rounded-full border border-white px-6 py-2 text-sm">{story.tag}</span>
        <h2 className="mt-5 text-4xl font-semibold leading-tight md:text-7xl">{story.title}</h2>
        <p className="mt-6 text-lg md:text-2xl">Build an easy winter wardrobe around white, cream and ivory with this style guide.</p>
      </div>
    </Link>
  );
};

export default function Stories() {
  const { slug } = useParams();
  const [count, setCount] = useState(6);

  if (slug) {
    const story = stories.find((s) => s.slug === slug);
    return (
      <main className="mx-auto max-w-3xl px-5 py-16">
        <Link to="/stories" className="text-sm font-semibold text-brand-primary">← All stories</Link>
        {story ? (
          <article>
            <h1 className="mt-6 font-serif text-4xl text-brand-dark md:text-5xl">{story.title}</h1>
            <Tag>{story.tag}</Tag>
            <img src={story.image} alt="" className="mt-8 max-h-[70vh] w-full rounded-2xl object-cover" />
            {story.body.map((p) => <p key={p} className="mt-6 text-lg leading-8 text-gray-700">{p}</p>)}
          </article>
        ) : (
          <p className="mt-6 text-gray-600">That story doesn’t exist.</p>
        )}
      </main>
    );
  }

  return (
    <main>
      <Hero />
      <div className="mx-auto max-w-7xl px-5 py-12">
      <header className="border-t-[12px] border-brand-dark pt-8">
        <h1 className="font-serif text-6xl text-brand-dark md:text-8xl">Orbit Buy Stories</h1>
        <p className="mt-4 max-w-xl text-lg text-gray-600">Styling ideas, fit advice and care tips for the clothes you wear.</p>
      </header>

      <h2 className="mb-8 mt-16 font-serif text-4xl text-brand-dark">The Latest</h2>
      <Grid items={stories.slice(0, count)} />

      {count < stories.length && (
        <div className="mt-12 text-center">
          <button type="button" onClick={() => setCount((c) => c + 3)} className="rounded-xl bg-brand-dark px-10 py-4 font-semibold text-white hover:bg-brand-brown">
            Load more articles
          </button>
        </div>
      )}
      </div>
    </main>
  );
}