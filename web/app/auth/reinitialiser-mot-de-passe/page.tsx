import { Suspense } from "react";
import { ResetPasswordForm } from "../../../src/components/auth/ResetPasswordForm";
import { AuthProvider } from "../../../src/contexts/AuthContext";

export default function ReinitialiserMotDePasse() {
  return (
    <AuthProvider>
      <Suspense fallback={<div>Chargement...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </AuthProvider>
  );
}
