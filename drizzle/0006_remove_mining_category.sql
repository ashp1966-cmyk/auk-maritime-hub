-- The Hub is maritime only. Stops, changing nothing, if a request or listing uses the category.
DO $$
DECLARE
  target record;
BEGIN
  SELECT id, parent_id, sort_order INTO target FROM categories WHERE slug = 'mining-services';
  IF NOT FOUND THEN
    RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM rfqs WHERE category_id = target.id) THEN
    RAISE EXCEPTION 'A request for quote uses mining-services. Nothing was changed.';
  END IF;
  IF EXISTS (SELECT 1 FROM listings WHERE category_id = target.id) THEN
    RAISE EXCEPTION 'A listing uses mining-services. Nothing was changed.';
  END IF;
  DELETE FROM supplier_categories WHERE category_id = target.id;
  DELETE FROM categories WHERE id = target.id;
  -- Close the gap in the order.
  IF target.sort_order > 0 THEN
    UPDATE categories SET sort_order = sort_order - 1, updated_at = now()
    WHERE parent_id IS NOT DISTINCT FROM target.parent_id AND sort_order > target.sort_order;
  END IF;
END $$;
