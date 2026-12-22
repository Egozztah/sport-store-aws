import { useEffect, useRef, useState } from 'react';
import {
  EXPRESS_SHIPPING_COST,
  STANDARD_SHIPPING_COST,
  calculateShippingCost,
  createOrder,
} from '../services/ordersApi';
import type { CartItem, Order, ShippingMethod } from '../types/store';
import { formatDateTime, formatPrice } from '../utils/format';

interface CheckoutViewProps {
  items: CartItem[];
  onOrderCreated: (order: Order) => void;
  onNavigateCatalog: () => void;
  onNavigateTracking: (orderId: string) => void;
  onAnnounce: (message: string) => void;
}

function linkError(el: HTMLInputElement | HTMLTextAreaElement, shown: boolean) {
  const errorId = el.dataset.error;
  if (!errorId) return;
  const ids = (el.getAttribute('aria-describedby') || '')
    .split(/\s+/)
    .filter((id) => id && id !== errorId);
  if (shown) ids.push(errorId);
  if (ids.length > 0) el.setAttribute('aria-describedby', ids.join(' '));
  else el.removeAttribute('aria-describedby');
}

function spokenText(node: HTMLElement): string {
  const copy = node.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
  copy
    .querySelectorAll('[role="img"][aria-label]')
    .forEach((n) => n.replaceWith(`${n.getAttribute('aria-label')}: `));
  return (copy.textContent || '').replace(/\s+/g, ' ').trim();
}

