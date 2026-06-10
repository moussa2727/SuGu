import ProductList from "@/src/components/home/ProductList";

export default function Home() {
  return (
    <div className="bg-white px-4 py-8 sm:py-12 lg:py-16 lg:px-8 min-h-screen">
      <div className="text-center mx-auto mb-18 space-y-3">
        {/* Titre avec dégradé Blue 500 et Red léger */}
        <h1 className="bg-linear-to-r from-blue-500 via-blue-500 to-red-light bg-clip-text text-transparent text-4xl font-semibold tracking-tight text-balance lg:leading-[1.1] lg:font-semibold xl:text-5xl xl:tracking-tighter">
          Découvrez nos différents produits
        </h1>

        {/* Sous-titre avec texte gris foncé */}
        <p className="text-gray-700 text-base max-w-3xl mx-auto text-balance sm:text-lg">
          Une sélection rigoureuse d'articles conçus pour répondre à tous vos
          besoins au quotidien. Explorez notre gamme et trouvez votre bonheur.
        </p>
      </div>
      <ProductList />
    </div>
  );
}
