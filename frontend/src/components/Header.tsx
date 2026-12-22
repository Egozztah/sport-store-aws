interface HeaderProps {
  currentPath: string;
  cartCount: number;
  onNavigate: (path: string) => void;
  onOpenCart: () => void;
}

export function Header({
  currentPath,
  cartCount,
  onNavigate,
  onOpenCart,
}: HeaderProps) {
  const isCatalog = currentPath === '/' || currentPath === '';
  const isTracking = currentPath.startsWith('/seguimiento');

  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    path: string,
  ) => {
    event.preventDefault();
    onNavigate(path);
  };

  return (
    <>
      <a href="#main-content" className="skip-link visually-hidden">
        Saltar al contenido principal
      </a>
      <header className="site-header">
        <div className="container site-header-inner">
          <a
            href="/"
            className="brand-link"
            onClick={(event) => handleLinkClick(event, '/')}
          >
            <svg
              className="brand-mark"
              viewBox="0 0 32 32"
              aria-hidden="true"
              focusable="false"
            >
              <rect width="32" height="32" rx="6" fill="#0F4C81" />
              <path
                d="M7 22l5-12h4l-2 5h4l3-5h4l-6 12h-4l2-5h-4l-2 5z"
                fill="#FFFFFF"
              />
            </svg>
            <span>GymTitan</span>
          </a>

          <div className="header-actions">
            <nav className="primary-nav" aria-label="Principal">
              <ul>
                <li>
                  <a
                    href="/"
                    className="nav-link"
                    aria-current={isCatalog ? 'page' : undefined}
                    onClick={(event) => handleLinkClick(event, '/')}
                  >
                    Tienda
                  </a>
                </li>
                <li>
                  <a
                    href="/seguimiento"
                    className="nav-link"
                    aria-current={isTracking ? 'page' : undefined}
                    onClick={(event) => handleLinkClick(event, '/seguimiento')}
                  >
                    Seguir pedido
                  </a>
                </li>
              </ul>
            </nav>

            <button
              type="button"
              className="cart-trigger"
              onClick={onOpenCart}
              aria-label={`Abrir carrito (${cartCount} ${cartCount === 1 ? 'artículo' : 'artículos'})`}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="9" cy="20" r="1.5" />
                <circle cx="17" cy="20" r="1.5" />
                <path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.6a1 1 0 0 0 1-.8L21 7H6" />
              </svg>
              <span>Carrito</span>
              <span className="cart-count tabular" aria-hidden="true">
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
