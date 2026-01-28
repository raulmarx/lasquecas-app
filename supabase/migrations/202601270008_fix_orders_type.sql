-- Make 'type' column nullable and remove the old check constraint
ALTER TABLE public.orders ALTER COLUMN type DROP NOT NULL;

-- Remove the old check constraint if it exists (name might vary, so using DO block or just trying to drop known name)
-- The name in init.sql was implicit or 'orders_type_check'. Postgres auto-names it usually as {table}_{column}_check.
-- Let's try to drop the constraint safely.

DO $$ 
BEGIN 
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_type_check') THEN 
        ALTER TABLE public.orders DROP CONSTRAINT orders_type_check; 
    END IF; 
END $$;

-- Also remove table_number check that depended on 'type'
DO $$ 
BEGIN 
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_table_number_required') THEN 
        ALTER TABLE public.orders DROP CONSTRAINT orders_table_number_required; 
    END IF; 
END $$;
