"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { formatCurrency } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/services/supabase";
import { customerService } from "@/services/customers";
import { configService } from "@/services/config";
import { Customer, DeliveryType, PaymentMethod } from "@/types/db";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Loader2, MapPin, Phone, User, ShoppingBag, CreditCard, Bike } from "lucide-react";
import Link from "next/link";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

export default function CheckoutPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { items, total, clearCart } = useCart();
  
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  const [deliveryTypes, setDeliveryTypes] = useState<DeliveryType[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  
  const [selectedDelivery, setSelectedDelivery] = useState<string>("");
  const [selectedPayment, setSelectedPayment] = useState<string>("");
  const [observation, setObservation] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");

  // Carregar dados iniciais
  useEffect(() => {
    async function loadData() {
      try {
        const [dTypes, pMethods] = await Promise.all([
          configService.getDeliveryTypes(true),
          configService.getPaymentMethods(true)
        ]);
        
        // Filtrar 'mesa' para clientes
        setDeliveryTypes(dTypes.filter(d => d.name !== 'mesa'));
        setPaymentMethods(pMethods);
        
        if (user) {
          const customerData = await customerService.getByUserId(user.id);
          setCustomer(customerData);
          if (customerData?.address) {
            setDeliveryAddress(customerData.address);
          }
        }
      } catch (error) {
        console.error("Erro ao carregar dados:", error);
        toast.error("Erro ao carregar informações.");
      } finally {
        setLoadingData(false);
      }
    }

    if (!authLoading) {
      if (!user) {
        router.push("/login?redirect=/checkout");
      } else {
        loadData();
      }
    }
  }, [user, authLoading, router]);

  const selectedDeliveryType = deliveryTypes.find(d => d.id === selectedDelivery);
  const deliveryFee = selectedDeliveryType?.fee || 0;
  const finalTotal = total + deliveryFee;

  async function handleFinishOrder() {
    if (!selectedDelivery) {
      return toast.error("Selecione uma forma de entrega");
    }
    if (!selectedPayment) {
      return toast.error("Selecione uma forma de pagamento");
    }
    
    // Validação específica para Delivery
    if (selectedDeliveryType?.name === 'delivery' && !deliveryAddress.trim()) {
      return toast.error("Informe o endereço de entrega");
    }

    setSubmitting(true);
    try {
      const supabase = getSupabaseBrowserClient();

      // 1. Criar Pedido
      // Hack de compatibilidade: enviamos 'type' legado para evitar erro se a migration não rodou
      const legacyType = selectedDeliveryType?.name === 'mesa' ? 'mesa' : 'retirada';

      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({
          customer_id: customer?.id,
          user_id: user?.id,
          status: "novo",
          total: finalTotal,
          delivery_type_id: selectedDelivery,
          payment_method_id: selectedPayment,
          delivery_address: selectedDeliveryType?.name === 'delivery' ? deliveryAddress : null,
          customer_name: customer?.name,
          type: legacyType 
        })
        .select()
        .single();

      if (orderError) throw orderError;

      // 2. Criar Itens do Pedido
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

      // 3. Limpar carrinho e redirecionar
      clearCart();
      toast.success("Pedido realizado com sucesso!");
      router.push(`/orders/${order.id}`); // Página de sucesso/detalhes (a ser criada ou ajustada)
    } catch (error) {
      console.error("Erro ao finalizar pedido:", error);
      toast.error("Erro ao finalizar pedido. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  if (authLoading || loadingData) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-8 text-center">
        <h2 className="text-xl font-semibold mb-4">Seu carrinho está vazio</h2>
        <Button asChild>
          <Link href="/">Voltar ao Cardápio</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-bold">Finalizar Pedido</h1>

      {/* 1. Dados do Cliente */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <User className="h-5 w-5" />
            Seus Dados
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-1">
            <p className="font-medium">{customer?.name}</p>
            <p className="text-sm text-muted-foreground">{customer?.phone}</p>
          </div>
        </CardContent>
      </Card>

      {/* 2. Tipo de Entrega */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Bike className="h-5 w-5" />
            Entrega
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <RadioGroup value={selectedDelivery} onValueChange={setSelectedDelivery}>
            <div className="grid gap-2">
              {deliveryTypes.map((type) => (
                <div key={type.id} className="flex items-center space-x-2 border p-3 rounded-md">
                  <RadioGroupItem value={type.id} id={type.id} />
                  <Label htmlFor={type.id} className="flex-1 flex justify-between cursor-pointer">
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

          {selectedDeliveryType?.name === 'delivery' && (
            <div className="pt-2">
              <Label>Endereço de Entrega</Label>
              <Input 
                value={deliveryAddress} 
                onChange={e => setDeliveryAddress(e.target.value)}
                placeholder="Rua, Número, Bairro, Complemento"
                className="mt-1"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. Pagamento */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <CreditCard className="h-5 w-5" />
            Pagamento
          </CardTitle>
        </CardHeader>
        <CardContent>
          <RadioGroup value={selectedPayment} onValueChange={setSelectedPayment}>
            <div className="grid grid-cols-2 gap-2">
              {paymentMethods.map((method) => (
                <div key={method.id}>
                  <RadioGroupItem value={method.id} id={method.id} className="peer sr-only" />
                  <Label
                    htmlFor={method.id}
                    className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer text-center h-full"
                  >
                    {method.name}
                  </Label>
                </div>
              ))}
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      {/* 4. Resumo */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ShoppingBag className="h-5 w-5" />
            Resumo
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {items.map((item) => (
            <div key={item.product.id} className="flex justify-between text-sm">
              <span>{item.quantity}x {item.product.name}</span>
              <span>{formatCurrency(item.product.price * item.quantity)}</span>
            </div>
          ))}
          
          <Separator className="my-2" />
          
          <div className="flex justify-between text-sm">
            <span>Subtotal</span>
            <span>{formatCurrency(total)}</span>
          </div>
          
          {deliveryFee > 0 && (
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Taxa de Entrega</span>
              <span>{formatCurrency(deliveryFee)}</span>
            </div>
          )}

          <Separator className="my-2" />
          
          <div className="flex justify-between font-bold text-lg">
            <span>Total</span>
            <span>{formatCurrency(finalTotal)}</span>
          </div>
        </CardContent>
        <CardFooter>
          <Button 
            className="w-full h-12 text-lg" 
            onClick={handleFinishOrder}
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processando...
              </>
            ) : (
              "Confirmar Pedido"
            )}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}