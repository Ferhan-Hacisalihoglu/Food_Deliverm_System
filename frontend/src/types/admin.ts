export interface ComplaintProfile {
  userId: string;
  email: string;
  isBanned: boolean;
}

export interface Complaint {
  _id: string;
  title: string;
  description: string;
  orderId: string;
  restaurantName?: string;
  isArchived: boolean;
  createdAt: string;
  customer: ComplaintProfile | null;
  seller: ComplaintProfile | null;
  rider: ComplaintProfile | null;
}

export interface AdminUser {
  id: string;
  email: string;
  role: string | null;
  roleName: string | null;
  isBanned: boolean;
  createdAt: string;
}
