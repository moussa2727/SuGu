import { Suspense } from "react";
import { AuthLoader } from "../../src/components/shared/auth-loader";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Suspense fallback={<AuthLoader />}>{children}</Suspense>;
}
