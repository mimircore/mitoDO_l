import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "react-hot-toast";
import App from "./App";
import { ThemeProvider } from "./hooks/useTheme";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <App />
      <Toaster
        position="top-center"
        gutter={10}
        toastOptions={{
          duration: 3500,
          style: {
            background: "var(--toast-bg, #EDD5B0)",
            color: "var(--toast-fg, #2D1B0E)",
            border: "1px solid var(--toast-border, #C68642)",
            borderRadius: "14px",
            fontFamily: "Inter, sans-serif",
            fontSize: "14px",
            fontWeight: 500,
            boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
          },
          success: {
            iconTheme: { primary: "#4CAF50", secondary: "#fff" },
          },
          error: {
            iconTheme: { primary: "#7B2D26", secondary: "#fff" },
            style: {
              background: "var(--toast-error-bg, #FDF0EF)",
              border: "1px solid #7B2D26",
            },
          },
        }}
      />
    </ThemeProvider>
  </StrictMode>
);

