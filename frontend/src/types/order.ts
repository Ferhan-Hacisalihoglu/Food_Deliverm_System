import type { MenuItem, Restaurant } from './restaurant';

export interface CartItem {
  _id: string;
  userId: string;
  restaurantId: Restaurant;
  itemId: MenuItem;
  quantity: number;
}

export interface Address {
  _id: string;
  userId: string;
  mobile: number;
  formatAddress: string;
  location: {
    type: 'Point';
    coordinates: [number, number];
  };
}

export type OrderStatus =
  | 'placed'
  | 'accepted'
  | 'preparing'
  | 'ready_for_rider'
  | 'rider_assigned'
  | 'picked_up'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'pending' | 'paid' | 'failed';

export interface OrderItem {
  itemId: string;
  name: string;
  price: number;
  quantity: number;
  lineTotal: number;
}

export interface DeliveryAddress {
  formattedAddress: string;
  mobile: number;
  latitude: number;
  longitude: number;
}

export interface Order {
  _id: string;
  restaurantId: string;
  restaurantName: string;
  items: OrderItem[];
  subTotal: number;
  deliveryFee: number;
  totalAmount: number;
  distance: number;
  riderId: string | null;
  deliveryAddress: DeliveryAddress;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAt: string;
}

export interface RiderOrder {
  _id: string;
  restaurantId: string;
  restaurantName: string;
  items: OrderItem[];
  riderId: string | null;
  riderAmount: number;
  distance: number;
  deliveryAddress: DeliveryAddress;
  status: OrderStatus;
  createdAt: string;
  restaurantAddress: string | null;
  restaurantPhone: number | null;
  pickupDistanceKm: number | null;
}
