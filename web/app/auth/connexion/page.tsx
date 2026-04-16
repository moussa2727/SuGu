import { LoginForm } from "../../../src/components/auth/LoginForm";
import { AuthProvider } from "../../../src/contexts/AuthContext";

export default function Connexion() {
  return (
    <AuthProvider>
      <LoginForm />
    </AuthProvider>
  );
}
