import { getSupabaseBrowserClient } from "./supabase";
import { Product } from "@/types/db";

export const productService = {
  async getAll(activeOnly = true) {
    const supabase = getSupabaseBrowserClient();
    let query = supabase
      .from("products")
      .select("*")
      .order("name");

    if (activeOnly) {
      query = query.eq("active", true);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data as Product[];
  },

  async search(term: string) {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .ilike("name", `%${term}%`)
      .eq("active", true)
      .order("name")
      .limit(20);

    if (error) throw error;
    return data as Product[];
  }
};
