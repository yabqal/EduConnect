"use client";

import Link from "next/link";

import PortalSettings from "@/components/settings/PortalSettings";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function AdminSettingsPage() {
  return (
    <PortalSettings
      title="Settings"
      description="Admin account and platform shortcuts."
    >
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Administration</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button variant="outline" asChild size="sm">
            <Link href="/admin/users">Manage users</Link>
          </Button>
          <Button variant="outline" asChild size="sm">
            <Link href="/admin/institutions">Institution queue</Link>
          </Button>
        </CardContent>
      </Card>
    </PortalSettings>
  );
}
