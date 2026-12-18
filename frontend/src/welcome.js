// The welcome page is shown once per browser, to first-time visitors. Clicking "Get started" remembers that.
const KEY = "welcomeSeen";

export const welcomeSeen = () => localStorage.getItem(KEY) === "1";
export const markWelcomeSeen = () => localStorage.setItem(KEY, "1");
