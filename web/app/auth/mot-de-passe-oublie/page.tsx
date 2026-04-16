import { ForgotPasswordForm } from "../../../src/components/auth/ForgotPasswordForm";
import { AuthProvider } from "../../../src/contexts/AuthContext";

export default function MotDePasseOublie() {
  return (
    <AuthProvider>
      <ForgotPasswordForm />
    </AuthProvider>
  );
}
