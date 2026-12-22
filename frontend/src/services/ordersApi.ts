import { PRODUCTS } from '../data/products';
import type {
  CreateOrderInput,
  Order,
  OrderStatus,
  Product,
  ShippingMethod,
} from '../types/store';

export const FREE_SHIPPING_THRESHOLD = 70;
export const STANDARD_SHIPPING_COST = 4.95;
export const EXPRESS_SHIPPING_COST = 7.95;

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  'RESERVADO',
  'PREPARANDO',
  'ENVIADO',
  'ENTREGADO',
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  RESERVADO: 'Reservado',
  PREPARANDO: 'Preparando',
  ENVIADO: 'Enviado',
  ENTREGADO: 'Entregado',
  CANCELADO: 'Cancelado',
};

const DEFAULT_STATUS_NOTES: Record<OrderStatus, string> = {
  RESERVADO: 'Pedido registrado y stock apartado en almacén.',
  PREPARANDO: 'Prendas verificadas y empaquetándose para salida.',
  ENVIADO: 'Paquete recogido por el transportista.',
  ENTREGADO: 'Entrega confirmada en la dirección indicada.',
  CANCELADO: 'Pedido cancelado desde el panel de gestión.',
};

const STORAGE_KEY = 'gymtitan_orders_v1';

export function getNextOrderStatus(status: OrderStatus): OrderStatus | null {
  if (status === 'CANCELADO' || status === 'ENTREGADO') {
    return null;
  }
  const index = ORDER_STATUS_FLOW.indexOf(status);
  if (index === -1 || index >= ORDER_STATUS_FLOW.length - 1) {
    return null;
  }
  return ORDER_STATUS_FLOW[index + 1];
}

export function calculateShippingCost(
  subtotal: number,
  shippingMethod: ShippingMethod,
): number {
  if (shippingMethod === 'express') {
    return EXPRESS_SHIPPING_COST;
  }
  if (subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD) {
    return 0;
  }
  return STANDARD_SHIPPING_COST;
}

export function isRemoteApiEnabled(): boolean {
  return Boolean(import.meta.env.VITE_API_URL?.trim());
}

