
-- Create warehouses table
CREATE TABLE public.warehouses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  group_id UUID REFERENCES public.inventory_groups(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  address TEXT,
  description TEXT,
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add warehouse_id to inventory_items
ALTER TABLE public.inventory_items 
ADD COLUMN warehouse_id UUID REFERENCES public.warehouses(id) ON DELETE SET NULL;

-- Create warehouse_transfers table
CREATE TABLE public.warehouse_transfers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  group_id UUID REFERENCES public.inventory_groups(id) ON DELETE CASCADE,
  item_id UUID REFERENCES public.inventory_items(id) ON DELETE CASCADE,
  from_warehouse_id UUID REFERENCES public.warehouses(id) ON DELETE CASCADE,
  to_warehouse_id UUID REFERENCES public.warehouses(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  reason TEXT,
  transfer_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create activity_logs table
CREATE TABLE public.activity_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  group_id UUID REFERENCES public.inventory_groups(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL, -- 'item_created', 'stock_updated', 'transfer', 'purchase_order', etc.
  description TEXT NOT NULL,
  entity_type TEXT, -- 'item', 'warehouse', 'purchase_order', etc.
  entity_id UUID,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create stock_history table for rollback functionality
CREATE TABLE public.stock_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  item_id UUID REFERENCES public.inventory_items(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  group_id UUID REFERENCES public.inventory_groups(id) ON DELETE CASCADE,
  previous_stock INTEGER NOT NULL,
  new_stock INTEGER NOT NULL,
  change_type TEXT NOT NULL, -- 'manual', 'transfer', 'purchase_order', etc.
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies for warehouses
ALTER TABLE public.warehouses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own warehouses" 
  ON public.warehouses 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own warehouses" 
  ON public.warehouses 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own warehouses" 
  ON public.warehouses 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own warehouses" 
  ON public.warehouses 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Add RLS policies for warehouse_transfers
ALTER TABLE public.warehouse_transfers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own transfers" 
  ON public.warehouse_transfers 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own transfers" 
  ON public.warehouse_transfers 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

-- Add RLS policies for activity_logs
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own activity logs" 
  ON public.activity_logs 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own activity logs" 
  ON public.activity_logs 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

-- Add RLS policies for stock_history
ALTER TABLE public.stock_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own stock history" 
  ON public.stock_history 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own stock history" 
  ON public.stock_history 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

-- Create function to automatically create default warehouse for new groups
CREATE OR REPLACE FUNCTION public.create_default_warehouse()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  INSERT INTO public.warehouses (user_id, group_id, name, description, is_default)
  VALUES (NEW.user_id, NEW.id, 'Main Warehouse', 'Default warehouse location', true);
  RETURN NEW;
END;
$function$;

-- Create trigger to auto-create default warehouse
CREATE TRIGGER create_default_warehouse_trigger
  AFTER INSERT ON public.inventory_groups
  FOR EACH ROW
  EXECUTE FUNCTION public.create_default_warehouse();

-- Update purchase_orders table to add received_date
ALTER TABLE public.purchase_orders 
ADD COLUMN received_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN warehouse_id UUID REFERENCES public.warehouses(id) ON DELETE SET NULL;
