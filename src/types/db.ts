export type UserRole = "cliente" | "vendedor" | "admin";

export type Profile = {
  id: string;
  name: string | null;
  role: UserRole;
  created_at?: string;
  updated_at?: string;
};

export type Customer = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  user_id: string | null;
  created_at: string;
  updated_at: string;
};

export type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  active: boolean;
  created_at?: string;
  updated_at?: string;
};

export type OrderStatus = "novo" | "preparando" | "pronto" | "entregue" | "cancelado";

export type PaymentMethod = {
  id: string;
  name: string;
  active: boolean;
  created_at: string;
};

export type DeliveryType = {
  id: string;
  name: "retirada" | "delivery" | "mesa";
  label: string;
  fee: number;
  active: boolean;
  created_at: string;
};

export type Order = {
  id: string;
  user_id: string | null;
  customer_id: string | null;
  delivery_type_id: string | null;
  payment_method_id: string | null;
  delivery_address: string | null;
  table_number: number | null;
  customer_name: string | null;
  status: OrderStatus;
  total: number;
  created_at: string;
  updated_at: string;
  
  // Relações (opcionais na tipagem pura, mas úteis no join)
  delivery_type?: DeliveryType;
  payment_method?: PaymentMethod;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  price: number;
  created_at?: string;
};

export type OrderWithItems = Order & {
  items: (OrderItem & { product: Product })[];
  customer?: Customer;
};
