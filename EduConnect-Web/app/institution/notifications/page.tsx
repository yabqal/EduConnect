import PageHeader from "@/components/shared/PageHeader";
import NotificationCenter from "@/components/shared/NotificationCenter";

export default function InstitutionNotificationsPage() {
  return (
    <div>
      <PageHeader title="Notifications" description="Verification updates, course alerts, and portal messages." />
      <NotificationCenter />
    </div>
  );
}