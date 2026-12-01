import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App.tsx";
import { AppDepsProvider } from "./presentation/AppDepsContext";
import { createAppDeps } from "./presentation/createAppDeps";

const appDeps = createAppDeps();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AppDepsProvider deps={appDeps}>
        <App />
      </AppDepsProvider>
    </BrowserRouter>
  </StrictMode>,
);
