# Desktop Pet Platform

AI-driven customizable desktop pet platform.

## Start Development

```bash
npm install
npm run dev
```

## Current Milestone

Task 1 initializes an Electron + React + TypeScript desktop pet shell with:

- Transparent frameless window
- Always-on-top desktop pet window
- Pointer-driven window dragging
- Framer Motion idle animation
- Zustand-powered window state
- In-pet button for opening the control panel

Task 2 adds the pet rendering foundation:

- Typed pet manifests
- Built-in pet registry
- Layered renderer driven by state and emotion frames
- Example `pets/neko` pet pack

The control panel view opens in a separate Electron window and starts with pet pack and update status management.

Task 3 adds a runtime state machine for `idle`, `walk`, `sleep`, and `dragged` behavior.

Task 4 adds state-triggered dialogue bubbles with timed dismissal.

The control panel can manually preview pet states and edit state-based dialogue copy.

Task 5 adds a pet creator UI for custom names, species, colors, templates, local image uploads with automatic local background cutout, previews, local saves, edits, and deletes.

The control panel view is scrollable on smaller windows while the desktop pet window stays transparent and fixed-size.

Pet management now supports user-created series, multiple pets per series, and a persisted desktop pet size slider.

Image-based pet packs can also upload separate pictures for idle, walk, sleep, happy, angry, and dragged states.

Uploaded image pets now keep the uploaded image aspect ratio, and the creator can add custom states beyond the built-in list.

The control panel now uses app-style navigation pages for Home, Pet Pack, Creator, Dialogue, and Settings. Pet size can be adjusted from 45% to 300%.

The Pet Pack page can move pets between series; built-in pets use persisted series overrides while custom pets update their own series id.

The transparent desktop pet window now passes mouse input through empty space, and the control panel has a cleaner app-style visual polish without the native menu bar.

The Settings page can customize the control panel background color, accent color, name, subtitle, avatar text, and uploaded avatar image.

Task 6 adds a persistent emotion system with happiness, energy, affection, stress, mood derivation, drag interaction effects, mood-driven state previews, and a Home page emotion dashboard.

Task 7 adds AI dialogue foundations with configurable OpenAI-compatible endpoint settings, per-pet personality prompts, local dialogue fallback, state-triggered generation, and quick-interaction generated speech.

Task 8 adds pet pack import/export from the Pet Pack page. Users can export the current pet or the current series as a JSON pack containing manifests, uploaded images, custom states, dialogue copy, and personality prompts. Imported packs create new ids and names to avoid overwriting existing pets. Existing series and pets can also be renamed from the Pet Pack page. Pet packs can additionally export cute PNG share cards; series cards show every state image for each pet.

Task 9 adds a local Marketplace page with featured template pet cards, one-click template installation into a local marketplace series, local JSON pet pack installation, and an installed series gallery. Users can also create custom local marketplace entries with title, author, description, tags, version, cover image, and a bound JSON pet pack that can be installed from its card. The Pet Pack page now supports deleting custom pets and custom series, and series deletion preserves pets by moving them back to the default series. Uploaded image pets and their state images are auto-saved into the pet pack so they persist until explicitly deleted. The creator clears after saving a new pet, and selecting a pet from the Pet Pack page opens the creator with all states ready to edit.

## Project Docs

Read `docs/` before starting each task, then complete `docs/TASKS.md` one task at a time.
