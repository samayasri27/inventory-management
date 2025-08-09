
-- Create inventory_groups table
CREATE TABLE public.inventory_groups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add group_id to existing tables
ALTER TABLE public.inventory_items ADD COLUMN group_id UUID REFERENCES public.inventory_groups(id) ON DELETE CASCADE;
ALTER TABLE public.suppliers ADD COLUMN group_id UUID REFERENCES public.inventory_groups(id) ON DELETE CASCADE;
ALTER TABLE public.purchase_orders ADD COLUMN group_id UUID REFERENCES public.inventory_groups(id) ON DELETE CASCADE;
ALTER TABLE public.stock_movements ADD COLUMN group_id UUID REFERENCES public.inventory_groups(id) ON DELETE CASCADE;

-- Enable RLS on inventory_groups
ALTER TABLE public.inventory_groups ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for inventory_groups
CREATE POLICY "Users can view own inventory groups" ON public.inventory_groups FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own inventory groups" ON public.inventory_groups FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own inventory groups" ON public.inventory_groups FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own inventory groups" ON public.inventory_groups FOR DELETE USING (auth.uid() = user_id);

-- Update existing RLS policies to include group access
DROP POLICY IF EXISTS "Users can view own inventory items" ON public.inventory_items;
DROP POLICY IF EXISTS "Users can create own inventory items" ON public.inventory_items;
DROP POLICY IF EXISTS "Users can update own inventory items" ON public.inventory_items;
DROP POLICY IF EXISTS "Users can delete own inventory items" ON public.inventory_items;

CREATE POLICY "Users can view own inventory items" ON public.inventory_items FOR SELECT USING (
  auth.uid() = user_id AND 
  EXISTS (SELECT 1 FROM public.inventory_groups WHERE id = group_id AND user_id = auth.uid())
);
CREATE POLICY "Users can create own inventory items" ON public.inventory_items FOR INSERT WITH CHECK (
  auth.uid() = user_id AND 
  EXISTS (SELECT 1 FROM public.inventory_groups WHERE id = group_id AND user_id = auth.uid())
);
CREATE POLICY "Users can update own inventory items" ON public.inventory_items FOR UPDATE USING (
  auth.uid() = user_id AND 
  EXISTS (SELECT 1 FROM public.inventory_groups WHERE id = group_id AND user_id = auth.uid())
);
CREATE POLICY "Users can delete own inventory items" ON public.inventory_items FOR DELETE USING (
  auth.uid() = user_id AND 
  EXISTS (SELECT 1 FROM public.inventory_groups WHERE id = group_id AND user_id = auth.uid())
);

-- Update suppliers policies
DROP POLICY IF EXISTS "Users can view own suppliers" ON public.suppliers;
DROP POLICY IF EXISTS "Users can create own suppliers" ON public.suppliers;
DROP POLICY IF EXISTS "Users can update own suppliers" ON public.suppliers;
DROP POLICY IF EXISTS "Users can delete own suppliers" ON public.suppliers;

CREATE POLICY "Users can view own suppliers" ON public.suppliers FOR SELECT USING (
  auth.uid() = user_id AND 
  EXISTS (SELECT 1 FROM public.inventory_groups WHERE id = group_id AND user_id = auth.uid())
);
CREATE POLICY "Users can create own suppliers" ON public.suppliers FOR INSERT WITH CHECK (
  auth.uid() = user_id AND 
  EXISTS (SELECT 1 FROM public.inventory_groups WHERE id = group_id AND user_id = auth.uid())
);
CREATE POLICY "Users can update own suppliers" ON public.suppliers FOR UPDATE USING (
  auth.uid() = user_id AND 
  EXISTS (SELECT 1 FROM public.inventory_groups WHERE id = group_id AND user_id = auth.uid())
);
CREATE POLICY "Users can delete own suppliers" ON public.suppliers FOR DELETE USING (
  auth.uid() = user_id AND 
  EXISTS (SELECT 1 FROM public.inventory_groups WHERE id = group_id AND user_id = auth.uid())
);

-- Update other tables similarly
DROP POLICY IF EXISTS "Users can view own purchase orders" ON public.purchase_orders;
DROP POLICY IF EXISTS "Users can create own purchase orders" ON public.purchase_orders;
DROP POLICY IF EXISTS "Users can update own purchase orders" ON public.purchase_orders;
DROP POLICY IF EXISTS "Users can delete own purchase orders" ON public.purchase_orders;

CREATE POLICY "Users can view own purchase orders" ON public.purchase_orders FOR SELECT USING (
  auth.uid() = user_id AND 
  EXISTS (SELECT 1 FROM public.inventory_groups WHERE id = group_id AND user_id = auth.uid())
);
CREATE POLICY "Users can create own purchase orders" ON public.purchase_orders FOR INSERT WITH CHECK (
  auth.uid() = user_id AND 
  EXISTS (SELECT 1 FROM public.inventory_groups WHERE id = group_id AND user_id = auth.uid())
);
CREATE POLICY "Users can update own purchase orders" ON public.purchase_orders FOR UPDATE USING (
  auth.uid() = user_id AND 
  EXISTS (SELECT 1 FROM public.inventory_groups WHERE id = group_id AND user_id = auth.uid())
);
CREATE POLICY "Users can delete own purchase orders" ON public.purchase_orders FOR DELETE USING (
  auth.uid() = user_id AND 
  EXISTS (SELECT 1 FROM public.inventory_groups WHERE id = group_id AND user_id = auth.uid())
);

DROP POLICY IF EXISTS "Users can view own stock movements" ON public.stock_movements;
DROP POLICY IF EXISTS "Users can create own stock movements" ON public.stock_movements;

CREATE POLICY "Users can view own stock movements" ON public.stock_movements FOR SELECT USING (
  auth.uid() = user_id AND 
  EXISTS (SELECT 1 FROM public.inventory_groups WHERE id = group_id AND user_id = auth.uid())
);
CREATE POLICY "Users can create own stock movements" ON public.stock_movements FOR INSERT WITH CHECK (
  auth.uid() = user_id AND 
  EXISTS (SELECT 1 FROM public.inventory_groups WHERE id = group_id AND user_id = auth.uid())
);

-- Function to create default group for new users
CREATE OR REPLACE FUNCTION public.create_default_inventory_group()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.inventory_groups (user_id, name, description, is_default)
  VALUES (NEW.id, 'My Inventory', 'Default inventory group', true);
  RETURN NEW;
END;
$$;

-- Update the existing trigger to also create default group
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, user_type, full_name, company_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'user_type', 'individual'),
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'company_name'
  );
  
  INSERT INTO public.inventory_groups (user_id, name, description, is_default)
  VALUES (NEW.id, 'My Inventory', 'Default inventory group', true);
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create indexes for better performance
CREATE INDEX idx_inventory_groups_user_id ON public.inventory_groups(user_id);
CREATE INDEX idx_inventory_items_group_id ON public.inventory_items(group_id);
CREATE INDEX idx_suppliers_group_id ON public.suppliers(group_id);
CREATE INDEX idx_purchase_orders_group_id ON public.purchase_orders(group_id);
CREATE INDEX idx_stock_movements_group_id ON public.stock_movements(group_id);
