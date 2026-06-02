import Link from "next/link";
import { Smartphone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function UseMobileAppPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-5xl items-center p-6">
      <div className="grid w-full gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <Card className="text-center shadow-sm">
        <CardHeader>
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
            <Smartphone className="h-7 w-7 text-primary" />
          </div>
          <CardTitle>Students use the EduConnect mobile app</CardTitle>
          <CardDescription>
            The learner stack lives in the backend, but the web portal intentionally routes students to mobile.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button asChild variant="outline">
            <Link href="/">Back to home</Link>
          </Button>
          <Button asChild>
            <Link href="/auth/login">Staff sign in</Link>
          </Button>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle>Backend learner features</CardTitle>
              <CardDescription>Implemented in the API, surfaced on mobile-first flows.</CardDescription>
            </div>
            <Badge variant="secondary">Learner only</Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {[
            ["Enrollment", "Browse courses and enroll."],
            ["Payments", "Initiate and complete payments."],
            ["Progress", "Track learning progress and milestones."],
            ["Assessments", "Take quizzes and submit work."],
            ["Certificates", "Verify and download credentials."],
            ["Recommendations", "Personalized course suggestions."],
          ].map(([title, description]) => (
            <div key={title} className="rounded-2xl border border-border bg-muted/20 p-4 text-left">
              <p className="font-medium">{title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{description}</p>
            </div>
          ))}
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
