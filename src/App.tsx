import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import Header from './components/Header';
import Footer from './components/Footer';
import WhatsAppButton from './components/WhatsAppButton';
import { ConfigNotice, RequireAdmin, RequireAuth, Spinner } from './components/ui';
import { fetchSetting } from './lib/api';
import Intro from './components/Intro';
import Analytics from './lib/analytics';
import { useSeo, type SeoProps } from './lib/seo';
import Cursor from './components/Cursor';
import { RouteCurtain, ScrollProgress } from './components/PageChrome';
import { startSmooth, stopSmooth, toTop } from './lib/smooth';
import { useState } from 'react';

import Home from './pages/Home';
const Shop = lazy(() => import('./pages/Shop'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const CustomTshirts = lazy(() => import('./pages/CustomTshirts'));
const Services = lazy(() => import('./pages/Services'));
const BulkEnquiry = lazy(() => import('./pages/BulkEnquiry'));
const Reviews = lazy(() => import('./pages/Reviews'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const Faq = lazy(() => import('./pages/Faq'));
const Cart = lazy(() => import('./pages/Cart'));
const Checkout = lazy(() => import('./pages/Checkout'));
const OrderSuccess = lazy(() => import('./pages/OrderSuccess'));
const Account = lazy(() => import('./pages/Account'));
const Orders = lazy(() => import('./pages/Orders'));
const AuthPages = lazy(() => import('./pages/AuthPages'));
const Policies = lazy(() => import('./pages/Policies'));
const WishlistPage = lazy(() => import('./pages/WishlistPage'));
const Invoice = lazy(() => import('./pages/Invoice'));
const NewsletterStatus = lazy(() => import('./pages/NewsletterStatus'));
const NotFound = lazy(() => import('./pages/NotFound'));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));

// Pages without their own SEO block get a title here (so the tab never shows the previous page's title).
const ROUTE_SEO: Record<string, SeoProps> = {
  '/about': { title: 'About us', description: 'Aureson Apparels is a Tiruppur knitwear maker: quality tees, gym wear and custom team apparel.' },
  '/contact': { title: 'Contact us' }, '/faq': { title: 'FAQs' }, '/reviews': { title: 'Customer reviews' },
  '/custom-tshirts': { title: 'Custom T-shirts', description: 'Custom printed and embroidered T-shirts for teams, schools and brands. Upload your design and get a quotation on WhatsApp.' },
  '/services': { title: 'Services', description: 'Custom printing and embroidery, bulk orders, ready-stock gym wear and delivery across India from Tiruppur.' },
  '/shipping-policy': { title: 'Shipping policy' }, '/returns-policy': { title: 'Returns & refunds' }, '/privacy-policy': { title: 'Privacy policy' }, '/terms': { title: 'Terms & conditions' },
  '/cart': { title: 'Your cart', noindex: true }, '/account': { title: 'My account', noindex: true }, '/orders': { title: 'Orders & tracking', noindex: true },
  '/login': { title: 'Sign in', noindex: true }, '/register': { title: 'Create account', noindex: true }, '/forgot-password': { title: 'Reset password', noindex: true }, '/reset-password': { title: 'Reset password', noindex: true }, '/staff-login': { title: 'Staff login', noindex: true },
};
function SeoFor(p: SeoProps) { useSeo(p); return null; }
function RouteSeo() {
  const { pathname } = useLocation(); const p = ROUTE_SEO[pathname];
  return p ? <SeoFor key={pathname} {...p} path={pathname} /> : null;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { toTop(); }, [pathname]);
  return null;
}

function Announcement() {
  const [text, setText] = useState<string | null>('Bulk orders from just 30 pcs · Delivery across India · Custom printing & embroidery');
  useEffect(() => {
    fetchSetting<{ text: string; enabled: boolean }>('announcement').then((v) => { if (v) setText(v.enabled ? v.text : null); }).catch(() => undefined);
  }, []);
  if (!text) return null;
  return (
    <div className="announce relative overflow-hidden bg-ink py-2 text-center text-xs font-medium tracking-wide text-white/90">
      <span className="sheen-loop relative block px-4">{text}</span>
    </div>
  );
}

export default function App() {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');
  useEffect(() => { if (isAdmin) stopSmooth(); else startSmooth(); return () => stopSmooth(); }, [isAdmin]);
  return (
    <div className="flex min-h-dvh flex-col">
      {!isAdmin && <Intro />}
      {!isAdmin && <Cursor />}
      <Analytics />
      <ScrollProgress />
      {!isAdmin && <RouteCurtain routeKey={location.pathname} />}
      <ScrollToTop />
      <RouteSeo />
      {!isAdmin && <Announcement />}
      {!isAdmin && <Header />}
      {!isAdmin && <ConfigNotice />}
      <main className="flex-1">
        {/* Route change: silver curtain wipe (RouteCurtain) + content rise. Opacity/transform only, so no layout shift. */}
          <motion.div key={isAdmin ? 'admin' : location.pathname}
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}>
            <Suspense fallback={<Spinner />}>
              <Routes location={location}>
                <Route path="/" element={<Home />} />
                <Route path="/shop" element={<Shop />} />
                <Route path="/shop/:category" element={<Shop />} />
                <Route path="/product/:slug" element={<ProductDetail />} />
                <Route path="/custom-tshirts" element={<CustomTshirts />} />
                <Route path="/services" element={<Services />} />
                <Route path="/bulk-enquiry" element={<BulkEnquiry />} />
                <Route path="/reviews" element={<Reviews />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/faq" element={<Faq />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
                <Route path="/order-success/:id" element={<RequireAuth><OrderSuccess /></RequireAuth>} />
                <Route path="/account" element={<RequireAuth><Account /></RequireAuth>} />
                <Route path="/orders" element={<RequireAuth><Orders /></RequireAuth>} />
                <Route path="/wishlist" element={<WishlistPage />} />
                <Route path="/invoice/:id" element={<RequireAuth><Invoice /></RequireAuth>} />
                <Route path="/newsletter" element={<NewsletterStatus />} />
                <Route path="/login" element={<AuthPages mode="login" />} />
                <Route path="/register" element={<AuthPages mode="register" />} />
                <Route path="/forgot-password" element={<AuthPages mode="forgot" />} />
                <Route path="/reset-password" element={<AuthPages mode="reset" />} />
                <Route path="/staff-login" element={<AuthPages mode="staff" />} />
                <Route path="/shipping-policy" element={<Policies kind="shipping" />} />
                <Route path="/returns-policy" element={<Policies kind="returns" />} />
                <Route path="/privacy-policy" element={<Policies kind="privacy" />} />
                <Route path="/terms" element={<Policies kind="terms" />} />
                <Route path="/cookies" element={<Policies kind="cookies" />} />
                <Route path="/admin/*" element={<RequireAdmin><AdminLayout /></RequireAdmin>} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </motion.div>
      </main>
      {!isAdmin && <Footer />}
      {!isAdmin && <WhatsAppButton />}
    </div>
  );
}
