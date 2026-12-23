import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { installLocale } from "./i18n/core";
import { ToastProvider } from "./toast";
import { installMotionTokens } from "./animation";
import "./index.css";
import "./workspace-minimal.css";

installLocale();
installMotionTokens();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ToastProvider>
      <App />
    </ToastProvider>
  </React.StrictMode>,
);
