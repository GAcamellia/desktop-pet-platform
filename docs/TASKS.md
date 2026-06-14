# TASKS

## Task 1 - Completed
Initialize Electron + React + TypeScript app.

Requirements:
- [x] Transparent window
- [x] Frameless
- [x] Always on top
- [x] Draggable
- [x] Framer Motion

---

## Task 2 - Completed
Implement pet rendering system.

Requirements:
- [x] Typed pet manifest
- [x] Pet registry
- [x] Layered pet renderer
- [x] State-based frames
- [x] State-based animations
- [x] Example pet pack

---

## Task 3 - Completed
Implement state machine.

States:
- [x] idle
- [x] walk
- [x] sleep
- [x] dragged

Requirements:
- [x] State machine events
- [x] Configurable slower transition timings
- [x] Zustand behavior state store
- [x] Automatic idle/walk/sleep transitions
- [x] Drag start/end integration
- [x] Manual state selection from control panel

---

## Task 4 - Completed
Implement dialogue bubbles.

Requirements:
- [x] Typed dialogue catalog
- [x] State-based dialogue lookup
- [x] Dialogue Zustand store
- [x] Automatic bubble display on state changes
- [x] Timed bubble dismissal
- [x] Framer Motion bubble animation
- [x] Editable dialogue copy in control panel

---

## Task 5 - Completed
Implement pet creator UI.

Requirements:
- [x] Pet creator form
- [x] Name and species editing
- [x] Color palette editing
- [x] Cat, dog, penguin, rabbit, and bear templates
- [x] Local image upload pet creation
- [x] Live pet preview
- [x] Save custom pets locally
- [x] Edit saved custom pets
- [x] Delete saved custom pets
- [x] Select custom pets from control panel
- [x] Create pet series
- [x] Store multiple pets per series
- [x] Resize desktop pet from control panel
- [x] Upload separate images for multiple pet states
- [x] Preserve uploaded image aspect ratio for image pets
- [x] Add custom pet states from creator
- [x] Fix saved state image switching for custom states
- [x] Expand desktop pet size range
- [x] Rework control panel into app-style pages
- [x] Move pets between series from the pet pack
- [x] Let transparent pet window pass mouse events through empty space
- [x] Polish control panel visuals and hide native menu bar
- [x] Customize control panel background, accent, name, subtitle, and avatar

---

## Task 6 - Completed
Implement emotion system.

Requirements:
- [x] Persistent emotion store
- [x] Mood derivation from happiness, energy, affection, and stress
- [x] Timed emotion changes based on current pet state
- [x] Drag interaction emotion effects
- [x] Mood-driven happy, sleepy, and angry state previews
- [x] Control panel emotion dashboard
- [x] Manual emotion testing controls

---

## Task 7 - Completed
Implement AI dialogue.

Requirements:
- [x] AI dialogue settings store
- [x] OpenAI-compatible base URL, model, API key, and temperature settings
- [x] Local editable dialogue fallback
- [x] Per-pet personality prompt editing
- [x] Main-process AI request IPC bridge
- [x] State-triggered AI dialogue generation
- [x] Quick interaction AI dialogue generation

---

## Task 8 - Completed
Implement pet pack import and export.

Requirements:
- [x] Export current pet as a portable pet pack JSON
- [x] Export current series with all pets in that series
- [x] Include pet manifests, uploaded images, custom states, dialogue catalogs, and personality prompts
- [x] Import pet pack JSON from the control panel
- [x] Generate new ids and names on import to avoid overwriting existing pets
- [x] Restore imported dialogue and personality data for imported pets
- [x] Rename existing series and pets from the pet pack page
- [x] Export cute PNG share cards for current pet and current series
- [x] Show every pet state image in exported series PNG cards

---

## Task 9 - Completed
Implement local pet marketplace foundation.

Requirements:
- [x] Add a Marketplace page to the app-style control panel navigation
- [x] Show featured cat, dog, penguin, rabbit, and bear template cards
- [x] Install template pets into a local marketplace series
- [x] Install exported JSON pet packs from the marketplace page
- [x] Show an installed series gallery with pet counts and names
- [x] Keep mobile navigation responsive with the new page entry
- [x] Add local custom marketplace entries from the Marketplace page
- [x] Store custom entry title, author, description, tags, version, cover, and bound JSON pack
- [x] Install bound JSON packs from custom marketplace cards
- [x] Create a usable image pet from a custom marketplace card cover when no JSON pack is bound
- [x] Reuse local background cutout when uploading or creating pets from marketplace covers
- [x] Make series switching more consistent when series and active pet differ
- [x] Delete custom series from the Pet Pack page while preserving pets by moving them to the default series
- [x] Delete custom pets from the Pet Pack page
- [x] Auto-save uploaded image pets and state images into the pet pack so they persist unless deleted
- [x] Clear the creator after saving a new pet so the next creation starts fresh
- [x] Open the creator from Pet Pack pet clicks to show and edit all states for that pet
