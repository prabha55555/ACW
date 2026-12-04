import { Heart } from 'lucide-react';
import { useWishlist } from '../lib/wishlist';

export default function WishlistButton({ productId, name, className = '' }: { productId: string; name: string; className?: string }) {
  const { has, toggle } = useWishlist(); const on = has(productId);
  return (
    <button type="button" aria-pressed={on} aria-label={on ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(productId); }}
      className={`grid h-9 w-9 place-items-center rounded-full bg-cement-50/90 shadow-gloss backdrop-blur transition-transform duration-300 hover:scale-110 active:scale-90 ${className}`}>
      <Heart size={17} className={`transition-colors duration-300 ${on ? 'fill-brand-500 text-brand-500' : 'text-ink-600'}`} />
    </button>
  );
}
