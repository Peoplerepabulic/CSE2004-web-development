import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-600.css";
import App from "./App";
import "./garden.css";
import "./editor.css";
import "./zen.css";
import "./water-sound.css";
import "./atmosphere.css";
import "./almanac.css";
import "./immersive.css";
import "./responsive-fixes.css";
import "./weather-shortcut.css";
import "./dock-polish.css";
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
