import { Suspense } from "react";

import LoginForm from "@/components/auth/LoginForm";
import { Skeleton } from "@/components/ui/skeleton";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center p-8">
          <Skeleton className="h-64 w-full max-w-md" />
        </div>
      }
    >
      <div className="flex min-h-screen items-center justify-center">
        <LoginForm />
      </div>
      
    </Suspense>
  );
}
