
-- Fix the stock_movements table constraint and add missing columns
ALTER TABLE public.stock_movements DROP CONSTRAINT IF EXISTS stock_movements_movement_type_check;

-- Add a proper constraint for movement types
ALTER TABLE public.stock_movements ADD CONSTRAINT stock_movements_movement_type_check 
CHECK (movement_type IN ('in', 'out', 'adjustment', 'purchase', 'sale', 'damage', 'loss', 'return', 'transfer'));

-- Add any missing indexes for better performance
CREATE INDEX IF NOT EXISTS idx_stock_movements_item_id ON public.stock_movements(item_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_user_id ON public.stock_movements(user_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_created_at ON public.stock_movements(created_at);
CREATE INDEX IF NOT EXISTS idx_inventory_items_user_group ON public.inventory_items(user_id, group_id);

-- Add RLS policies for all tables that are missing them
ALTER TABLE public.inventory_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for inventory_groups
CREATE POLICY "Users can view their own inventory groups" ON public.inventory_groups
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own inventory groups" ON public.inventory_groups
FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own inventory groups" ON public.inventory_groups
FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own inventory groups" ON public.inventory_groups
FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for inventory_items
CREATE POLICY "Users can view their own inventory items" ON public.inventory_items
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own inventory items" ON public.inventory_items
FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own inventory items" ON public.inventory_items
FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own inventory items" ON public.inventory_items
FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for stock_movements
CREATE POLICY "Users can view their own stock movements" ON public.stock_movements
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own stock movements" ON public.stock_movements
FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own stock movements" ON public.stock_movements
FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own stock movements" ON public.stock_movements
FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for suppliers
CREATE POLICY "Users can view their own suppliers" ON public.suppliers
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own suppliers" ON public.suppliers
FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own suppliers" ON public.suppliers
FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own suppliers" ON public.suppliers
FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for purchase_orders
CREATE POLICY "Users can view their own purchase orders" ON public.purchase_orders
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own purchase orders" ON public.purchase_orders
FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own purchase orders" ON public.purchase_orders
FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own purchase orders" ON public.purchase_orders
FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for purchase_order_items
CREATE POLICY "Users can view purchase order items for their orders" ON public.purchase_order_items
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.purchase_orders 
    WHERE purchase_orders.id = purchase_order_items.purchase_order_id 
    AND purchase_orders.user_id = auth.uid()
  )
);

CREATE POLICY "Users can create purchase order items for their orders" ON public.purchase_order_items
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.purchase_orders 
    WHERE purchase_orders.id = purchase_order_items.purchase_order_id 
    AND purchase_orders.user_id = auth.uid()
  )
);

CREATE POLICY "Users can update purchase order items for their orders" ON public.purchase_order_items
FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM public.purchase_orders 
    WHERE purchase_orders.id = purchase_order_items.purchase_order_id 
    AND purchase_orders.user_id = auth.uid()
  )
);

CREATE POLICY "Users can delete purchase order items for their orders" ON public.purchase_order_items
FOR DELETE USING (
  EXISTS (
    SELECT 1 FROM public.purchase_orders 
    WHERE purchase_orders.id = purchase_order_items.purchase_order_id 
    AND purchase_orders.user_id = auth.uid()
  )
);

-- Create RLS policies for profiles
CREATE POLICY "Users can view their own profile" ON public.profiles
FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON public.profiles
FOR UPDATE USING (auth.uid() = id);
