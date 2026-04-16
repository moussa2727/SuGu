import { RegisterForm } from "../../../src/components/auth/RegisterForm";
import { AuthProvider } from "../../../src/contexts/AuthContext";

export default function Inscription() {
  return (
    <AuthProvider>
      <RegisterForm />
    </AuthProvider>
  );
}
