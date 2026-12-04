import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Empty, PageHero, ProductSkeletons } from '../components/ui';
import ProductCard from '../components/ProductCard';
import RecentlyViewed from '../components/RecentlyViewed';
import { useWishlist } from '../lib/wishlist';
import { useProducts } from '../lib/useProducts';
import { useAuth } from '../lib/auth';
import { useSeo } from '../lib/seo';

export default function WishlistPage() {
  const { ids } = useWishlist(); const products = useProducts(); const { user } = useAuth();
  useSeo({ title: 'Your wishlist', noindex: true });
  const list = useMemo(() => (products ? ids.map((id) => products.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p) : null), [ids, products]);
  return (
    <>
      <PageHero eyebrow="Saved" title="Your wishlist">{user ? 'Saved to your account, so it follows you to any device.' : <>Saved on this device. <Link to="/login" className="font-semibold text-brand-600">Sign in</Link> to keep it across devices.</>}</PageHero>
      <div className="container-x pb-8">
        {list === null ? <ProductSkeletons n={4} /> : list.length === 0 ? <Empty title="Nothing saved yet"><p className="mt-1 text-sm">Tap the heart on any product to save it here.</p><Link to="/shop" className="btn btn-primary mt-4">Browse the shop</Link></Empty> : (
          <div className="stagger-in grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        )}
      </div>
      <RecentlyViewed className="pb-8" contained />
    </>
  );
}
