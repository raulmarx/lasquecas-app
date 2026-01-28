
import { getSupabaseBrowserClient } from "./supabase";
import { Order, OrderItem, OrderStatus } from "@/types/db";

export type OrderWithDetails = Order & {
  delivery_type?: {
    id: string;
    name: string;
    label: string;
  };
  payment_method?: {
    id: string;
    name: string;
  };
};

export type OrderItemWithProduct = OrderItem & {
  product?: {
    name: string;
    image_url?: string | null;
  } | null;
};

export const ordersService = {
  async getAll(status?: OrderStatus | "todos") {
    const supabase = getSupabaseBrowserClient();

    let query = supabase
      .from("orders")
      .select(`
        *,
        delivery_type:delivery_types(id, name, label),
        payment_method:payment_methods(id, name)
      `)
      .order("created_at", { ascending: false })
      .limit(100);

    if (status && status !== "todos") {
      query = query.eq("status", status);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error fetching orders:", error);
      throw error;
    }

    return data as OrderWithDetails[];
  },

  async getById(id: string) {
    const supabase = getSupabaseBrowserClient();

    const { data, error } = await supabase
      .from("orders")
      .select(`
        *,
        delivery_type:delivery_types(id, name, label),
        payment_method:payment_methods(id, name)
      `)
      .eq("id", id)
      .single();

    if (error) throw error;
    return data as OrderWithDetails;
  },

  async getItems(orderId: string) {
    const supabase = getSupabaseBrowserClient();

    const { data, error } = await supabase
      .from("order_items")
      .select(`
        *,
        product:products(name, image_url)
      `)
      .eq("order_id", orderId);

    if (error) throw error;
    return data as OrderItemWithProduct[];
  },

  async updateStatus(orderId: string, status: OrderStatus) {
    const supabase = getSupabaseBrowserClient();

    const { error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", orderId);

    if (error) throw error;
  },
  
  getNextStatus(status: OrderStatus): OrderStatus {
    switch (status) {
      case "novo": return "preparando";
      case "preparando": return "pronto";
      case "pronto": return "entregue";
      default: return status;
    }
  }
};
