-- Defense in depth: the API validates quantity > 0, and the database enforces it too.
ALTER TABLE "production_orders"
  ADD CONSTRAINT "production_orders_quantity_positive" CHECK ("quantity" > 0);
