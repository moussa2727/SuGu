-- Migration: Trigger pour maintenir totalProducts et activeProducts
-- Créé le: 2026-04-16

-- Fonction pour mettre à jour les compteurs de produits
CREATE OR REPLACE FUNCTION update_manager_product_counts()
RETURNS TRIGGER AS $$
BEGIN
    -- Si insertion d'un nouveau produit actif
    IF (TG_OP = 'INSERT') THEN
        UPDATE manager_profiles
        SET total_products = total_products + 1,
            active_products = CASE WHEN NEW.is_active THEN active_products + 1 ELSE active_products END
        WHERE id = NEW.manager_profile_id;
        RETURN NEW;
    
    -- Si suppression (soft delete) d'un produit
    ELSIF (TG_OP = 'DELETE') THEN
        UPDATE manager_profiles
        SET total_products = total_products - 1,
            active_products = CASE WHEN OLD.is_active THEN active_products - 1 ELSE active_products END
        WHERE id = OLD.manager_profile_id;
        RETURN OLD;
    
    -- Si mise à jour d'un produit
    ELSIF (TG_OP = 'UPDATE') THEN
        -- Si changement de manager_profile_id
        IF (OLD.manager_profile_id IS DISTINCT FROM NEW.manager_profile_id) THEN
            -- Décrémenter l'ancien
            UPDATE manager_profiles
            SET total_products = total_products - 1,
                active_products = CASE WHEN OLD.is_active THEN active_products - 1 ELSE active_products END
            WHERE id = OLD.manager_profile_id;
            
            -- Incrémenter le nouveau
            UPDATE manager_profiles
            SET total_products = total_products + 1,
                active_products = CASE WHEN NEW.is_active THEN active_products + 1 ELSE active_products END
            WHERE id = NEW.manager_profile_id;
        
        -- Si changement de statut is_active (même manager)
        ELSIF (OLD.is_active IS DISTINCT FROM NEW.is_active) THEN
            UPDATE manager_profiles
            SET active_products = CASE 
                WHEN NEW.is_active THEN active_products + 1 
                ELSE active_products - 1 
            END
            WHERE id = NEW.manager_profile_id;
        END IF;
        
        RETURN NEW;
    END IF;
    
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Supprimer le trigger s'il existe déjà
DROP TRIGGER IF EXISTS product_count_trigger ON products;

-- Créer le trigger
CREATE TRIGGER product_count_trigger
AFTER INSERT OR DELETE OR UPDATE ON products
FOR EACH ROW
EXECUTE FUNCTION update_manager_product_counts();

-- Index supplémentaire pour optimiser les compteurs
CREATE INDEX IF NOT EXISTS "products_manager_profile_id_is_active_idx" ON "products"("manager_profile_id", "is_active");
