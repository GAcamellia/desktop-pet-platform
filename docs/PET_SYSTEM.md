# Pet System

pets/
  neko/
    config.json
    dialogue.json
    personality.txt
    emotions.json
    animations/

## Config Example

{
  "name": "Mochi",
  "species": "cat",
  "defaultEmotion": "happy"
}

## Supported States
- idle
- walk
- sleep
- happy
- angry
- dragged

## Renderer

Task 2 adds a typed layered renderer in `src/renderer/src/pet/`.

- `types.ts` defines pet states, emotions, layers, frames, animations, and manifests.
- `registry.ts` exposes built-in pets by id.
- `components/PetRenderer.tsx` renders a pet from a manifest instead of a one-off component.
- `rendering/resolvePetRender.ts` resolves frame, animation, and visible layers for the current state.

## State Machine

Task 3 adds `src/renderer/src/pet/stateMachine/`.

- `petStateMachine.ts` handles `tick`, `drag-start`, `drag-end`, and forced state events.
- `petStateMachineConfig.ts` externalizes transition timings and weighted next-state rules.
- `usePetStateMachine` starts the runtime tick loop for the desktop pet.
- `useWindowDrag` dispatches state events so dragging is part of pet behavior, not just window chrome.

## Dialogue

Task 4 adds `src/renderer/src/dialogue/`.

- Dialogue catalogs are keyed by pet id and state.
- `useDialogueSystem` listens to state changes and opens a bubble with matching text.
- `dialogueStore` stores the active bubble and dismisses it after the configured display time.
- `DialogueBubble` renders the animated desktop bubble above the pet.
- Dialogue copy is editable from the control panel and persists in `localStorage`.
- Manual state selection is available from the control panel for previewing built-in and custom states.

## Pet Creator

Task 5 adds a control panel creator UI.

- Custom pets are generated from the default layered renderer manifest.
- Pets can be grouped into user-created series, and each series can contain multiple pets.
- Pets can be moved between series from the pet pack page, including built-in pets through persisted series overrides.
- Cat, dog, penguin, rabbit, and bear templates are available.
- Local image upload can create an image-based desktop pet and runs a local automatic background cutout before saving.
- Image-based pets can attach separate uploaded images per state, with fallback to the default uploaded image.
- Uploaded image pets derive their renderer aspect ratio from the uploaded image instead of the built-in pet template.
- Custom pet states can be added from the creator and can each receive their own uploaded state image.
- State image rendering now resolves images by the requested state first, so custom states can be saved and manually switched.
- Name, species, and palette fields can be edited with a live preview.
- Saved custom pets persist in `localStorage` and appear in the pet pack list.
- Saved custom pets can be edited or deleted from the creator panel.
- Pet selection is synchronized across Electron windows so the desktop pet can switch without restarting.
- Desktop pet display size is persisted and synchronized to the Electron pet window size, with a wider 45% to 300% range.
- The control panel uses an app-style navigation shell with Home, Pet Pack, Creator, Dialogue, and Settings pages.
- The transparent pet window enables mouse passthrough outside the pet body and pet controls so desktop work remains clickable.
- The control panel hides the native menu bar and uses a cleaner app-style visual pass.
- Control panel personalization persists the background color, accent color, name, subtitle, avatar text, and avatar image locally.

## Emotion System

Task 6 adds `src/renderer/src/emotion/` and `petEmotionStore`.

- Emotion data tracks happiness, energy, affection, and stress.
- Mood is derived as happy, calm, sleepy, or angry from the current emotion metrics.
- Emotion data persists in `localStorage` and syncs between the desktop pet and control panel.
- The desktop pet window ticks emotion changes based on the current state.
- Dragging affects stress and energy so repeated interaction has visible consequences.
- Happy, sleepy, and angry moods can temporarily preview matching render states.
- The Home page shows an emotion dashboard with sliders and quick test actions.

## AI Dialogue

Task 7 adds `src/renderer/src/aiDialogue/`, `aiDialogueSettingsStore`, and `petPersonalityStore`.

- AI dialogue can be enabled from the Dialogue page.
- Users can configure an OpenAI-compatible base URL, model, API key, and generation temperature.
- Each pet has an editable personality prompt used to shape generated lines.
- The desktop pet asks the main process to generate dialogue through IPC, avoiding renderer CORS issues.
- State changes and quick interactions try AI dialogue first when enabled.
- Local editable dialogue remains available as a fallback when AI is disabled, unconfigured, or unavailable.
