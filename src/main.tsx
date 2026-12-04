import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import { AuthProvider } from './lib/auth';
import { CartProvider } from './lib/cart';
import { ContentProvider } from './lib/content';
import { WishlistProvider } from './lib/wishlist';
import './index.css';
import './lib/theme'; // sets <html data-theme> before the first render

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {/* reducedMotion="user" makes Framer Motion honour the OS "reduce motion" setting */}
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <ContentProvider>
            <CartProvider>
              <WishlistProvider>
                <ErrorBoundary><App /></ErrorBoundary>
              </WishlistProvider>
            </CartProvider>
          </ContentProvider>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  </React.StrictMode>,
);
