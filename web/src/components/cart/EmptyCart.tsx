import { Button } from "@/src/components/ui/button";
import { ShoppingBag } from "lucide-react";
import Link from "next/link";

export default function EmptyCart() {
  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-32">
      <div className="max-w-2xl mx-auto text-center">
        <div className="mb-8">
          <ShoppingBag className="h-24 w-24 text-blue-400 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-blue-800 mb-4">
            Votre panier est vide
          </h1>
          <p className="text-blue-500 text-lg">
            Vous n'avez pas encore ajouté de produits à votre panier.
          </p>
        </div>

        <div className="space-y-4">
          <Button
            asChild
            size="lg"
            className="bg-red-500 text-white hover:bg-red-600 shadow-sm transition-all duration-200 transform active:scale-95"
          >
            <Link href="/">Continuer les achats</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
