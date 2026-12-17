import DashboardShell from "@/components/DashboardShell";
export default function Layout({ children }) {
  return <DashboardShell adminOnly>{children}</DashboardShell>;
}
