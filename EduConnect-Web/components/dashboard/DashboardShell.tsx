export default function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="dashboard-theme mx-auto w-full max-w-[1600px] space-y-8 px-0 pb-10 font-[var(--font-dashboard)]">
      {children}
    </div>
  );
}
