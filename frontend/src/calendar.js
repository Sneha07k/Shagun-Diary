// Shared by the Calendar screen and the home-screen reminder.
export const KINDS = {
  wedding: { label: "Wedding (shaadi)", icon: "\uD83D\uDC8D" },
  engagement: { label: "Engagement (sagai)", icon: "\uD83D\uDC90" },
  birthday: { label: "Birthday", icon: "\uD83C\uDF82" },
  anniversary: { label: "Anniversary", icon: "\uD83D\uDC9E" },
  griha_pravesh: { label: "Griha pravesh", icon: "\uD83C\uDFE0" },
  mundan: { label: "Mundan", icon: "\u2702\uFE0F" },
  naming: { label: "Naamkaran", icon: "\uD83D\uDC76" },
  festival: { label: "Festival", icon: "\uD83E\uDE94" },
  other: { label: "Other function", icon: "\uD83D\uDCC5" },
};

export function whenText(days) {
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days > 1) return `In ${days} days`;
  if (days === -1) return "Yesterday";
  return `${-days} days ago`;
}
