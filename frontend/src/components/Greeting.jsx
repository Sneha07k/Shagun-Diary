import { currentUserName } from "../identity";

// "Namaste, Tanishka ji" plus today's date. The name is whoever picked themselves on /login.
export default function Greeting() {
  const raw = currentUserName();
  const name = raw && raw !== "demo-user" ? raw : "";
  const date = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return (
    <div className="greeting">
      <span className="greeting-date">{date}</span>
      <h2 className="greeting-hello">{name ? `Namaste, ${name} ji` : "Namaste"}</h2>
    </div>
  );
}