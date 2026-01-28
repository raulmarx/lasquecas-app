"use client";

import { useState, useEffect } from "react";
import { Check, ChevronsUpDown, Plus, Search, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CreateCustomerDialog } from "./CreateCustomerDialog";
import { customerService } from "@/services/customers";
import { useDebounce } from "@/hooks/useDebounce";
import { Customer } from "@/types/db";
import { cn } from "@/lib/utils";

interface ClientSelectorProps {
  selectedCustomer: Customer | null;
  onSelect: (customer: Customer | null) => void;
}

export function ClientSelector({ selectedCustomer, onSelect }: ClientSelectorProps) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);

  const debouncedSearch = useDebounce(searchTerm, 300);

  useEffect(() => {
    async function search() {
      if (!debouncedSearch) {
        setCustomers([]);
        return;
      }

      setLoading(true);
      try {
        const results = await customerService.search(debouncedSearch);
        setCustomers(results);
      } catch (error) {
        console.error("Erro ao buscar clientes:", error);
      } finally {
        setLoading(false);
      }
    }

    search();
  }, [debouncedSearch]);

  const handleCustomerCreated = (newCustomer: Customer) => {
    onSelect(newCustomer);
    setSearchTerm("");
    setOpen(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={open}
              className="flex-1 justify-between"
            >
              {selectedCustomer ? (
                <span className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{selectedCustomer.name}</span>
                  {selectedCustomer.phone && (
                    <span className="text-muted-foreground text-xs">
                      ({selectedCustomer.phone})
                    </span>
                  )}
                </span>
              ) : (
                "Buscar cliente por nome ou telefone..."
              )}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[400px] p-0" align="start">
            <Command shouldFilter={false}>
              <CommandInput
                placeholder="Digite para buscar..."
                value={searchTerm}
                onValueChange={setSearchTerm}
              />
              <CommandList>
                {loading && (
                  <div className="py-6 text-center text-sm text-muted-foreground">
                    Buscando...
                  </div>
                )}
                
                {!loading && customers.length === 0 && debouncedSearch && (
                  <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                )}

                {!loading && customers.length > 0 && (
                  <CommandGroup heading="Resultados">
                    {customers.map((customer) => (
                      <CommandItem
                        key={customer.id}
                        value={customer.id}
                        onSelect={() => {
                          onSelect(customer);
                          setOpen(false);
                          setSearchTerm("");
                        }}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            selectedCustomer?.id === customer.id
                              ? "opacity-100"
                              : "opacity-0"
                          )}
                        />
                        <div className="flex flex-col">
                          <span>{customer.name}</span>
                          {customer.phone && (
                            <span className="text-xs text-muted-foreground">
                              {customer.phone}
                            </span>
                          )}
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

        <CreateCustomerDialog 
          onCustomerCreated={handleCustomerCreated}
          trigger={
            <Button size="icon" variant="secondary" title="Novo Cliente">
              <Plus className="h-4 w-4" />
            </Button>
          }
        />
      </div>

      {selectedCustomer && (
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-4 animate-in fade-in slide-in-from-top-2">
          <div className="grid gap-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold">{selectedCustomer.name}</span>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-auto p-0 text-muted-foreground hover:text-destructive"
                onClick={() => onSelect(null)}
              >
                Remover
              </Button>
            </div>
            {selectedCustomer.phone && (
              <div className="text-sm text-muted-foreground flex items-center gap-2">
                <span>📱 {selectedCustomer.phone}</span>
              </div>
            )}
            {selectedCustomer.address && (
              <div className="text-sm text-muted-foreground flex items-center gap-2">
                <span>📍 {selectedCustomer.address}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
