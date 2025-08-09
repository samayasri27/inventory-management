
-- Add expiry_date to inventory_items table
ALTER TABLE public.inventory_items 
ADD COLUMN expiry_date DATE;

-- Create user roles enum and table
CREATE TYPE public.app_role AS ENUM ('admin', 'owner', 'manager', 'employee', 'viewer');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'employee',
  group_id UUID REFERENCES public.inventory_groups(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, group_id)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check user roles
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id UUID, _group_id UUID)
RETURNS app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT COALESCE(
    (SELECT role FROM public.user_roles WHERE user_id = _user_id AND group_id = _group_id),
    'admin'::app_role
  );
$$;

-- Create user bookmarks table
CREATE TABLE public.user_item_bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  item_id UUID REFERENCES public.inventory_items(id) ON DELETE CASCADE NOT NULL,
  group_id UUID REFERENCES public.inventory_groups(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, item_id, group_id)
);

-- Enable RLS on bookmarks
ALTER TABLE public.user_item_bookmarks ENABLE ROW LEVEL SECURITY;

-- Create item relationships table for bundles
CREATE TABLE public.item_relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_item_id UUID REFERENCES public.inventory_items(id) ON DELETE CASCADE NOT NULL,
  related_item_id UUID REFERENCES public.inventory_items(id) ON DELETE CASCADE NOT NULL,
  relationship_type TEXT NOT NULL DEFAULT 'bundle',
  quantity INTEGER DEFAULT 1,
  group_id UUID REFERENCES public.inventory_groups(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (parent_item_id, related_item_id, group_id)
);

-- Enable RLS on relationships
ALTER TABLE public.item_relationships ENABLE ROW LEVEL SECURITY;

-- RLS policies for user_roles (users can only see their own roles)
CREATE POLICY "Users can view their own roles" 
  ON public.user_roles 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own roles" 
  ON public.user_roles 
  FOR ALL 
  USING (auth.uid() = user_id);

-- RLS policies for bookmarks
CREATE POLICY "Users can view their own bookmarks" 
  ON public.user_item_bookmarks 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own bookmarks" 
  ON public.user_item_bookmarks 
  FOR ALL 
  USING (auth.uid() = user_id);

-- RLS policies for item relationships
CREATE POLICY "Users can view item relationships in their groups" 
  ON public.item_relationships 
  FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM public.inventory_items 
      WHERE id = parent_item_id AND user_id = auth.uid()
    )
  );

CREATE POLICY "Users can manage item relationships in their groups" 
  ON public.item_relationships 
  FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM public.inventory_items 
      WHERE id = parent_item_id AND user_id = auth.uid()
    )
  );
