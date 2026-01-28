"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, Check, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { configService } from "@/services/config";
import { PaymentMethod, DeliveryType } from "@/types/db";

export default function AdminSettingsPage() {
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [deliveryTypes, setDeliveryTypes] = useState<DeliveryType[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [newPaymentName, setNewPaymentName] = useState("");

  async function loadData() {
    try {
      const [pMethods, dTypes] = await Promise.all([
        configService.getPaymentMethods(false), // Buscar todos, inclusive inativos
        configService.getDeliveryTypes(false)
      ]);
      setPaymentMethods(pMethods);
      setDeliveryTypes(dTypes);
    } catch (error) {
      console.error("Erro ao carregar configurações:", error);
      toast.error("Erro ao carregar dados.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // Handlers Pagamento
  async function handleTogglePayment(id: string, currentStatus: boolean) {
    try {
      await configService.togglePaymentMethod(id, !currentStatus);
      setPaymentMethods(prev => prev.map(p => p.id === id ? { ...p, active: !currentStatus } : p));
      toast.success("Status atualizado!");
    } catch (error) {
      toast.error("Erro ao atualizar status");
    }
  }

  async function handleCreatePayment() {
    if (!newPaymentName.trim()) return;
    try {
      const newMethod = await configService.createPaymentMethod(newPaymentName);
      setPaymentMethods([...paymentMethods, newMethod]);
      setNewPaymentName("");
      toast.success("Método de pagamento criado!");
    } catch (error) {
      toast.error("Erro ao criar método");
    }
  }

  // Handlers Entrega
  async function handleToggleDelivery(id: string, currentStatus: boolean) {
    try {
      await configService.toggleDeliveryType(id, !currentStatus);
      setDeliveryTypes(prev => prev.map(d => d.id === id ? { ...d, active: !currentStatus } : d));
      toast.success("Status atualizado!");
    } catch (error) {
      toast.error("Erro ao atualizar status");
    }
  }

  async function handleUpdateFee(id: string, newFee: string) {
    const fee = parseFloat(newFee);
    if (isNaN(fee)) return;

    try {
      await configService.updateDeliveryTypeFee(id, fee);
      setDeliveryTypes(prev => prev.map(d => d.id === id ? { ...d, fee } : d));
      toast.success("Taxa atualizada!");
    } catch (error) {
      toast.error("Erro ao atualizar taxa");
    }
  }

  if (loading) {
    return <div className="p-8 text-center">Carregando configurações...</div>;
  }

  return (
    <div className="container mx-auto max-w-4xl py-8 px-4 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Configurações do Sistema</h1>
        <p className="text-muted-foreground">Gerencie métodos de pagamento e taxas de entrega</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        
        {/* Métodos de Pagamento */}
        <Card>
          <CardHeader>
            <CardTitle>Métodos de Pagamento</CardTitle>
            <CardDescription>Ative ou desative formas de pagamento</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            
            {/* Lista */}
            <div className="space-y-4">
              {paymentMethods.map((method) => (
                <div key={method.id} className="flex items-center justify-between border p-3 rounded-lg">
                  <span className={method.active ? "font-medium" : "text-muted-foreground line-through"}>
                    {method.name}
                  </span>
                  <Switch 
                    checked={method.active}
                    onCheckedChange={() => handleTogglePayment(method.id, method.active)}
                  />
                </div>
              ))}
            </div>

            <Separator />

            {/* Novo */}
            <div className="flex gap-2">
              <Input 
                placeholder="Novo método (ex: Vale Refeição)" 
                value={newPaymentName}
                onChange={(e) => setNewPaymentName(e.target.value)}
              />
              <Button onClick={handleCreatePayment} size="icon">
                <Plus className="h-4 w-4" />
              </Button>
            </div>

          </CardContent>
        </Card>

        {/* Tipos de Entrega */}
        <Card>
          <CardHeader>
            <CardTitle>Tipos de Entrega</CardTitle>
            <CardDescription>Configure taxas e disponibilidade</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            
            <div className="space-y-4">
              {deliveryTypes.map((type) => (
                <div key={type.id} className="border p-4 rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{type.label}</p>
                      <p className="text-xs text-muted-foreground uppercase">{type.name}</p>
                    </div>
                    <Switch 
                      checked={type.active}
                      onCheckedChange={() => handleToggleDelivery(type.id, type.active)}
                    />
                  </div>
                  
                  {type.name === 'delivery' && (
                    <div className="flex items-center gap-2 mt-2">
                      <Label className="text-sm text-muted-foreground whitespace-nowrap">Taxa de Entrega:</Label>
                      <div className="relative flex-1">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">R$</span>
                        <Input 
                          type="number" 
                          className="pl-8 h-8" 
                          defaultValue={type.fee}
                          onBlur={(e) => handleUpdateFee(type.id, e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  {type.name === 'mesa' && (
                    <p className="text-xs text-amber-600 bg-amber-50 p-2 rounded">
                      * Exclusivo para Vendedor
                    </p>
                  )}
                </div>
              ))}
            </div>

          </CardContent>
        </Card>

      </div>
    </div>
  );
}