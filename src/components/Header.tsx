import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { lockScroll } from '../lib/smooth';
import { Heart, Menu, ShoppingBag, User, X, LogOut, Package, Shield, ChevronDown } from 'lucide-react';
import { useCart } from '../lib/cart';
import { useAuth } from '../lib/auth';
import { useSite } from '../lib/content';
import SearchBox from './SearchBox';
import { useWishlist } from '../lib/wishlist';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop' },
  { to: '/custom-tshirts', label: 'Custom T-Shirts' },
  { to: '/bulk-enquiry', label: 'Bulk Orders' },
  { to: '/services', label: 'Services' },
  { to: '/reviews', label: 'Reviews' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export function Brand({ light = false }: { light?: boolean }) {
  const site = useSite();
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <img src={site.logo} alt="" width={36} height={33} className="h-9 w-auto" />
      <span className="leading-none">
        <span className={`block font-display text-xl font-extrabold tracking-wide ${light ? 'text-white' : 'text-ink'}`}>Aureson</span>
        <span className="island-tagline block text-xs font-medium text-brand-600">{site.tagline}</span>
      </span>
    </Link>
  );
}

export default function Header() {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (y) => { const prev = scrollY.getPrevious() ?? 0; setHidden(y > 240 && y > prev && !open && !menu); });
  const { count, bump } = useCart();
  const wish = useWishlist();
  const { user, isAdmin, signOut } = useAuth();
  const loc = useLocation();
  const nav = useNavigate();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setOpen(false); setMenu(false); }, [loc.pathname]);
  useEffect(() => { const on = () => setScrolled(window.scrollY > 12); on(); window.addEventListener('scroll', on, { passive: true }); return () => window.removeEventListener('scroll', on); }, []);
  useEffect(() => { lockScroll(open); return () => lockScroll(false); }, [open]);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false); };
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
  }, []);

  return (
    <motion.header animate={{ y: hidden ? '-130%' : 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className={`sticky top-0 z-40 transition-[padding] duration-500 ${scrolled ? 'py-2' : 'py-4'}`}>
      <div className="container-x">
        <div className={`island flex items-center justify-between rounded-full bg-cement-100 px-4 py-2.5 sm:px-6${scrolled ? ' is-compact' : ''}`}>
          <Brand />
          <nav className="hidden items-center gap-6 xl:flex" aria-label="Main">
            {NAV.map((n, i) => (
              <NavLink key={n.to} to={n.to} end={n.end} style={{ '--i': i } as CSSProperties} className="nav-item relative py-1 text-sm font-medium text-ink-600 transition-colors hover:text-ink">
                {({ isActive }) => (<>{n.label}{isActive && <motion.span layoutId="nav-underline" className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-brand-500" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}</>)}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-1 sm:gap-1.5">
            <SearchBox />
            <Link to="/wishlist" className="btn-ghost btn btn-sm relative !px-2.5 sm:!px-3" aria-label={`Wishlist, ${wish.count} saved`}><Heart size={18} />{wish.count > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-[1.25rem] place-items-center rounded-full bg-ink px-1 text-[10px] font-bold text-white">{wish.count}</span>}</Link>
            <Link to="/cart" className="btn-ghost btn btn-sm relative !px-2.5 sm:!px-3" aria-label={`Cart, ${count} items`}>
              <ShoppingBag size={18} />
              {count > 0 && (
                <motion.span key={bump} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                  className="absolute -right-1 -top-1 grid h-5 min-w-[1.25rem] place-items-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white shadow-red">{count}</motion.span>
              )}
            </Link>

            <div className="relative hidden xl:block" ref={menuRef}>
              {user ? (
                <>
                  <button className="btn btn-ghost btn-sm" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-haspopup="menu">
                    <User size={16} /> Account <ChevronDown size={14} className={`transition-transform duration-300 ${menu ? 'rotate-180' : ''}`} />
                  </button>
                  <AnimatePresence>
                    {menu && (
                      <motion.div role="menu" initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.97 }}
                        transition={{ duration: 0.22 }} className="glass absolute right-0 mt-3 w-56 origin-top-right rounded-2xl p-2">
                        <Link role="menuitem" to="/account" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-cement-50"><User size={15} /> My account</Link>
                        <Link role="menuitem" to="/orders" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-cement-50"><Package size={15} /> Orders & tracking</Link>
                        {isAdmin && <Link role="menuitem" to="/admin" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-brand-600 hover:bg-cement-50"><Shield size={15} /> Admin dashboard</Link>}
                        <button role="menuitem" onClick={async () => { await signOut(); nav('/'); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-cement-50"><LogOut size={15} /> Sign out</button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              ) : (
                <Link to="/login" className="btn btn-primary btn-sm">Sign in</Link>
              )}
            </div>

            <button className="btn btn-ghost btn-sm !px-3 xl:hidden" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}><Menu size={18} /></button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-ink/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside className="glass fixed right-0 top-0 z-50 flex h-dvh w-[86%] max-w-sm flex-col p-6" role="dialog" aria-modal="true" aria-label="Menu"
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 32, stiffness: 300 }}>
              <div className="mb-6 flex items-center justify-between"><Brand /><button className="btn btn-ghost btn-sm !px-3" onClick={() => setOpen(false)} aria-label="Close menu"><X size={18} /></button></div>
              <motion.nav className="flex flex-1 flex-col gap-1 overflow-y-auto" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.05, delayChildren: 0.1 } } }}>
                {NAV.map((n) => (
                  <motion.div key={n.to} variants={{ hidden: { opacity: 0, x: 24 }, show: { opacity: 1, x: 0 } }}>
                    <NavLink to={n.to} end={n.end} className={({ isActive }) => `block rounded-2xl px-4 py-3 font-display text-lg font-semibold ${isActive ? 'bg-brand-500 text-white shadow-red' : 'text-ink hover:bg-cement-50'}`}>{n.label}</NavLink>
                  </motion.div>
                ))}
              </motion.nav>
              <div className="mt-4 grid gap-2 border-t border-ink/10 pt-4">
                {user ? (<>
                  <Link to="/account" className="btn btn-ghost">My account</Link>
                  <Link to="/orders" className="btn btn-ghost">Orders & tracking</Link>
                  {isAdmin && <Link to="/admin" className="btn btn-dark">Admin dashboard</Link>}
                  <button className="btn btn-ghost" onClick={async () => { await signOut(); nav('/'); }}>Sign out</button>
                </>) : <Link to="/login" className="btn btn-primary">Sign in / Register</Link>}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
