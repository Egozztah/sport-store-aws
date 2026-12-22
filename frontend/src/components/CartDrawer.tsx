import { useEffect, useRef } from 'react';
import {
  FREE_SHIPPING_THRESHOLD,
  calculateShippingCost,
} from '../services/ordersApi';
import type { CartItem } from '../types/store';
import { formatPrice } from '../utils/format';
import { ProductVisual } from './ProductVisual';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQuantity: (key: string, quantity: number) => void;
  onRemoveItem: (key: string) => void;
  onCheckout: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
}: CartDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingCost = calculateShippingCost(subtotal, 'standard');
  const total = subtotal + shippingCost;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progressValue = Math.min(subtotal, FREE_SHIPPING_THRESHOLD);

  // Sync React open state with native dialog.showModal() / close()
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Fallback for browsers without native <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('close', handleClose);

    if ('closedBy' in HTMLDialogElement.prototype) {
      return () => {
        dialog.removeEventListener('close', handleClose);
      };
    }

    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const handlePointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event);
    };
    const handlePointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [onClose]);

  const handleCloseClick = () => {
    dialogRef.current?.close();
  };

  const handleProceed = () => {
    dialogRef.current?.close();
    onCheckout();
  };

  return (
    <dialog
      ref={dialogRef}
      id="cart-drawer"
      className="cart-drawer"
      aria-labelledby="cart-drawer-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="cart-drawer-header">
        <h1 id="cart-drawer-title">Tu carrito</h1>
        <button
          type="button"
          className="icon-close-btn"
          onClick={handleCloseClick}
          aria-label="Cerrar carrito"
          autoFocus
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      {items.length > 0 && (
        <div className="shipping-meter">
          <p className="tabular">
            {remainingForFreeShipping === 0
              ? 'Tienes envío estándar gratuito.'
              : `Te faltan ${formatPrice(remainingForFreeShipping)} para envío estándar gratuito.`}
          </p>
          <progress
            className="shipping-progress"
            max={FREE_SHIPPING_THRESHOLD}
            value={progressValue}
            aria-label="Progreso para envío estándar gratuito"
          />
        </div>
      )}

      <div className="cart-drawer-body">
        {items.length === 0 ? (
          <div className="empty-state">
            <h2>El carrito está vacío</h2>
            <p>
              Explora las prendas de running, gym y outdoor para añadir tu equipamiento.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleCloseClick}
            >
              Ver catálogo
            </button>
          </div>
        ) : (
          <ul className="cart-items-list">
            {items.map((item) => (
              <li key={item.key} className="cart-item">
                <div className="cart-item-thumb">
                  <ProductVisual
                    visualType={item.visualType}
                    colorHex={item.color.hex}
                  />
                </div>

                <div>
                  <p className="cart-item-title">{item.name}</p>
                  <p className="cart-item-meta">
                    Talla {item.size} / {item.color.name}
                  </p>
                  <div className="cart-item-controls">
                    <div className="qty-stepper" role="group" aria-label={`Cantidad de ${item.name}`}>
                      <button
                        type="button"
                        className="qty-btn"
                        aria-label={`Quitar una unidad de ${item.name} talla ${item.size}`}
                        onClick={() => onUpdateQuantity(item.key, item.quantity - 1)}
                      >
                        −
                      </button>
                      <span className="qty-value tabular">{item.quantity}</span>
                      <button
                        type="button"
                        className="qty-btn"
                        disabled={item.quantity >= item.maxStock}
                        aria-label={`Añadir una unidad de ${item.name} talla ${item.size}`}
                        onClick={() => onUpdateQuantity(item.key, item.quantity + 1)}
                      >
                        +
                      </button>
                    </div>

                    <span className="tabular" style={{ fontWeight: 700 }}>
                      {formatPrice(item.price * item.quantity)}
                    </span>

                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ minBlockSize: 32, paddingBlock: '0.25rem', fontSize: '0.82rem' }}
                      aria-label={`Eliminar ${item.name} talla ${item.size} del carrito`}
                      onClick={() => onRemoveItem(item.key)}
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {items.length > 0 && (
        <div className="cart-drawer-footer">
          <dl className="totals-list">
            <div className="totals-row">
              <dt>Subtotal</dt>
              <dd className="tabular" style={{ margin: 0 }}>
                {formatPrice(subtotal)}
              </dd>
            </div>
            <div className="totals-row">
              <dt>Envío estándar</dt>
              <dd className="tabular" style={{ margin: 0 }}>
                {shippingCost === 0 ? 'Gratis' : formatPrice(shippingCost)}
              </dd>
            </div>
            <div className="totals-row total-strong">
              <dt>Total</dt>
              <dd className="tabular" style={{ margin: 0 }}>
                {formatPrice(total)}
              </dd>
            </div>
          </dl>

          <button
            type="button"
            className="btn btn-primary btn-full"
            onClick={handleProceed}
          >
            Tramitar pedido
          </button>
        </div>
      )}
    </dialog>
  );
}
