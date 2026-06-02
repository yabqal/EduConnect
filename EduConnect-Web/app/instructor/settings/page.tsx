"use client";

import Link from "next/link";

import PortalSettings from "@/components/settings/PortalSettings";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function InstructorSettingsPage() {
  return (
    <PortalSettings title="Settings" description="Instructor account preferences.">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Teaching</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button variant="outline" asChild size="sm">
            <Link href="/instructor/affiliation">Institution affiliation</Link>
          </Button>
          <Button variant="outline" asChild size="sm">
            <Link href="/instructor/courses">My courses</Link>
          </Button>
        </CardContent>
      </Card>
    </PortalSettings>
  );
}
