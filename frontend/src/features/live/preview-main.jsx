import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import "../../index.css";
import PreviewApp from "./PreviewApp";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <MemoryRouter>
      <PreviewApp />
    </MemoryRouter>
  </StrictMode>
);
