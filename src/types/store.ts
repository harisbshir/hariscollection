export type PageRoute =
  | 'home'
  | 'jackets'
  | 'shirts'
  | 'pants'
  | 'boots'
  | 'men'
  | 'women'
  | 'product'
  | 'profile';

export type Department = 'Men' | 'Women';

export type Category = 'Jackets' | 'Shirts' | 'Pants' | 'Boots';

export type CategoryFilter = 'All' | Category;

export interface GarmentImageConfig {
  src: string;
  mode: 'contain' | 'zoom';
  scale?: number;
  origin?: string;
  filter?: string;
}

export interface ProductColorVariant {
  name: string;
  hex: string;
  src?: string;
  hoverSrc?: string;
  filter?: string;
}

export interface Product {
  id: string;
  title: string;
  department: Department;
  category: Category;
  price: number;
  colorName: string;
  colorHex: string;
  colorOptions: string[];
  colorVariants: ProductColorVariant[];
  material: string;
  fitNotes?: string;
  careInstructions?: string;
  description: string;
  sizes: string[];
  primaryView: GarmentImageConfig;
  hoverView: GarmentImageConfig;
  isBestSeller?: boolean;
}

export interface CartItem {
  product: Product;
  size: string;
  selectedColor?: string;
  quantity: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  phone?: string;
  shippingAddress?: string;
  city?: string;
  postalCode?: string;
  preferredDepartment: 'All' | 'Men' | 'Women';
  role: 'customer';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderItem {
  productId: string;
  title: string;
  size: string;
  color: string;
  price: number;
  quantity: number;
  image: string;
}

export interface OrderRecord {
  orderId: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  status: 'processing' | 'shipped' | 'delivered' | 'cancelled';
  createdAt?: { seconds: number; nanoseconds: number } | Date | null;
  updatedAt?: unknown;
}
