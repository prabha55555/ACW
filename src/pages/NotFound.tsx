import { Link } from 'react-router-dom';
export default function NotFound() {
  return <div className="container-x py-24 text-center"><p className="eyebrow">404</p><h1 className="h-display mt-2 text-4xl">Page not found</h1><p className="mt-3 text-ink-500">The page you are looking for does not exist.</p><Link to="/" className="btn btn-primary mt-6">Back to home</Link></div>;
}
