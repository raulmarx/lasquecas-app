import { getSupabaseBrowserClient } from "./supabase";
import { Customer } from "@/types/db";

export const customerService = {
  async search(query: string) {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .or(`name.ilike.%${query}%,phone.ilike.%${query}%`)
      .limit(10);

    if (error) throw error;
    return data as Customer[];
  },

  async create(customer: Pick<Customer, "name" | "phone" | "address">) {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("customers")
      .insert(customer)
      .select()
      .single();

    if (error) throw error;
    return data as Customer;
  },

  async getByUserId(userId: string) {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (error && error.code !== "PGRST116") throw error; // Ignora erro de não encontrado
    return data as Customer | null;
  },
  
  async getById(id: string) {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
        .from("customers")
        .select("*")
        .eq("id", id)
        .single();
    
    if (error) throw error;
    return data as Customer;
  }
};
