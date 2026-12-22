import { useEffect, useState } from 'react';
import {
  ORDER_STATUS_FLOW,
  ORDER_STATUS_LABELS,
  getNextOrderStatus,
  getOrderById,
  listOrders,
  updateOrderStatus,
} from '../services/ordersApi';
import type { Order, OrderStatus } from '../types/store';
import { formatDateTime, formatPrice, formatShortDate } from '../utils/format';

interface OrderTrackerViewProps {
  initialOrderId?: string;
  onSelectOrderId: (orderId: string) => void;
  onAnnounce: (message: string) => void;
}

function getStatusPillClass(status: OrderStatus): string {
  switch (status) {
    case 'RESERVADO':
      return 'status-pill status-reservado';
    case 'PREPARANDO':
      return 'status-pill status-preparando';
    case 'ENVIADO':
      return 'status-pill status-enviado';
    case 'ENTREGADO':
      return 'status-pill status-entregado';
    case 'CANCELADO':
      return 'status-pill status-cancelado';
  }
}

export function OrderTrackerView({
  initialOrderId,
  onSelectOrderId,
  onAnnounce,
}: OrderTrackerViewProps) {
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [searchInput, setSearchInput] = useState(initialOrderId ?? '');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      setIsLoading(true);
      setSearchError(null);
      try {
        const allOrders = await listOrders();
        if (!active) return;
        setRecentOrders(allOrders);

        if (initialOrderId) {
          setSearchInput(initialOrderId);
          const found = await getOrderById(initialOrderId);
          if (!active) return;
          if (found) {
            setSelectedOrder(found);
          } else {
            setSelectedOrder(null);
            setSearchError(
              `No se encontró ningún pedido con el código ${initialOrderId.toUpperCase()}.`,
            );
          }
        } else if (allOrders.length > 0) {
          setSelectedOrder(allOrders[0]);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [initialOrderId]);

  const handleSearch = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = searchInput.trim().toUpperCase();
    if (!code) {
      setSearchError('Introduce un código de pedido, por ejemplo ORD-2026-1042.');
      return;
    }

    setSearchError(null);
    const found = await getOrderById(code);
    if (!found) {
      setSelectedOrder(null);
      setSearchError(
        `No se encontró ningún pedido con el código ${code}. Revisa el código o elige uno de la lista reciente.`,
      );
      return;
    }
    setSelectedOrder(found);
    onSelectOrderId(found.orderId);
  };

  const handlePickRecent = (order: Order) => {
    setSearchError(null);
    setSearchInput(order.orderId);
    setSelectedOrder(order);
    onSelectOrderId(order.orderId);
  };

  const handleUpdateStatus = async (nextStatus: OrderStatus) => {
    if (!selectedOrder) return;
    setIsUpdating(true);
    setSearchError(null);
    try {
      const updated = await updateOrderStatus(selectedOrder.orderId, nextStatus);
      setSelectedOrder(updated);
      setRecentOrders((prev) =>
        prev.map((order) => (order.orderId === updated.orderId ? updated : order)),
      );
      onAnnounce(
        `Pedido ${updated.orderId} actualizado a ${ORDER_STATUS_LABELS[updated.status]}.`,
      );
    } catch (error) {
      setSearchError(
        error instanceof Error
          ? error.message
          : 'No se pudo actualizar el estado del pedido.',
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const nextStatus = selectedOrder ? getNextOrderStatus(selectedOrder.status) : null;
  const activeStepIndex = selectedOrder
    ? ORDER_STATUS_FLOW.indexOf(selectedOrder.status)
    : -1;

  const getStepTimestamp = (status: OrderStatus): string | null => {
    if (!selectedOrder) return null;
    const entry = selectedOrder.history.find((item) => item.status === status);
    return entry ? formatDateTime(entry.timestamp) : null;
  };

  return (
    <section className="container page-section" aria-labelledby="tracker-heading">
      <h1 id="tracker-heading" className="page-heading">
        Seguimiento de pedidos
      </h1>
      <p className="page-intro">
        Busca tu código de pedido para ver la fase actual y el historial completo de cambios.
      </p>

      <div className="two-col-layout">
        <div className="panel-card">
          <h2 className="panel-title">Buscar pedido</h2>
          <form className="tracker-search-form" onSubmit={handleSearch} noValidate>
            <div className="field">
              <label htmlFor="order-search-input">Código de pedido</label>
              <span id="order-search-hint" className="hint">
                Formato: ORD-2026-XXXX
              </span>
              <input
                id="order-search-input"
                type="search"
                className="text-input tabular"
                placeholder="ORD-2026-1042"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                aria-describedby="order-search-hint"
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Buscar pedido
            </button>
          </form>

          {searchError && (
            <div className="form-alert" role="alert" style={{ marginBottom: '1rem' }}>
              {searchError}
            </div>
          )}

          {isLoading ? (
            <p className="section-subtitle">Cargando pedidos...</p>
          ) : selectedOrder ? (
            <div>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                }}
              >
                <div>
                  <h3
                    className="panel-title tabular"
                    style={{ marginBottom: '0.15rem' }}
                  >
                    {selectedOrder.orderId}
                  </h3>
                  <p className="section-subtitle">
                    Creado el {formatDateTime(selectedOrder.createdAt)}
                  </p>
                </div>
                <span className={getStatusPillClass(selectedOrder.status)}>
                  {ORDER_STATUS_LABELS[selectedOrder.status]}
                </span>
              </div>

              {selectedOrder.status === 'CANCELADO' ? (
                <div className="cancelled-banner" role="status">
                  Este pedido está cancelado. No se realizarán más envíos asociados a este código.
                </div>
              ) : (
                <ol className="timeline" aria-label="Progreso del pedido">
                  {ORDER_STATUS_FLOW.map((step, index) => {
                    const state =
                      selectedOrder.status === 'ENTREGADO' || index < activeStepIndex
                        ? 'done'
                        : index === activeStepIndex
                          ? 'current'
                          : 'pending';
                    const stepTime = getStepTimestamp(step);

                    return (
                      <li
                        key={step}
                        className="timeline-step"
                        data-state={state}
                        aria-current={state === 'current' ? 'step' : undefined}
                      >
                        <span className="timeline-step-index tabular">
                          {index + 1} / 4
                        </span>
                        <span className="timeline-step-label">
                          {ORDER_STATUS_LABELS[step]}
                        </span>
                        <span className="timeline-step-time tabular">
                          {stepTime ?? 'Pendiente'}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}

              <div className="detail-grid">
                <div className="detail-block">
                  <h3>Cliente</h3>
                  <p>{selectedOrder.customerName}</p>
                  <p>{selectedOrder.customerEmail}</p>
                </div>
                <div className="detail-block">
                  <h3>Entrega</h3>
                  <p>{selectedOrder.shippingAddress}</p>
                  <p>
                    {selectedOrder.postalCode} {selectedOrder.city}
                  </p>
                </div>
                <div className="detail-block">
                  <h3>Total</h3>
                  <p className="tabular" style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                    {formatPrice(selectedOrder.total)}
                  </p>
                  <p>
                    Envío {selectedOrder.shippingMethod === 'express' ? 'exprés' : 'estándar'}
                  </p>
                </div>
              </div>

              <h3 style={{ margin: '0 0 0.65rem', fontSize: '1rem' }}>
                Prendas incluidas
              </h3>
              <ul className="summary-items">
                {selectedOrder.items.map((item) => (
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

              <h3 style={{ margin: '1.25rem 0 0.65rem', fontSize: '1rem' }}>
                Historial de estado
              </h3>
              <ol className="history-list">
                {selectedOrder.history.map((entry, idx) => (
                  <li key={`${entry.status}-${idx}`} className="history-item">
                    <div className="history-item-head">
                      <strong>{ORDER_STATUS_LABELS[entry.status]}</strong>
                      <span className="tabular" style={{ color: 'var(--ink-secondary)' }}>
                        {formatDateTime(entry.timestamp)}
                      </span>
                    </div>
                    <p>{entry.note}</p>
                  </li>
                ))}
              </ol>

              <aside
                className="demo-admin-panel"
                aria-labelledby="demo-admin-heading"
              >
                <h3 id="demo-admin-heading">Panel demo de administración</h3>
                <p>
                  Solo para pruebas en cliente mientras no esté conectado el backend de AWS. Permite simular cambios reales de estado.
                </p>
                <div className="demo-admin-actions">
                  {nextStatus && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={isUpdating}
                      onClick={() => handleUpdateStatus(nextStatus)}
                    >
                      Avanzar a {ORDER_STATUS_LABELS[nextStatus]}
                    </button>
                  )}
                  {selectedOrder.status !== 'ENTREGADO' &&
                    selectedOrder.status !== 'CANCELADO' && (
                      <button
                        type="button"
                        className="btn btn-danger"
                        disabled={isUpdating}
                        onClick={() => handleUpdateStatus('CANCELADO')}
                      >
                        Cancelar pedido
                      </button>
                    )}
                  {(selectedOrder.status === 'ENTREGADO' ||
                    selectedOrder.status === 'CANCELADO') && (
                    <span className="section-subtitle">
                      Este pedido ha alcanzado su estado final.
                    </span>
                  )}
                </div>
              </aside>
            </div>
          ) : (
            <div className="empty-state">
              <h3>Selecciona un pedido</h3>
              <p>
                Introduce un código arriba o elige uno de los pedidos recientes de la derecha.
              </p>
            </div>
          )}
        </div>

        <aside className="panel-card" aria-labelledby="recent-orders-heading">
          <h2 id="recent-orders-heading" className="panel-title">
            Pedidos recientes
          </h2>
          {recentOrders.length === 0 ? (
            <p className="section-subtitle">Todavía no hay pedidos registrados.</p>
          ) : (
            <ul className="recent-orders-list">
              {recentOrders.map((order) => (
                <li key={order.orderId}>
                  <button
                    type="button"
                    className="recent-order-btn"
                    aria-pressed={selectedOrder?.orderId === order.orderId}
                    onClick={() => handlePickRecent(order)}
                  >
                    <span>
                      <span className="recent-order-code tabular">{order.orderId}</span>
                      <span className="recent-order-meta tabular">
                        {formatShortDate(order.createdAt)} / {formatPrice(order.total)}
                      </span>
                    </span>
                    <span className={getStatusPillClass(order.status)}>
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </section>
  );
}
