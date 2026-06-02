"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Copy } from "lucide-react";

import PortalSettings from "@/components/settings/PortalSettings";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { INSTITUTION_STATUS_LABELS } from "@/lib/api/enums";
import { fetchMyInstitution, type InstitutionProfile } from "@/lib/api/institution";
import { getCachedInstitutionProfile, setCachedInstitutionProfile } from "@/lib/institution-context";

export default function InstitutionSettingsPage() {
  const [profile, setProfile] = useState<InstitutionProfile | null>(() => getCachedInstitutionProfile());

  useEffect(() => {
    if (profile) return;
    let mounted = true;
    fetchMyInstitution()
      .then((p) => {
        if (!mounted) return;
        setCachedInstitutionProfile(p);
        setProfile(p);
      })
      .catch(() => {
        if (mounted) setProfile(null);
      });
    return () => {
      mounted = false;
    };
  }, [profile]);

  const copyProfileId = async () => {
    if (!profile?.profileId) return;
    try {
      await navigator.clipboard.writeText(profile.profileId);
      toast.success("Institution profile ID copied");
    } catch {
      toast.error("Copy failed");
    }
  };

  return (
    <PortalSettings
      title="Settings"
      description="Institution profile and ID for instructor affiliation."
    >
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Institution profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {profile ? (
            <>
              <p>
                <span className="text-muted-foreground">Organization: </span>
                {profile.organizationName}
              </p>
              <p>
                <span className="text-muted-foreground">Status: </span>
                <Badge variant="outline" className="ml-1">
                  {INSTITUTION_STATUS_LABELS[profile.status]}
                </Badge>
              </p>
              <p className="font-mono text-xs break-all text-foreground">{profile.profileId}</p>
              <p className="text-muted-foreground">
                Share this ID with instructors so they can request affiliation.
              </p>
              <Button type="button" variant="outline" size="sm" onClick={copyProfileId}>
                <Copy className="mr-2 h-4 w-4" />
                Copy profile ID
              </Button>
            </>
          ) : (
            <p className="text-muted-foreground">No institution profile loaded yet.</p>
          )}
        </CardContent>
      </Card>
    </PortalSettings>
  );
}
