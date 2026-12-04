import { useState } from 'react';
import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Brand } from '../../components/Header';
import { useAuth } from '../../lib/auth';
import Overview from './Overview';
import AdminProducts from './AdminProducts';
import AdminOrders from './AdminOrders';
import AdminEnquiries from './AdminEnquiries';
import AdminReviews from './AdminReviews';
import AdminSettings from './AdminSettings';
import AdminContent from './AdminContent';
import AdminBanners from './AdminBanners';
import AdminVideos from './AdminVideos';
import AdminCategories from './AdminCategories';
import AdminCoupons from './AdminCoupons';
import AdminStaff from './AdminStaff';
import AdminSubscribers from './AdminSubscribers';
import AdminManualOrder from './AdminManualOrder';
import AdminStatus from './AdminStatus';

const LINKS = [['/admin', 'Overview', true], ['/admin/products', 'Products', false], ['/admin/categories', 'Categories', false], ['/admin/coupons', 'Offers & coupons', false], ['/admin/content', 'Site content', false], ['/admin/banners', 'Banners', false], ['/admin/videos', 'Videos', false], ['/admin/orders', 'Orders', false], ['/admin/new-order', 'New manual order', false], ['/admin/enquiries', 'Enquiries', false], ['/admin/reviews', 'Reviews', false], ['/admin/subscribers', 'Newsletter', false], ['/admin/staff', 'Staff', false], ['/admin/settings', 'Settings', false], ['/admin/status', 'System status', false]] as const;

export default function AdminLayout() {
  const [open, setOpen] = useState(false);
  const { signOut, profile } = useAuth();
  const nav = (
    <nav className="space-y-1" aria-label="Admin">
      {LINKS.map(([to, label, end]) => (
        <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => `block rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${isActive ? 'btn-primary' : 'hover:bg-cement-50'}`}>{label}</NavLink>
      ))}
    </nav>
  );
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="glass bento-dark hidden p-5 lg:block"><div className="sticky top-5"><Brand /><div className="mt-8">{nav}</div>
        <div className="mt-8 border-t border-ink/10 pt-4 text-xs text-ink-500"><p className="truncate">{profile?.email}</p><Link to="/" className="mt-2 block font-semibold text-brand-600">← View store</Link><button onClick={() => signOut()} className="mt-2 font-semibold">Sign out</button></div></div></aside>
      <div className="lg:hidden"><div className="glass sticky top-0 z-30 flex items-center justify-between px-4 py-3"><Brand /><button className="btn btn-ghost btn-sm !px-3" onClick={() => setOpen(true)} aria-label="Open admin menu"><Menu size={18} /></button></div></div>
      <AnimatePresence>{open && <><motion.div className="fixed inset-0 z-40 bg-ink/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
        <motion.aside className="glass fixed left-0 top-0 z-50 h-dvh w-72 p-5" initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}>
          <div className="mb-6 flex justify-between"><Brand /><button onClick={() => setOpen(false)} aria-label="Close"><X /></button></div>{nav}
          <div className="mt-6 grid gap-2"><Link to="/" className="btn btn-ghost btn-sm">View store</Link><button className="btn btn-dark btn-sm" onClick={() => signOut()}>Sign out</button></div></motion.aside></>}</AnimatePresence>
      <main className="min-w-0 p-4 sm:p-8">
        <Routes>
          <Route index element={<Overview />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="enquiries" element={<AdminEnquiries />} />
          <Route path="reviews" element={<AdminReviews />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="coupons" element={<AdminCoupons />} />
          <Route path="content" element={<AdminContent />} />
          <Route path="banners" element={<AdminBanners />} />
          <Route path="videos" element={<AdminVideos />} />
          <Route path="new-order" element={<AdminManualOrder />} />
          <Route path="subscribers" element={<AdminSubscribers />} />
          <Route path="staff" element={<AdminStaff />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="status" element={<AdminStatus />} />
        </Routes>
      </main>
    </div>
  );
}
