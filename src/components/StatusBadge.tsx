// Maps an API status string to a translated label + tone. Status keys live in
// the shared catalogs under `status.*`.
import { Chip } from "./ui";
import { useT } from "@/i18n";

const TONE: Record<string, "default" | "accent" | "success" | "danger" | "warning"> = {
  approved: "success",
  open: "success",
  confirmed: "accent",
  checked_in: "accent",
  completed: "success",
  filled: "default",
  closed: "default",
  pending: "warning",
  applied: "warning",
  suspended: "danger",
  canceled: "danger",
  noshow: "danger",
  rejected: "danger",
  withdrawn: "default",
};

export function StatusBadge({ status }: { status: string }) {
  const t = useT();
  const key = `status.${status}`;
  const label = t(key);
  return <Chip label={label === key ? status : label} tone={TONE[status] ?? "default"} />;
}
