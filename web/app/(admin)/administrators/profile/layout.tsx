import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SuGu - Mon Profil Administrateur',
  description: 'Gérez vos informations de profil et paramètres',
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
  icons: {
    icon: '/favicon.png',
  },
};

export default function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
