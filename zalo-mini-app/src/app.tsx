import "zmp-ui/zaui.css";
import "./css/app.css";

import { createRoot } from "react-dom/client";
import appConfig from "../app-config.json";
import Layout from "./components/layout";
import { initTheme } from "./lib/theme";

if (!window.APP_CONFIG) {
  window.APP_CONFIG = appConfig;
}

initTheme();

createRoot(document.getElementById("app")!).render(<Layout />);
