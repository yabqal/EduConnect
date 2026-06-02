import UsersTable from "@/components/admin/UsersTable";
import PageHeader from "@/components/shared/PageHeader";

export default function AdminUsersPage() {
  return (
    <div>
      <PageHeader title="User management" description="Search, change roles, activate, reset passwords." />
      <div id="create-admin">
        <UsersTable />
      </div>
    </div>
  );
}
