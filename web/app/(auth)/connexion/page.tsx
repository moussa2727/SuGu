"use client";

import { useRouter } from "next/navigation";
import { LoginForm } from "@/src/components/auth/LoginForm";
import { useAuthStore } from "@/src/stores/auth.store";

export default function Connexion() {
  const router = useRouter();
  const { user } = useAuthStore();

  const handleSuccess = () => {
    // Redirection basée sur le rôle après connexion
    if (user?.role === "ADMIN") {
      router.push("/administrators/analytics");
    } else if (user?.role === "MANAGER") {
      router.push("/managers/analytics");
    } else {
      router.push("/");
    }
  };

  const handleError = (error: string) => {
    console.error("Erreur de connexion:", error);
  };

  return <LoginForm onSuccess={handleSuccess} onError={handleError} />;
}
