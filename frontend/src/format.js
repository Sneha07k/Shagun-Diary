export const rupees = (n) => "\u20B9" + Number(n || 0).toLocaleString("en-IN");

export const shortDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";
// "Return" = they gave us more than we gave them (we owe a return gift).
// "Ahead" = we gave more than we received. Balance is received minus given.
export function balanceChip(balance) {
  const b = Number(balance || 0);
  if (b > 0) return { tone: "return", label: `Return ${rupees(b)}` };
  if (b < 0) return { tone: "ahead", label: `Ahead ${rupees(-b)}` };
  return { tone: "settled", label: "Settled" };
}

export function initials(name) {
  const parts = String(name || "").replace(/\(.*?\)/g, "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const second = parts.length > 1 ? parts[1][0] : "";
  return (parts[0][0] + second).toUpperCase();
}