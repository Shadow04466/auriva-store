export type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "Processing"
  | "Dispatched"
  | "Delivered"
  | "Cancelled"
  | "Returned";

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  sort_order: number;
}

export interface Product {
  id: number;
  slug: string;
  product_code: string;
  name: string;
  category_slug: string;
  collection_tag: string;
  suit_type: "2-Piece" | "3-Piece";
  season: string;
  color: string;
  price_pkr: number;
  discount_price_pkr: number | null;
  stock: number;
  description: string;
  shirt_fabric: string;
  shirt_dimensions: string;
  trouser_fabric: string;
  dupatta_fabric: string;
  embroidery_details: string;
  print_details: string;
  images: string[];
  is_new_arrival: boolean;
  is_best_seller: boolean;
  is_featured: boolean;
  created_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  product_code: string;
  price_pkr: number;
  quantity: number;
  image_url: string;
}

export interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  phone: string;
  email: string;
  city: string;
  area: string;
  address: string;
  postal_code: string;
  payment_method: string;
  subtotal_pkr: number;
  shipping_pkr: number;
  discount_pkr: number;
  total_pkr: number;
  coupon_code: string;
  status: OrderStatus;
  notes: string;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

export interface Coupon {
  id: number;
  code: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_order_pkr: number;
  active: boolean;
}

export interface Review {
  id: number;
  product_id: number;
  author_name: string;
  city: string;
  rating: number;
  comment: string;
  verified_purchase: boolean;
  created_at: string;
}

export interface FaqItem {
  id: number;
  question: string;
  answer: string;
  sort_order: number;
}

export interface StoreSettings {
  announcement_text: string;
  announcement_enabled: boolean;
  hero_title: string;
  hero_subtitle: string;
  campaign_title: string;
  whatsapp_number: string;
  default_shipping_pkr: number;
  free_shipping_threshold_pkr: number;
  city_shipping: Record<string, number>;
  payment_methods: string[];
  return_policy_text: string;
  shipping_policy_text: string;
  jazzcash_title: string;
  jazzcash_number: string;
  easypaisa_title: string;
  easypaisa_number: string;
  bank_name: string;
  bank_account_title: string;
  bank_account_number: string;
  payment_qr_url: string;
  cod_instructions: string;
  instagram_url: string;
  facebook_url: string;
  tiktok_url: string;
  store_theme: string;
}
