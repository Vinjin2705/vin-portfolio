import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { DynamicIslandProvider } from "@/context/DynamicIslandContext";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <DynamicIslandProvider>
      <App />
    </DynamicIslandProvider>
  </StrictMode>,
);
