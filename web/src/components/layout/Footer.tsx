"use client";

import { Mail, MapPin, Phone } from "lucide-react";
import { FaFacebook, FaTwitter, FaInstagram, FaGithub } from "react-icons/fa";
import Link from "next/link";
import { useState } from "react";
import { Button } from "../ui/button";
import Image from "next/image";

export default function Footer() {
  const [email, setEmail] = useState("");

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      console.log("Newsletter subscription:", email);
      setEmail("");
    }
  };

  const footerSections = [
    {
      title: "Boutique",
      links: [
        { href: "/shop", label: "Tous les produits" },
        { href: "/shop", label: "Nouveaux arrivages" },
        { href: "/shop", label: "Soldes" },
        { href: "/shop", label: "En vedette" },
      ],
    },
    {
      title: "Assistance client",
      links: [
        { href: "/contact", label: "Contactez-nous" },
        { href: "/", label: "Centre d'aide" },
        { href: "/", label: "Informations de livraison" },
        { href: "/", label: "Retours et échanges" },
      ],
    },
    {
      title: "Informations",
      links: [{ href: "/about", label: "A propos de nous" }],
    },
    {
      title: "Mentions légales",
      links: [
        { href: "/", label: "Politique de confidentialité" },
        { href: "/", label: "Conditions d'utilisation" },
      ],
    },
  ];

  const socialLinks = [
    { href: "#", icon: FaFacebook, label: "Facebook" },
    { href: "#", icon: FaTwitter, label: "X" },
    { href: "#", icon: FaInstagram, label: "Instagram" },
    { href: "#", icon: FaGithub, label: "GitHub" },
  ];

  return (
    <footer className="bg-white border-t border-blue-100">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-8">
            <div className="lg:col-span-2">
              <Link
                className="text-2xl tracking-tight text-blue-800 hover:text-red-500 transition-colors duration-200"
                href="/"
                aria-label="SuGu"
              >
                <Image
                  className="h-12 w-auto rounded"
                  src="/favicon.png"
                  alt="Logo"
                  width={100}
                  height={100}
                  priority
                />
              </Link>
              <p className="text-blue-500 mb-6 max-w-sm">
                Découvrez des produits uniques qui inspirent votre style.
                Produits de qualité pour vous.
              </p>

              <div className="space-y-3">
                <div className="flex items-center gap-3 text-sm text-blue-500">
                  <MapPin className="h-4 w-4 text-red-500" />
                  <span>123 Avenue de la République, Paris, France</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-blue-500">
                  <Phone className="h-4 w-4 text-red-500" />
                  <span>+33 6 12 34 56 78</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-blue-500">
                  <Mail className="h-4 w-4 text-red-500" />
                  <span>contact@bloomshop.fr</span>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                {socialLinks.map(({ href, icon: Icon, label }) => (
                  <Button
                    key={label}
                    variant="ghost"
                    size="icon"
                    asChild
                    className="h-10 w-10 rounded-full bg-blue-50 text-blue-600 hover:bg-red-500 hover:text-white transition-all duration-200"
                  >
                    <Link href={href} aria-label={label}>
                      <Icon className="h-4 w-4" />
                    </Link>
                  </Button>
                ))}
              </div>
            </div>

            {footerSections.map((section, index) => (
              <div
                key={section.title}
                className={`${index >= 2 ? "lg:col-span-1" : ""}`}
              >
                <h4 className="text-sm font-semibold text-blue-800 mb-4 uppercase tracking-wider">
                  {section.title}
                </h4>
                <ul className="space-y-3">
                  {section.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-sm text-blue-500 hover:text-red-500 transition-colors duration-200 inline-block"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
