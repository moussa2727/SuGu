"use client";

export default function Home() {
  return (
    <div className="min-h-screen">
      {/* Section 1: Hero - Thème Blue */}
      <section className="min-h-screen bg-linear-to-br from-blue-50 via-blue-100 to-blue-200 flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-blue-100 opacity-20"></div>
        <div className="container mx-auto px-4 text-center relative z-10">
          <div className="animate-bounce">
            <h1 className="text-6xl md:text-8xl font-bold text-blue-900 mb-4">
              Bienvenue
            </h1>
            <p className="text-xl md:text-2xl text-blue-700 mb-8">
              Solution moderne et élégante
            </p>
            <button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-3 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-lg">
              Commencer
            </button>
          </div>
        </div>
      </section>

      {/* Section 2: Features - Thème Rouge léger */}
      <section className="min-h-screen bg-linear-to-br from-red-50 via-red-100 to-red-200 flex items-center justify-center">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold text-red-900 mb-4">
              Nos Services
            </h2>
            <p className="text-xl text-red-700">
              Des solutions adaptées à vos besoins
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white/50 backdrop-blur-sm rounded-xl p-6 hover:shadow-xl transition-all duration-300 hover:transform hover:-translate-y-2"
              >
                <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg
                    className="w-8 h-8 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 10V3L4 14h7v7l9-11h-7z"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-red-800 mb-2">
                  Service {i}
                </h3>
                <p className="text-red-600">
                  Description complète du service proposé avec qualité et
                  professionnalisme.
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: About - Thème White */}
      <section className="min-h-screen bg-white flex items-center justify-center">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center gap-12">
            <div className="md:w-1/2">
              <div className="bg-gray-200 rounded-lg shadow-2xl w-full h-64 flex items-center justify-center">
                <span className="text-gray-500">Image placeholder</span>
              </div>
            </div>
            <div className="md:w-1/2">
              <h2 className="text-4xl font-bold text-gray-800 mb-4">
                À Propos
              </h2>
              <div className="w-20 h-1 bg-blue-500 mb-6"></div>
              <p className="text-gray-600 mb-4 leading-relaxed">
                Notre entreprise est dédiée à fournir des solutions innovantes
                de haute qualité. Avec des années d&apos;expérience, nous avons
                aidé des centaines de clients à atteindre leurs objectifs.
              </p>
              <p className="text-gray-600 mb-6 leading-relaxed">
                Notre équipe passionnée travaille sans relâche pour vous offrir
                le meilleur service possible.
              </p>
              <button className="border-2 border-blue-500 text-blue-600 hover:bg-blue-50 font-semibold px-8 py-3 rounded-lg transition-all duration-300">
                En savoir plus
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Stats - Thème Noir */}
      <section className="min-h-screen bg-black flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-linear-to-br from-gray-900 to-black"></div>
        <div className="container mx-auto px-4 text-center relative z-10">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-12">
            Chiffres Clés
          </h2>
          <div className="grid md:grid-cols-4 gap-8">
            {[
              { value: "500+", label: "Clients satisfaits" },
              { value: "1000+", label: "Projets réalisés" },
              { value: "50+", label: "Experts dédiés" },
              { value: "24/7", label: "Support disponible" },
            ].map((stat, i) => (
              <div
                key={i}
                className="text-center transform hover:scale-110 transition-transform duration-300"
              >
                <div className="text-5xl font-bold text-white mb-2">
                  {stat.value}
                </div>
                <div className="text-gray-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: Team - Thème Rouge léger */}
      <section className="min-h-screen bg-linear-to-br from-red-50 via-red-100 to-red-200 flex items-center justify-center">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold text-red-900 mb-4">
              Notre Équipe
            </h2>
            <p className="text-xl text-red-700">
              Des professionnels à votre service
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { name: "Jean Dupont", role: "CEO & Fondateur" },
              { name: "Marie Martin", role: "Directrice Technique" },
              { name: "Pierre Durand", role: "Lead Designer" },
            ].map((member, i) => (
              <div
                key={i}
                className="bg-white rounded-xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300"
              >
                <div className="bg-red-400 h-64 flex items-center justify-center">
                  <span className="text-white text-lg">Photo</span>
                </div>
                <div className="p-6 text-center">
                  <h3 className="text-xl font-semibold text-red-800 mb-1">
                    {member.name}
                  </h3>
                  <p className="text-red-600">{member.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6: Contact - Thème Blue */}
      <section className="min-h-screen bg-linear-to-br from-blue-50 via-blue-100 to-blue-200 flex items-center justify-center">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-4xl md:text-5xl font-bold text-blue-900 mb-4">
                Contactez-nous
              </h2>
              <p className="text-xl text-blue-700">
                Nous sommes là pour répondre à vos questions
              </p>
            </div>
            <form
              className="bg-white rounded-2xl shadow-2xl p-8"
              onSubmit={(e) => e.preventDefault()}
            >
              <div className="grid md:grid-cols-2 gap-6 mb-6">
                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Nom
                  </label>
                  <input
                    type="text"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
              </div>
              <div className="mb-6">
                <label className="block text-gray-700 font-semibold mb-2">
                  Message
                </label>
                <textarea
                  rows={5}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
                ></textarea>
              </div>
              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-lg"
              >
                Envoyer le message
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