function getApiBaseUrl(): string {
  return (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let message = `Error ${response.status} al comunicarse con la API.`;
    try {
      const payload = (await response.json()) as { message?: string };
      if (payload.message) message = payload.message;
    } catch {
      // Keep default HTTP message
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

function buildSeedOrders(): Order[] {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600_000).toISOString();

  return [
    {
      orderId: 'ORD-2026-1088',
      customerName: 'Lucía Fernández',
      customerEmail: 'lucia.fernandez@ejemplo.es',
      shippingAddress: 'Calle de Alcalá 148, 3º B',
      city: 'Madrid',
      postalCode: '28009',
      shippingMethod: 'standard',
      items: [
        {
          productId: 'gym-titan-core',
          name: 'Camiseta Compresión Titan Core',
          category: 'Gym',
          size: 'S',
          color: { name: 'Azul acero', hex: '#2C5282' },
          price: 39.5,
          quantity: 1,
        },
        {
          productId: 'acc-thermal-bottle',
          name: 'Botella Térmica Acero 750ml',
          category: 'Accesorios',
          size: 'Talla única',
          color: { name: 'Azul pista', hex: '#0F4C81' },
          price: 24.5,
          quantity: 1,
        },
      ],
      subtotal: 64.0,
      shippingCost: 4.95,
      total: 68.95,
      status: 'RESERVADO',
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(2),
      history: [
        {
          status: 'RESERVADO',
          timestamp: hoursAgo(2),
          note: DEFAULT_STATUS_NOTES.RESERVADO,
        },
      ],
    },
    {
      orderId: 'ORD-2026-1042',
      customerName: 'Marcos Ruiz',
      customerEmail: 'marcos.ruiz@ejemplo.es',
      shippingAddress: 'Avenida de la Constitución 24, 1º A',
      city: 'Sevilla',
      postalCode: '41004',
      shippingMethod: 'express',
      items: [
        {
          productId: 'run-stride-carbon',
          name: 'Zapatillas Stride Carbon V2',
          category: 'Running',
          size: '43',
          color: { name: 'Cobalto', hex: '#1D5B94' },
          price: 139.0,
          quantity: 1,
        },
      ],
      subtotal: 139.0,
      shippingCost: 7.95,
      total: 146.95,
      status: 'ENVIADO',
      createdAt: hoursAgo(38),
      updatedAt: hoursAgo(6),
      history: [
        {
          status: 'RESERVADO',
          timestamp: hoursAgo(38),
          note: DEFAULT_STATUS_NOTES.RESERVADO,
        },
        {
          status: 'PREPARANDO',
          timestamp: hoursAgo(26),
          note: DEFAULT_STATUS_NOTES.PREPARANDO,
        },
        {
          status: 'ENVIADO',
          timestamp: hoursAgo(6),
          note: 'Salida desde centro logístico Madrid Sur. Seguimiento en ruta.',
        },
      ],
    },
  ];
}

function readLocalOrders(): Order[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = buildSeedOrders();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed as Order[];
  } catch {
    return buildSeedOrders();
  }
}

function writeLocalOrders(orders: Order[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

function generateOrderId(existingOrders: Order[]): string {
  const existingIds = new Set(existingOrders.map((order) => order.orderId));
  let candidate = '';
  let attempts = 0;

  do {
    const numeric = Math.floor(1100 + Math.random() * 8899);
    candidate = `ORD-2026-${numeric}`;
    attempts += 1;
  } while (existingIds.has(candidate) && attempts < 20);

  return candidate;
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export async function getProducts(): Promise<Product[]> {
  if (isRemoteApiEnabled()) {
    return fetchJson<Product[]>('/products');
  }
  return PRODUCTS;
}

export async function listOrders(): Promise<Order[]> {
  if (isRemoteApiEnabled()) {
    return fetchJson<Order[]>('/orders');
  }
  return [...readLocalOrders()].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export async function getOrderById(orderId: string): Promise<Order | null> {
  const normalized = orderId.trim().toUpperCase();
  if (!normalized) return null;

  if (isRemoteApiEnabled()) {
    try {
      return await fetchJson<Order>(`/orders/${encodeURIComponent(normalized)}`);
    } catch {
      return null;
    }
  }

  const orders = readLocalOrders();
  return orders.find((order) => order.orderId.toUpperCase() === normalized) ?? null;
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  if (input.items.length === 0) {
    throw new Error('Añade al menos un producto antes de confirmar el pedido.');
  }

  if (isRemoteApiEnabled()) {
    return fetchJson<Order>('/orders', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  const orders = readLocalOrders();
  const subtotal = roundCurrency(
    input.items.reduce((sum, item) => sum + item.price * item.quantity, 0),
  );
  const shippingCost = roundCurrency(
    calculateShippingCost(subtotal, input.shippingMethod),
  );
  const total = roundCurrency(subtotal + shippingCost);
  const now = new Date().toISOString();

  const newOrder: Order = {
    orderId: generateOrderId(orders),
    customerName: input.customerName.trim(),
    customerEmail: input.customerEmail.trim(),
    shippingAddress: input.shippingAddress.trim(),
    city: input.city.trim(),
    postalCode: input.postalCode.trim(),
    shippingMethod: input.shippingMethod,
    items: input.items,
    subtotal,
    shippingCost,
    total,
    status: 'RESERVADO',
    createdAt: now,
    updatedAt: now,
    history: [
      {
        status: 'RESERVADO',
        timestamp: now,
        note: DEFAULT_STATUS_NOTES.RESERVADO,
      },
    ],
  };

  writeLocalOrders([newOrder, ...orders]);
  return newOrder;
}

export async function updateOrderStatus(
  orderId: string,
  nextStatus: OrderStatus,
  note?: string,
): Promise<Order> {
  const normalized = orderId.trim().toUpperCase();

  if (isRemoteApiEnabled()) {
    return fetchJson<Order>(`/orders/${encodeURIComponent(normalized)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus, note }),
    });
  }

  const orders = readLocalOrders();
  const index = orders.findIndex(
    (order) => order.orderId.toUpperCase() === normalized,
  );

  if (index === -1) {
    throw new Error(`No se encontró ningún pedido con el código ${normalized}.`);
  }

  const current = orders[index];
  if (current.status === nextStatus) {
    return current;
  }

  const now = new Date().toISOString();
  const updated: Order = {
    ...current,
    status: nextStatus,
    updatedAt: now,
    history: [
      ...current.history,
      {
        status: nextStatus,
        timestamp: now,
        note: note?.trim() || DEFAULT_STATUS_NOTES[nextStatus],
      },
    ],
  };

  const nextOrders = [...orders];
  nextOrders[index] = updated;
  writeLocalOrders(nextOrders);
  return updated;
}
