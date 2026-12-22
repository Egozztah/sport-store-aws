export type ProductCategory = 'Running' | 'Gym' | 'Outdoor' | 'Accesorios';

export type ProductVisualType =
  | 'running-tee'
  | 'running-tights'
  | 'running-shoe'
  | 'gym-compression'
  | 'gym-shorts'
  | 'gym-hoodie'
  | 'outdoor-shell'
  | 'outdoor-pants'
  | 'outdoor-vest'
  | 'acc-duffel'
  | 'acc-belt'
  | 'acc-bottle';

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  price: number;
  description: string;
  specs: string;
  stock: number;
  sizes: string[];
  colors: ProductColor[];
  visualType: ProductVisualType;
  featured?: boolean;
}

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  category: ProductCategory;
  price: number;
  size: string;
  color: ProductColor;
  visualType: ProductVisualType;
  quantity: number;
  maxStock: number;
}

export type OrderStatus =
  | 'RESERVADO'
  | 'PREPARANDO'
  | 'ENVIADO'
  | 'ENTREGADO'
  | 'CANCELADO';

export type ShippingMethod = 'standard' | 'express';

export interface OrderItem {
  productId: string;
  name: string;
  category: ProductCategory;
  size: string;
  color: ProductColor;
  price: number;
  quantity: number;
}

export interface OrderHistoryEntry {
  status: OrderStatus;
  timestamp: string;
  note: string;
}

export interface Order {
  orderId: string;
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  city: string;
  postalCode: string;
  shippingMethod: ShippingMethod;
  items: OrderItem[];
  subtotal: number;
  shippingCost: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  history: OrderHistoryEntry[];
}

export interface CreateOrderInput {
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  city: string;
  postalCode: string;
  shippingMethod: ShippingMethod;
  items: OrderItem[];
}
