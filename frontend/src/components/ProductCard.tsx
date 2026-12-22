import { useState } from 'react';
import type { Product, ProductColor } from '../types/store';
import { formatPrice } from '../utils/format';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product, size: string, color: ProductColor) => void;
}

export function ProductCard({ product, onAddToCart }: ProductCardProps) {
  const [selectedColorIndex, setSelectedColorIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState(
    product.sizes.includes('M') ? 'M' : product.sizes[0],
  );
  const [justAdded, setJustAdded] = useState(false);

  const selectedColor = product.colors[selectedColorIndex] ?? product.colors[0];
  const isLowStock = product.stock <= 5;

  const handleAdd = () => {
    onAddToCart(product, selectedSize, selectedColor);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <article className="product-card" aria-labelledby={`product-title-${product.id}`}>
      <div className="product-media">
        <ProductVisual visualType={product.visualType} colorHex={selectedColor.hex} />
      </div>

      <header className="product-header">
        <div className="product-meta-row">
          <span className="product-category">{product.category}</span>
          <span
            className={`stock-badge tabular ${isLowStock ? 'stock-low' : 'stock-ok'}`}
          >
            {isLowStock ? `Quedan ${product.stock}` : `${product.stock} en stock`}
          </span>
        </div>
        <h3 id={`product-title-${product.id}`} className="product-title">
          {product.name}
        </h3>
        <p className="product-price tabular">{formatPrice(product.price)}</p>
      </header>

      <div className="product-body">
        <p className="product-description">{product.description}</p>
        <p className="product-specs">{product.specs}</p>

        <fieldset className="selector-fieldset">
          <legend className="selector-legend">
            Color: {selectedColor.name}
          </legend>
          <div className="color-options">
            {product.colors.map((color, index) => (
              <label key={color.name} className="color-choice" title={color.name}>
                <input
                  type="radio"
                  className="visually-hidden"
                  name={`color-${product.id}`}
                  value={color.name}
                  checked={selectedColorIndex === index}
                  onChange={() => setSelectedColorIndex(index)}
                  aria-label={`${color.name} para ${product.name}`}
                />
                <span
                  className="color-swatch"
                  style={{ backgroundColor: color.hex }}
                  aria-hidden="true"
                />
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="selector-fieldset">
          <legend className="selector-legend">Talla</legend>
          <div className="size-options">
            {product.sizes.map((size) => (
              <label key={size} className="size-choice">
                <input
                  type="radio"
                  className="visually-hidden"
                  name={`size-${product.id}`}
                  value={size}
                  checked={selectedSize === size}
                  onChange={() => setSelectedSize(size)}
                  aria-label={`Talla ${size} para ${product.name}`}
                />
                <span>{size}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <footer className="product-footer">
        <button
          type="button"
          className="btn btn-primary btn-full"
          onClick={handleAdd}
          disabled={product.stock === 0}
        >
          {justAdded ? 'Añadido al carrito' : 'Añadir al carrito'}
        </button>
      </footer>
    </article>
  );
}
