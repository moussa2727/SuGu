import { Button } from "@/src/components/ui/button";
import { Card, CardContent } from "@/src/components/ui/card";
import { useProductStore } from "@/src/stores/product.store";
import { Product } from "@/src/types/product";
import Image from "next/image";
import Link from "next/link";

interface RelatedProductsProps {
  product: Product;
}

export default function RelatedProducts({ product }: RelatedProductsProps) {
  // Filtrer les produits liés (exclure le produit actuel)
  const relatedProducts = useProductStore((state) => state.products)
    .filter((p: Product) => p.id !== product.id)
    .slice(0, 4);

  if (relatedProducts.length === 0) {
    return null;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl font-bold text-foreground">Produits liés</h2>
        <Button variant="ghost" asChild>
          <Link href="/" className="text-primary hover:text-primary/80">
            Voir tous les produits
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {relatedProducts.map((relatedProduct) => {
          // Utiliser discountPrice si disponible, sinon price
          const displayPrice =
            relatedProduct.discountPrice ?? relatedProduct.price;
          const hasDiscount =
            relatedProduct.discount !== null && relatedProduct.discount > 0;

          return (
            <Card
              key={relatedProduct.id}
              className="group overflow-hidden hover:shadow-lg transition-all duration-300"
            >
              <Link href={`/product/${relatedProduct.id}`}>
                <div className="aspect-square overflow-hidden bg-muted relative">
                  <Image
                    src={relatedProduct.photoUrl}
                    alt={relatedProduct.name}
                    width={400}
                    height={400}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {hasDiscount && (
                    <div className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded">
                      -{relatedProduct.discount}%
                    </div>
                  )}
                </div>
                <CardContent className="p-4">
                  <h3 className="font-semibold text-foreground line-clamp-1 mb-2">
                    {relatedProduct.name}
                  </h3>
                  <div className="flex items-center gap-2">
                    <p className="text-lg font-bold text-primary">
                      {displayPrice.toLocaleString()} FCFA
                    </p>
                    {hasDiscount && (
                      <p className="text-sm text-muted-foreground line-through">
                        {relatedProduct.price.toLocaleString()} FCFA
                      </p>
                    )}
                  </div>
                </CardContent>
              </Link>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