export function CheckoutView({
  items,
  onOrderCreated,
  onNavigateCatalog,
  onNavigateTracking,
  onAnnounce,
}: CheckoutViewProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('standard');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingCost = calculateShippingCost(subtotal, shippingMethod);
  const total = subtotal + shippingCost;
  const standardCost = calculateShippingCost(subtotal, 'standard');

  // Sync ARIA invalid/describedby with :user-invalid (modern-web-guidance)
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;

    const dirtyState = new WeakMap<
      HTMLInputElement | HTMLTextAreaElement,
      { hasInteracted: boolean; hasBlurred: boolean }
    >();
    const flagged = new WeakSet<Element>();
    const announced = new WeakSet<Element>();
    const supportsUserInvalid =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('selector(:user-invalid)');

    const announceFieldError = (el: HTMLInputElement | HTMLTextAreaElement) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const errorNode = document.getElementById(errorId);
      if (!errorNode) return;
      const labelEl = el.labels?.[0];
      const prefix = labelEl ? `${spokenText(labelEl)}: ` : '';
      onAnnounce(prefix + spokenText(errorNode));
    };

    const syncAria = (el: EventTarget | null, announce = false) => {
      if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) {
        return;
      }
      if (el.type === 'radio') return;

      let invalid = false;
      if (supportsUserInvalid) {
        invalid = el.matches(':user-invalid');
      } else {
        const state = dirtyState.get(el);
        invalid = Boolean(state?.hasInteracted && state?.hasBlurred && !el.validity.valid);
        el.classList.toggle('user-invalid-fallback', invalid);
        el.classList.toggle(
          'user-valid-fallback',
          Boolean(state?.hasInteracted && state?.hasBlurred && el.validity.valid),
        );
      }

      if (invalid) {
        if (announce && !announced.has(el)) {
          announceFieldError(el);
          announced.add(el);
        }
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
      }
    };

    form.querySelectorAll('input, textarea').forEach((el) => {
      if (el instanceof HTMLInputElement && el.type === 'radio') return;
      el.setAttribute('aria-invalid', 'false');
    });

    const handleBlur = (event: FocusEvent) => {
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        const state = dirtyState.get(target) ?? { hasInteracted: false, hasBlurred: false };
        state.hasBlurred = true;
        dirtyState.set(target, state);
      }
      syncAria(target, true);
    };

    const handleInput = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        const state = dirtyState.get(target) ?? { hasInteracted: false, hasBlurred: false };
        state.hasInteracted = true;
        dirtyState.set(target, state);
      }
      syncAria(target, false);
    };

    const handleInvalid = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        dirtyState.set(target, { hasInteracted: true, hasBlurred: true });
        announced.add(target);
      }
      syncAria(target, false);
    };

    form.addEventListener('blur', handleBlur, true);
    form.addEventListener('input', handleInput);
    form.addEventListener('invalid', handleInvalid, true);

    return () => {
      form.removeEventListener('blur', handleBlur, true);
      form.removeEventListener('input', handleInput);
      form.removeEventListener('invalid', handleInvalid, true);
    };
  }, [createdOrder, items.length, onAnnounce]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const form = event.currentTarget;
    if (!form.checkValidity()) {
      const firstInvalid = form.querySelector<HTMLInputElement | HTMLTextAreaElement>(
        ':invalid',
      );
      if (firstInvalid) {
        firstInvalid.dispatchEvent(new Event('invalid', { bubbles: false }));
        firstInvalid.focus();
      }
      return;
    }

    setIsSubmitting(true);
    try {
      const order = await createOrder({
        customerName,
        customerEmail,
        shippingAddress,
        city,
        postalCode,
        shippingMethod,
        items: items.map((item) => ({
          productId: item.productId,
          name: item.name,
          category: item.category,
          size: item.size,
          color: item.color,
          price: item.price,
          quantity: item.quantity,
        })),
      });
      setCreatedOrder(order);
      onOrderCreated(order);
      onAnnounce(`Pedido ${order.orderId} confirmado con estado reservado.`);
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'No se pudo crear el pedido. Inténtalo de nuevo.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!createdOrder) return;
    try {
      await navigator.clipboard.writeText(createdOrder.orderId);
      setCopiedCode(true);
      onAnnounce(`Código ${createdOrder.orderId} copiado.`);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      onAnnounce('Selecciona y copia el código manualmente.');
    }
  };

  if (createdOrder) {
    return (
      <section className="container page-section" aria-labelledby="confirmation-title">
        <div className="panel-card confirmation-card">
          <span className="status-pill status-reservado">Estado: Reservado</span>
          <h1 id="confirmation-title" className="page-heading" style={{ marginTop: '0.75rem' }}>
            Pedido creado correctamente
          </h1>
          <p className="page-intro" style={{ marginBottom: '0.75rem' }}>
            Guarda este código para consultar el estado del envío en cualquier momento.
          </p>

          <div className="order-code-box">
            <span className="order-code-value tabular">{createdOrder.orderId}</span>
            <button type="button" className="btn btn-secondary" onClick={handleCopyCode}>
              {copiedCode ? 'Código copiado' : 'Copiar código'}
            </button>
          </div>

          <div className="detail-grid">
            <div className="detail-block">
              <h3>Fecha</h3>
              <p className="tabular">{formatDateTime(createdOrder.createdAt)}</p>
            </div>
            <div className="detail-block">
              <h3>Destinatario</h3>
              <p>{createdOrder.customerName}</p>
              <p>{createdOrder.customerEmail}</p>
            </div>
            <div className="detail-block">
              <h3>Dirección de envío</h3>
              <p>
                {createdOrder.shippingAddress}, {createdOrder.postalCode} {createdOrder.city}
              </p>
            </div>
          </div>

          <ul className="summary-items">
            {createdOrder.items.map((item) => (
              <li
                key={`${item.productId}-${item.size}-${item.color.name}`}
                className="summary-item"
              >
                <div>
                  <strong>{item.name}</strong>
                  <span className="summary-item-sub">
                    {item.quantity} × Talla {item.size} / {item.color.name}
                  </span>
                </div>
                <span className="tabular" style={{ fontWeight: 600 }}>
                  {formatPrice(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="totals-list" style={{ marginBottom: '1.5rem' }}>
            <div className="totals-row">
              <dt>Subtotal</dt>
              <dd className="tabular" style={{ margin: 0 }}>
                {formatPrice(createdOrder.subtotal)}
              </dd>
            </div>
            <div className="totals-row">
              <dt>
                Envío ({createdOrder.shippingMethod === 'express' ? 'Exprés' : 'Estándar'})
              </dt>
              <dd className="tabular" style={{ margin: 0 }}>
                {createdOrder.shippingCost === 0
                  ? 'Gratis'
                  : formatPrice(createdOrder.shippingCost)}
              </dd>
            </div>
            <div className="totals-row total-strong">
              <dt>Total</dt>
              <dd className="tabular" style={{ margin: 0 }}>
                {formatPrice(createdOrder.total)}
              </dd>
            </div>
          </dl>

          <div className="hero-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onNavigateTracking(createdOrder.orderId)}
            >
              Seguir mi pedido
            </button>
            <button type="button" className="btn btn-secondary" onClick={onNavigateCatalog}>
              Seguir comprando
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="container page-section" aria-labelledby="checkout-empty-title">
        <div className="empty-state">
          <h1 id="checkout-empty-title">No hay artículos para tramitar</h1>
          <p>
            Añade al menos una prenda deportiva al carrito antes de completar el pedido.
          </p>
          <button type="button" className="btn btn-primary" onClick={onNavigateCatalog}>
            Volver a la tienda
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="container page-section" aria-labelledby="checkout-heading">
      <h1 id="checkout-heading" className="page-heading">
        Tramitar pedido
      </h1>
      <p className="page-intro">
        Introduce los datos de entrega. Al confirmar se genera un código único de seguimiento en estado reservado.
      </p>

      <div className="two-col-layout">
        <div className="panel-card">
          <h2 className="panel-title">Datos de envío</h2>

          <form
            ref={formRef}
            className="checkout-form"
            onSubmit={handleSubmit}
            noValidate
          >
            {submitError && (
              <div className="form-alert" role="alert">
                {submitError}
              </div>
            )}

            <div className="field">
              <label htmlFor="customer-name">Nombre completo</label>
              <span id="customer-name-hint" className="hint">
                Tal como figura en el timbre o buzón.
              </span>
              <input
                id="customer-name"
                name="customerName"
                type="text"
                className="text-input"
                autoComplete="name"
                required
                minLength={2}
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                aria-describedby="customer-name-hint"
                data-error="customer-name-error"
              />
              <div id="customer-name-error" className="error-msg">
                <span role="img" aria-label="Error">!</span> Introduce tu nombre completo (mínimo 2 caracteres).
              </div>
            </div>

            <div className="field">
              <label htmlFor="customer-email">Correo electrónico</label>
              <span id="customer-email-hint" className="hint">
                Formato: nombre@ejemplo.com
              </span>
              <input
                id="customer-email"
                name="customerEmail"
                type="email"
                className="text-input"
                autoComplete="email"
                required
                value={customerEmail}
                onChange={(event) => setCustomerEmail(event.target.value)}
                aria-describedby="customer-email-hint"
                data-error="customer-email-error"
              />
              <div id="customer-email-error" className="error-msg">
                <span role="img" aria-label="Error">!</span> Introduce un correo electrónico válido (ejemplo@dominio.com).
              </div>
            </div>

            <div className="field">
              <label htmlFor="shipping-address">Dirección de entrega</label>
              <span id="shipping-address-hint" className="hint">
                Calle, número, portal, piso y puerta.
              </span>
              <textarea
                id="shipping-address"
                name="shippingAddress"
                className="textarea-input"
                autoComplete="street-address"
                required
                minLength={5}
                value={shippingAddress}
                onChange={(event) => setShippingAddress(event.target.value)}
                aria-describedby="shipping-address-hint"
                data-error="shipping-address-error"
              />
              <div id="shipping-address-error" className="error-msg">
                <span role="img" aria-label="Error">!</span> Introduce una dirección de entrega completa.
              </div>
            </div>

            <div className="field-row">
              <div className="field">
                <label htmlFor="shipping-city">Ciudad</label>
                <input
                  id="shipping-city"
                  name="city"
                  type="text"
                  className="text-input"
                  autoComplete="address-level2"
                  required
                  minLength={2}
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  data-error="shipping-city-error"
                />
                <div id="shipping-city-error" className="error-msg">
                  <span role="img" aria-label="Error">!</span> Indica la ciudad de entrega.
                </div>
              </div>

              <div className="field">
                <label htmlFor="shipping-postal">Código postal</label>
                <span id="shipping-postal-hint" className="hint">
                  5 dígitos (ej. 28009)
                </span>
                <input
                  id="shipping-postal"
                  name="postalCode"
                  type="text"
                  inputMode="numeric"
                  className="text-input tabular"
                  autoComplete="postal-code"
                  pattern="[0-9]{5}"
                  required
                  maxLength={5}
                  value={postalCode}
                  onChange={(event) => setPostalCode(event.target.value)}
                  aria-describedby="shipping-postal-hint"
                  data-error="shipping-postal-error"
                />
                <div id="shipping-postal-error" className="error-msg">
                  <span role="img" aria-label="Error">!</span> Introduce un código postal de 5 dígitos.
                </div>
              </div>
            </div>

            <fieldset className="shipping-fieldset">
              <legend>Método de envío</legend>
              <div className="shipping-choices">
                <label className="choice-card">
                  <input
                    type="radio"
                    name="shippingMethod"
                    value="standard"
                    checked={shippingMethod === 'standard'}
                    onChange={() => setShippingMethod('standard')}
                  />
                  <span>
                    <span className="choice-card-title">
                      Estándar ({standardCost === 0 ? 'Gratis' : formatPrice(STANDARD_SHIPPING_COST)})
                    </span>
                    <span className="choice-card-meta">
                      Entrega en 3 a 5 días laborables. Gratis desde 70 €.
                    </span>
                  </span>
                </label>

                <label className="choice-card">
                  <input
                    type="radio"
                    name="shippingMethod"
                    value="express"
                    checked={shippingMethod === 'express'}
                    onChange={() => setShippingMethod('express')}
                  />
                  <span>
                    <span className="choice-card-title">
                      Exprés ({formatPrice(EXPRESS_SHIPPING_COST)})
                    </span>
                    <span className="choice-card-meta">
                      Entrega en 24 a 48 horas laborables.
                    </span>
                  </span>
                </label>
              </div>
            </fieldset>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Registrando pedido...' : 'Confirmar pedido'}
            </button>
          </form>
        </div>

        <aside className="panel-card" aria-labelledby="order-summary-heading">
          <h2 id="order-summary-heading" className="panel-title">
            Resumen del pedido
          </h2>
          <ul className="summary-items">
            {items.map((item) => (
              <li key={item.key} className="summary-item">
                <div>
                  <strong>{item.name}</strong>
                  <span className="summary-item-sub">
                    {item.quantity} × Talla {item.size} / {item.color.name}
                  </span>
                </div>
                <span className="tabular" style={{ fontWeight: 600 }}>
                  {formatPrice(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="totals-list">
            <div className="totals-row">
              <dt>Subtotal</dt>
              <dd className="tabular" style={{ margin: 0 }}>
                {formatPrice(subtotal)}
              </dd>
            </div>
            <div className="totals-row">
              <dt>Envío ({shippingMethod === 'express' ? 'Exprés' : 'Estándar'})</dt>
              <dd className="tabular" style={{ margin: 0 }}>
                {shippingCost === 0 ? 'Gratis' : formatPrice(shippingCost)}
              </dd>
            </div>
            <div className="totals-row total-strong">
              <dt>Total a pagar</dt>
              <dd className="tabular" style={{ margin: 0 }}>
                {formatPrice(total)}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </section>
  );
}
