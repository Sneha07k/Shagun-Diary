// Plan B sign-in: instead of Cognito, each person picks a name on their own device.
// The id is saved in the browser and sent to the local API as X-User-Id.
const ID_KEY = "devUserId";
const NAME_KEY = "devUserName";
const PEOPLE_KEY = "knownPeople";
// start-local sets this as the default user; a person picked in the app wins over it.
const ENV_USER = import.meta.env.VITE_DEV_USER_ID;

export const currentUserId = () => localStorage.getItem(ID_KEY) || ENV_USER || "";
export const currentUserName = () => localStorage.getItem(NAME_KEY) || ENV_USER || "";

export function knownPeople() {
  try {
    return JSON.parse(localStorage.getItem(PEOPLE_KEY) || "[]");
  } catch {
    return [];
  }
}

// Header values must be plain ASCII, so names in other scripts get a short hashed id.
function toId(name) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  if (slug) return slug;
  let hash = 5381;
  for (const ch of name) hash = (hash * 33 + ch.codePointAt(0)) >>> 0;
  return `user-${hash.toString(36)}`;
}

// Returns the id, or null when the name is empty.
export function chooseUser(name) {
  const clean = name.trim();
  if (!clean) return null;
  const id = toId(clean);
  localStorage.setItem(ID_KEY, id);
  localStorage.setItem(NAME_KEY, clean);
  const others = knownPeople().filter((p) => p.id !== id);
  localStorage.setItem(PEOPLE_KEY, JSON.stringify([{ id, name: clean }, ...others].slice(0, 8)));
  return id;
}