export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(date));
}

export function shortId(id: string): string {
  return id.slice(0, 8);
}

export const PROVIDER_LABELS: Record<string, string> = {
  GOOGLE: "Google",
  MICROSOFT: "Microsoft",
};