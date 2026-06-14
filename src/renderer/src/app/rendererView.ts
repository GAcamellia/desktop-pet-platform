export enum RendererView {
  Pet = "pet",
  ControlPanel = "control-panel"
}

export const getRendererView = (): RendererView => {
  const view = new URLSearchParams(window.location.search).get("view");
  return view === RendererView.ControlPanel ? RendererView.ControlPanel : RendererView.Pet;
};
