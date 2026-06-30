// Turn an unknown thrown value (usually ApiError) into a user-facing message,
// preferring the server's message and falling back to translated generics.
import { ApiError } from "@/lib/api/client";
import { useT } from "@/i18n";

export function useErrorMessage(): (err: unknown) => string {
  const t = useT();
  return (err: unknown) => {
    if (err instanceof ApiError) {
      if (err.code === "network_error") return t("errors.network");
      if (err.status === 401) return t("errors.unauthorized");
      return err.message || t("errors.generic");
    }
    return t("errors.generic");
  };
}
