"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Minus, Trash2, ShoppingBag, CreditCard, Bike, User } from "lucide-react";

import { ClientSelector } from "@/components/seller/ClientSelector";
import { ProductSelector } from "@/components/seller/ProductSelector";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { formatCurrency } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/services/supabase";
import { configService } from "@/services/config";
import { Customer, Product, PaymentMethod, DeliveryType } from "@/types/db";

type CartItem = {
  product: Product;
  quantity: number;
};

export default function NewOrderPage() {
  const router = useRouter();
  
  // Estados do Pedido
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [items, setItems] = useState<CartItem[]>([]);
  const [selectedDelivery, setSelectedDelivery] = useState<string>("");
  const [selectedPayment, setSelectedPayment] = useState<string>("");
  const [tableNumber, setTableNumber] = useState("");
  const [observation, setObservation] = useState("");
  
  // Dados de Configuração
  const [deliveryTypes, setDeliveryTypes] = useState<DeliveryType[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [loadingConfig, setLoadingConfig] = useState(true);

  // Carregar configurações
  useEffect(() => {
    async function loadConfig() {
      try {
        const [dTypes, pMethods] = await Promise.all([
          configService.getDeliveryTypes(true),
          configService.getPaymentMethods(true)
        ]);
        setDeliveryTypes(dTypes);
        setPaymentMethods(pMethods);
      } catch (error) {
        console.error("Erro ao carregar configurações:", error);
        toast.error("Erro ao carregar opções de pagamento/entrega");
      } finally {
        setLoadingConfig(false);
      }
    }
    loadConfig();
  }, []);

  const totalProducts = items.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  
  const selectedDeliveryType = deliveryTypes.find(d => d.id === selectedDelivery);
  const deliveryFee = selectedDeliveryType?.fee || 0;
  const finalTotal = totalProducts + deliveryFee;

  // Handlers de Carrinho
  const handleAddProduct = (product: Product) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    toast.success(`${product.name} adicionado!`);
  };

  const updateQuantity = (productId: string, delta: number) => {
    setItems((prev) => {
      return prev.map((item) => {
        if (item.product.id === productId) {
          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : item;
        }
        return item;
      });
    });
  };

  const removeItem = (productId: string) => {
    setItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  // Finalizar Pedido
  const handleFinishOrder = async () => {
    if (!customer) return toast.error("Selecione um cliente");
    if (items.length === 0) return toast.error("Adicione produtos ao pedido");
    if (!selectedDelivery) return toast.error("Selecione o tipo de entrega");
    if (!selectedPayment) return toast.error("Selecione a forma de pagamento");
    
    if (selectedDeliveryType?.name === 'mesa' && !tableNumber) {
      return toast.error("Informe o número da mesa");
    }

    setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      
      // 1. Criar Pedido
      // Hack de compatibilidade: type legado
      const legacyType = selectedDeliveryType?.name === 'mesa' ? 'mesa' : 'retirada';

      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({
          customer_id: customer.id,
          status: "novo",
          total: finalTotal,
          delivery_type_id: selectedDelivery,
          payment_method_id: selectedPayment,
          table_number: selectedDeliveryType?.name === 'mesa' ? Number(tableNumber) : null,
          customer_name: customer.name,
          delivery_address: selectedDeliveryType?.name === 'delivery' ? customer.address : null,
          type: legacyType
        })
        .select()
        .single();

      if (orderError) throw orderError;

      // 2. Criar Itens
      const orderItems = items.map((item) => ({
        order_id: order.id,
        product_id: item.product.id,
        quantity: item.quantity,
        price: item.product.price,
      }));

      const { error: itemsError } = await supabase
        .from("order_items")
        .insert(orderItems);

      if (itemsError) throw itemsError;

      toast.success("Pedido realizado com sucesso!");
      router.push("/seller/orders");
    } catch (error) {
      console.error("Erro ao criar pedido:", error);
      toast.error("Erro ao criar pedido");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col md:grid md:grid-cols-12 gap-6 p-4 md:p-6 overflow-hidden">
      
      {/* Coluna da Esquerda: Cliente e Produtos */}
      <div className="md:col-span-7 flex flex-col gap-6 h-full min-h-0 overflow-y-auto pr-2">
        {/* 1. Identificação do Cliente */}
        <Card className="shrink-0">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <User className="h-5 w-5" />
              1. Identificação do Cliente
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ClientSelector selectedCustomer={customer} onSelect={setCustomer} />
          </CardContent>
        </Card>

        {/* 2. Seleção de Produtos */}
        <Card className="flex-1 flex flex-col min-h-[400px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <ShoppingBag className="h-5 w-5" />
              2. Seleção de Produtos
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 min-h-0 overflow-hidden">
            <ProductSelector onAddProduct={handleAddProduct} />
          </CardContent>
        </Card>
      </div>

      {/* Coluna da Direita: Checkout (Entrega, Pagamento, Resumo) */}
      <div className="md:col-span-5 flex flex-col h-full min-h-0 overflow-y-auto pl-1">
        <Card className="flex flex-col h-full">
          <CardHeader className="pb-3 border-b">
            <CardTitle className="text-lg">Resumo do Pedido</CardTitle>
          </CardHeader>
          
          <ScrollArea className="flex-1">
            <CardContent className="space-y-6 pt-6">
              
              {/* Lista de Itens */}
              <div className="space-y-4">
                <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Itens</h3>
                {items.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
                    Nenhum produto adicionado
                  </div>
                ) : (
                  <div className="space-y-3">
                    {items.map((item) => (
                      <div key={item.product.id} className="flex items-center justify-between gap-4 bg-muted/30 p-2 rounded-md">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{item.product.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {formatCurrency(item.product.price)} un.
                          </p>
                        </div>
                        
                        <div className="flex items-center gap-2 bg-background rounded-md border p-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => updateQuantity(item.product.id, -1)}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-4 text-center text-sm font-medium">
                            {item.quantity}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => updateQuantity(item.product.id, 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="font-medium w-20 text-right">
                            {formatCurrency(item.product.price * item.quantity)}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => removeItem(item.product.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Separator />

              {/* 3. Tipo de Entrega */}
              <div className="space-y-3">
                <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <Bike className="h-4 w-4" />
                  3. Tipo de Entrega
                </h3>
                <RadioGroup value={selectedDelivery} onValueChange={setSelectedDelivery}>
                  <div className="grid gap-2">
                    {deliveryTypes.map((type) => (
                      <div key={type.id} className="flex items-center space-x-2 border p-2 rounded-md hover:bg-muted/50 transition-colors">
                        <RadioGroupItem value={type.id} id={`seller-${type.id}`} />
                        <Label htmlFor={`seller-${type.id}`} className="flex-1 flex justify-between cursor-pointer">
                          <span>{type.label}</span>
                          {type.fee > 0 && (
                            <span className="font-medium text-muted-foreground">
                              + {formatCurrency(type.fee)}
                            </span>
                          )}
                        </Label>
                      </div>
                    ))}
                  </div>
                </RadioGroup>

                {/* Campo Mesa Condicional */}
                {selectedDeliveryType?.name === 'mesa' && (
                  <div className="pt-2 animate-in fade-in slide-in-from-top-2">
                    <Label htmlFor="table-number">Número da Mesa</Label>
                    <Input
                      id="table-number"
                      type="number"
                      placeholder="Ex: 12"
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      className="mt-1"
                      autoFocus
                    />
                  </div>
                )}
              </div>

              <Separator />

              {/* 4. Forma de Pagamento */}
              <div className="space-y-3">
                <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <CreditCard className="h-4 w-4" />
                  4. Forma de Pagamento
                </h3>
                <RadioGroup value={selectedPayment} onValueChange={setSelectedPayment}>
                  <div className="grid grid-cols-2 gap-2">
                    {paymentMethods.map((method) => (
                      <div key={method.id}>
                        <RadioGroupItem value={method.id} id={`seller-${method.id}`} className="peer sr-only" />
                        <Label
                          htmlFor={`seller-${method.id}`}
                          className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-2 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer text-center h-12 text-sm"
                        >
                          {method.name}
                        </Label>
                      </div>
                    ))}
                  </div>
                </RadioGroup>
              </div>

            </CardContent>
          </ScrollArea>

          <CardFooter className="flex-col gap-4 border-t pt-6 bg-muted/10">
            <div className="w-full space-y-2">
              <div className="flex justify-between text-sm">
                <span>Subtotal</span>
                <span>{formatCurrency(totalProducts)}</span>
              </div>
              {deliveryFee > 0 && (
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Taxa de Entrega</span>
                  <span>{formatCurrency(deliveryFee)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-xl pt-2 border-t">
                <span>Total</span>
                <span>{formatCurrency(finalTotal)}</span>
              </div>
            </div>

            <Button 
              className="w-full h-12 text-lg font-bold" 
              size="lg"
              onClick={handleFinishOrder}
              disabled={loading || items.length === 0}
            >
              {loading ? "Processando..." : "Confirmar Pedido"}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}