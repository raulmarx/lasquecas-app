import { getSupabaseBrowserClient } from "./supabase";
import { PaymentMethod, DeliveryType } from "@/types/db";

export const configService = {
  async getPaymentMethods(onlyActive = true) {
    const supabase = getSupabaseBrowserClient();
    let query = supabase.from("payment_methods").select("*").order("name");
    
    if (onlyActive) {
      query = query.eq("active", true);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    return data as PaymentMethod[];
  },

  async getDeliveryTypes(onlyActive = true) {
    const supabase = getSupabaseBrowserClient();
    let query = supabase.from("delivery_types").select("*").order("name");
    
    if (onlyActive) {
      query = query.eq("active", true);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    return data as DeliveryType[];
  },
  
  // Métodos de Admin (exigem policies de admin, mas o front apenas chama)
  async togglePaymentMethod(id: string, active: boolean) {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase
      .from("payment_methods")
      .update({ active })
      .eq("id", id);
      
    if (error) throw error;
  },

  async toggleDeliveryType(id: string, active: boolean) {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase
      .from("delivery_types")
      .update({ active })
      .eq("id", id);
      
    if (error) throw error;
  },

  async createPaymentMethod(name: string) {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("payment_methods")
      .insert({ name })
      .select()
      .single();
      
    if (error) throw error;
    return data as PaymentMethod;
  },

  async updateDeliveryTypeFee(id: string, fee: number) {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase
      .from("delivery_types")
      .update({ fee })
      .eq("id", id);
      
    if (error) throw error;
  }
};
