"use client";

import Link from "next/link";
import { LogOut } from "lucide-react";

import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { clearAuthSession, getAuthUser } from "@/lib/auth/session";
import { clearInstitutionCache } from "@/lib/institution-context";

type PortalSettingsProps = {
  title: string;
  description: string;
  children?: React.ReactNode;
};

export default function PortalSettings({ title, description, children }: PortalSettingsProps) {
  const user = getAuthUser();

  const signOut = () => {
    clearInstitutionCache();
    clearAuthSession();
    window.location.href = "/auth/login";
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title={title} description={description} />
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            <span className="text-muted-foreground">Name: </span>
            {user?.fullName ?? "—"}
          </p>
          <p>
            <span className="text-muted-foreground">Email: </span>
            {user?.email ?? "—"}
          </p>
        </CardContent>
      </Card>
      {children}
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" asChild>
          <Link href="/">Back to site</Link>
        </Button>
        <Button variant="destructive" onClick={signOut}>
          <LogOut className="mr-2 h-4 w-4" />
          Sign out
        </Button>
      </div>
    </div>
  );
}
