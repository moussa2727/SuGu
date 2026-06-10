import { ForgotPasswordForm } from "@/src/components/auth/ForgotPasswordForm";
import router from "next/router";

const handleSuccess = () => {
  // Redirection après inscription réussie
  router.push("/reinitialisation-mot-de-passe");
};

export default function MotDePasseOublie() {
  return <ForgotPasswordForm onSuccess={handleSuccess} />;
}
