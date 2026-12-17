export const rupees = (n) => "\u20B9" + Number(n || 0).toLocaleString("en-IN");

export const shortDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";