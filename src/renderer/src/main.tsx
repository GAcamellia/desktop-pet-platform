import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import { getRendererView, RendererView } from "./app/rendererView";
import "./styles/global.css";

const rendererView = getRendererView();
document.documentElement.dataset.view = rendererView;
document.body.dataset.view = rendererView;
document.title = rendererView === RendererView.ControlPanel ? "桌面萌宠后台" : "";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
