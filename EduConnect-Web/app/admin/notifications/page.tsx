import PageHeader from "@/components/shared/PageHeader";
import NotificationCenter from "@/components/shared/NotificationCenter";

export default function AdminNotificationsPage() {
  return (
    <div>
      <PageHeader title="Notifications" description="Platform alerts, approvals, and system messages." />
      <NotificationCenter />
    </div>
  );
}