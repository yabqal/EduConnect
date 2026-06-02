import PageHeader from "@/components/shared/PageHeader";
import NotificationCenter from "@/components/shared/NotificationCenter";

export default function InstructorNotificationsPage() {
  return (
    <div>
      <PageHeader title="Notifications" description="Assignments, grading, session, and portal messages." />
      <NotificationCenter />
    </div>
  );
}