import { useCallback, useEffect, useState } from 'react';
import { CartDrawer } from './components/CartDrawer';
import { CatalogView } from './components/CatalogView';
import { CheckoutView } from './components/CheckoutView';
import { Header } from './components/Header';
import { OrderTrackerView } from './components/OrderTrackerView';
import { PRODUCTS } from './data/products';
import { getProducts, isRemoteApiEnabled } from './services/ordersApi';
import type { CartItem, Order, Product, ProductColor } from './types/store';

const CART_STORAGE_KEY = 'gymtitan_cart_v1';

function readInitialCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

function getRouteInfo(pathname: string): {
  view: 'catalog' | 'checkout' | 'tracking';
  orderId?: string;
} {
  if (pathname === '/checkout') {
    return { view: 'checkout' };
  }
  if (pathname === '/seguimiento' || pathname === '/seguimiento/') {
    return { view: 'tracking' };
  }
  const match = pathname.match(/^\/seguimiento\/([^/]+)$/);
  if (match) {
    return { view: 'tracking', orderId: decodeURIComponent(match[1]) };
  }
  return { view: 'catalog' };
}

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [cartItems, setCartItems] = useState<CartItem[]>(readInitialCart);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [liveMessage, setLiveMessage] = useState('');
  const liveTimerRef = useState<{ id?: number }>({})[0];

  const route = getRouteInfo(pathname);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const announce = useCallback(
    (message: string) => {
      if (liveTimerRef.id) {
        window.clearTimeout(liveTimerRef.id);
      }
      setLiveMessage('');
      liveTimerRef.id = window.setTimeout(() => {
        setLiveMessage(message);
      }, 60);
    },
    [liveTimerRef],
  );

  // Persist cart in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage errors
    }
  }, [cartItems]);

  // Fetch products (uses remote API automatically when VITE_API_URL is set)
  useEffect(() => {
    if (!isRemoteApiEnabled()) return;
    let active = true;
    getProducts()
      .then((remoteProducts) => {
        if (active && Array.isArray(remoteProducts) && remoteProducts.length > 0) {
          setProducts(remoteProducts);
        }
      })
      .catch(() => {
        // Fallback to local catalog if remote endpoint is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  // History navigation listener
  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Update SPA document title on view transitions (modern-web-guidance)
  useEffect(() => {
    if (route.view === 'checkout') {
      document.title = 'Tramitar pedido | GymTitan';
    } else if (route.view === 'tracking' && route.orderId) {
      document.title = `Pedido ${route.orderId.toUpperCase()} | GymTitan`;
    } else if (route.view === 'tracking') {
      document.title = 'Seguimiento de pedidos | GymTitan';
    } else {
      document.title = 'GymTitan | Tienda de ropa deportiva técnica';
    }
  }, [route.orderId, route.view]);

  const navigate = useCallback((nextPath: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPathname(nextPath);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleAddToCart = useCallback(
    (product: Product, size: string, color: ProductColor) => {
      const key = `${product.id}__${size}__${color.name}`;
      setCartItems((prev) => {
        const existing = prev.find((item) => item.key === key);
        if (existing) {
          const nextQty = Math.min(existing.quantity + 1, product.stock);
          return prev.map((item) =>
            item.key === key ? { ...item, quantity: nextQty } : item,
          );
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            name: product.name,
            category: product.category,
            price: product.price,
            size,
            color,
            visualType: product.visualType,
            quantity: 1,
            maxStock: product.stock,
          },
        ];
      });
      announce(`${product.name}, talla ${size}, color ${color.name} añadido al carrito.`);
    },
    [announce],
  );

  const handleUpdateQuantity = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setCartItems((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    setCartItems((prev) =>
      prev.map((item) =>
        item.key === key
          ? { ...item, quantity: Math.min(quantity, item.maxStock) }
          : item,
      ),
    );
  }, []);

  const handleRemoveItem = useCallback(
    (key: string) => {
      setCartItems((prev) => {
        const target = prev.find((item) => item.key === key);
        if (target) {
          announce(`${target.name} eliminado del carrito.`);
        }
        return prev.filter((item) => item.key !== key);
      });
    },
    [announce],
  );

  const handleOrderCreated = useCallback((_order: Order) => {
    setCartItems([]);
  }, []);

  return (
    <div className="app-shell">
      <Header
        currentPath={pathname}
        cartCount={cartCount}
        onNavigate={navigate}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <main id="main-content" className="site-main" tabIndex={-1}>
        {route.view === 'catalog' && (
          <CatalogView
            products={products}
            onAddToCart={handleAddToCart}
            onNavigateTracking={() => navigate('/seguimiento')}
          />
        )}

        {route.view === 'checkout' && (
          <CheckoutView
            items={cartItems}
            onOrderCreated={handleOrderCreated}
            onNavigateCatalog={() => navigate('/')}
            onNavigateTracking={(orderId) =>
              navigate(`/seguimiento/${encodeURIComponent(orderId)}`)
            }
            onAnnounce={announce}
          />
        )}

        {route.view === 'tracking' && (
          <OrderTrackerView
            initialOrderId={route.orderId}
            onSelectOrderId={(orderId) =>
              navigate(`/seguimiento/${encodeURIComponent(orderId)}`)
            }
            onAnnounce={announce}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="container site-footer-inner">
          <div>
            <strong>GymTitan.</strong> Tienda técnica de ropa deportiva preparada para Amazon S3 y CloudFront.
          </div>
          <p className="footer-mode-note">
            Modo de datos:{' '}
            {isRemoteApiEnabled()
              ? 'API remota (AWS)'
              : 'Local (catálogo mock y localStorage)'}
          </p>
        </div>
      </footer>

      <CartDrawer
        isOpen={isCartOpen}
        items={cartItems}
        onClose={() => setIsCartOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onCheckout={() => navigate('/checkout')}
      />

      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </div>
    </div>
  );
}
