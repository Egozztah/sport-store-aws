import { useMemo, useState } from 'react';
import { PRODUCT_CATEGORIES } from '../data/products';
import type { Product, ProductCategory, ProductColor } from '../types/store';
import { ProductCard } from './ProductCard';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

interface CatalogViewProps {
  products: Product[];
  onAddToCart: (product: Product, size: string, color: ProductColor) => void;
  onNavigateTracking: () => void;
}

export function CatalogView({
  products,
  onAddToCart,
  onNavigateTracking,
}: CatalogViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | ProductCategory>(
    'Todas',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase('es-ES');

    const matches = products.filter((product) => {
      const categoryMatch =
        selectedCategory === 'Todas' || product.category === selectedCategory;
      if (!categoryMatch) return false;
      if (!query) return true;
      return (
        product.name.toLocaleLowerCase('es-ES').includes(query) ||
        product.description.toLocaleLowerCase('es-ES').includes(query) ||
        product.category.toLocaleLowerCase('es-ES').includes(query) ||
        product.sku.toLocaleLowerCase('es-ES').includes(query)
      );
    });

    const sorted = [...matches];
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'name-asc') {
      sorted.sort((a, b) => a.name.localeCompare(b.name, 'es-ES'));
    } else {
      sorted.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    }
    return sorted;
  }, [products, searchQuery, selectedCategory, sortBy]);

  const resetFilters = () => {
    setSelectedCategory('Todas');
    setSearchQuery('');
    setSortBy('featured');
  };

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <h1 className="hero-title">Equipamiento técnico para entrenar sin rodeos</h1>
            <p className="hero-copy">
              Prendas y accesorios de running, gym y outdoor con tallas claras,
              disponibilidad visible y seguimiento de pedido en cada fase.
            </p>
            <div className="hero-actions">
              <a href="#catalogo" className="btn btn-primary">
                Explorar catálogo
              </a>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onNavigateTracking}
              >
                Seguir mi pedido
              </button>
            </div>
            <dl className="hero-specs">
              <div className="hero-spec">
                <dt>Envío gratis</dt>
                <dd className="tabular">Desde 70 €</dd>
              </div>
              <div className="hero-spec">
                <dt>Catálogo</dt>
                <dd className="tabular">{products.length} prendas</dd>
              </div>
              <div className="hero-spec">
                <dt>Seguimiento</dt>
                <dd>4 estados</dd>
              </div>
            </dl>
          </div>

          <div className="hero-panel" aria-hidden="true">
            <svg
              className="hero-panel-svg"
              viewBox="0 0 420 280"
              fill="none"
              focusable="false"
            >
              <rect x="12" y="12" width="396" height="256" rx="8" fill="#FFFFFF" stroke="#D5DAE2" strokeWidth="1.5" />
              <line x1="12" y1="74" x2="408" y2="74" stroke="#E5E8EE" strokeWidth="1" />
              <line x1="12" y1="136" x2="408" y2="136" stroke="#E5E8EE" strokeWidth="1" />
              <line x1="12" y1="198" x2="408" y2="198" stroke="#E5E8EE" strokeWidth="1" />
              <line x1="112" y1="12" x2="112" y2="268" stroke="#E5E8EE" strokeWidth="1" />
              <line x1="212" y1="12" x2="212" y2="268" stroke="#E5E8EE" strokeWidth="1" />
              <line x1="312" y1="12" x2="312" y2="268" stroke="#E5E8EE" strokeWidth="1" />
              <path
                d="M44 212 L138 164 L216 184 L318 88 L376 112"
                stroke="#0F4C81"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="44" cy="212" r="7" fill="#FFFFFF" stroke="#0F4C81" strokeWidth="3.5" />
              <circle cx="138" cy="164" r="7" fill="#FFFFFF" stroke="#0F4C81" strokeWidth="3.5" />
              <circle cx="216" cy="184" r="7" fill="#FFFFFF" stroke="#0F4C81" strokeWidth="3.5" />
              <circle cx="318" cy="88" r="8" fill="#0F4C81" />
              <circle cx="376" cy="112" r="7" fill="#156F3E" />
              <text x="34" y="48" fill="#141923" fontFamily="Barlow Condensed, sans-serif" fontSize="22" fontWeight="700">
                GYMTITAN
              </text>
              <text x="34" y="246" fill="#4D5666" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="12" fontWeight="600">
                Running / Gym / Outdoor / Accesorios
              </text>
            </svg>
          </div>
        </div>
      </section>

      <section id="catalogo" className="container catalog-section" aria-labelledby="catalog-heading">
        <div className="section-header">
          <div>
            <h2 id="catalog-heading" className="section-title">
              Catálogo deportivo
            </h2>
            <p className="section-subtitle">
              Elige color y talla en cada prenda antes de añadirla al carrito.
            </p>
          </div>
        </div>

        <div className="filter-bar" role="search" aria-label="Filtrar catálogo">
          <div className="category-group" role="group" aria-label="Categorías">
            {(['Todas', ...PRODUCT_CATEGORIES] as const).map((category) => (
              <button
                key={category}
                type="button"
                className="filter-chip"
                aria-pressed={selectedCategory === category}
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="filter-control">
            <label htmlFor="catalog-search">Buscar prenda o referencia</label>
            <input
              id="catalog-search"
              type="search"
              className="text-input"
              placeholder="Ej. camiseta, zapatillas, GT-GYM..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>

          <div className="filter-control">
            <label htmlFor="catalog-sort">Ordenar por</label>
            <select
              id="catalog-sort"
              className="select-input"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as SortOption)}
            >
              <option value="featured">Destacados</option>
              <option value="price-asc">Precio: menor a mayor</option>
              <option value="price-desc">Precio: mayor a menor</option>
              <option value="name-asc">Nombre A-Z</option>
            </select>
          </div>
        </div>

        <p className="results-meta tabular" aria-live="polite">
          {filteredProducts.length}{' '}
          {filteredProducts.length === 1 ? 'producto encontrado' : 'productos encontrados'}
        </p>

        {filteredProducts.length === 0 ? (
          <div className="empty-state">
            <h3>No hay prendas que coincidan con la búsqueda</h3>
            <p>
              Prueba a cambiar el término de búsqueda o restablece los filtros para ver todo el catálogo disponible.
            </p>
            <button type="button" className="btn btn-secondary" onClick={resetFilters}>
              Restablecer filtros
            </button>
          </div>
        ) : (
          <ul className="product-grid">
            {filteredProducts.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} onAddToCart={onAddToCart} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
