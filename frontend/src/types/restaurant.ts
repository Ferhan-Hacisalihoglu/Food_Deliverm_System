export interface RestaurantLocation {
  type: 'Point';
  coordinates: [number, number];
  formattedAddress?: string;
}

export interface Restaurant {
  _id: string;
  name: string;
  description?: string;
  image: string;
  ownerId: string;
  phone: number;
  isBanned: boolean;
  autoLocation: RestaurantLocation;
  isOpen: boolean;
}

export interface MenuItem {
  _id: string;
  restaurantId: string;
  name: string;
  description?: string;
  price: number;
  image: string;
  isAvailable: boolean;
}
