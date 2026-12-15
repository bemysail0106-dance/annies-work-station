# Annie's work station

A small practice project built as a personal creative tool for my own use, primarily on my local computer. This public webpage is an interactive showcase of the workstation.

## Live demo

**[Open Annie's work station](https://bemysail0106-dance.github.io/annies-work-station/)**

## About

Annie's work station is an English-language, browser-based personal creative workstation. The current release is a clickable and editable browser application, not a standalone Windows desktop app.

## Credits and inspiration

The dog in this project is my own pet, Bree. Other visual composition elements are inspired by images and resources found on the internet.

## Run locally

Open `index.html` directly in Chrome or Edge. No dependencies, installation, or build step is required.

You can also start any static HTTP server in this directory and open the corresponding local address. All application resources are stored within the project directory; an internet connection is required only for external tool websites.

## Current features

- A home page, six color-coded folder modules, and a fixed three-row inspiration timeline.
- A unique transparent Bree sticker for each folder, with mouse hover and keyboard focus feedback.
- Individually animated LET'S CREATE letters, with a gentle entrance played only on the first home visit in each browser session. Letters can be dragged, bounced with the keyboard, and reset.
- Horizontal eye tracking on desktop, returning to center when the pointer leaves. Animation stops when the page is hidden. Touch devices, reduced-motion preferences, and asset failures use a static poster.
- A Bree avatar in the top-left corner and matching browser icons. The original asset ZIP remains unchanged.
- Project creation, renaming, switching, and manual stage controls.
- Shared task records between Today's Tasks and Creative Planning, including creation, editing, deletion, date changes, completion, reopening, manually moving overdue tasks to today, and pagination.
- A topic pool, a real monthly content calendar, and brand deal management.
- Tool categories, search, favorites, custom resources, and external links, with individual font licensing reminders.
- Categorized prompt templates, details, and copyable examples. These templates do not represent installed Agent Skills.
- Links, prompts, and text-based asset records for the current project.
- Finished work management and interactive in-app previews, with refresh, expanded view, and external links.
- Retrospective creation, editing, details, related works, and conversion of next actions into traceable tasks.
- Inspiration creation, editing, deletion, day/week/month views, and idempotent conversion into topics while preserving the original inspiration and date.
- Global search, fullscreen mode, browser persistence through `localStorage`, complete text-based JSON export, and validated backup import.

## Data storage

Data is stored only in the current browser and under the current site origin. Opening the app through `file://`, `http://127.0.0.1`, or the public demo creates separate storage spaces, and data is not shared automatically between them. Browser storage is not a Windows disk backup and does not sync across devices or visitors.

**Data → Export full text backup** exports text records and their ID relationships. Import validates the backup and displays a summary first. Confirming a restore exports the current data before replacing it. Corrupted or unsupported backups do not overwrite the current workspace.

## Current scope

This release does not include real local file Blob storage, file-content backups, a standalone Windows window, automatic disk backups, or port-conflict handling. There is currently no waving animation video, and the app does not request nonexistent video files.

## Project files

- `index.html`: Application shell and semantic structure.
- `styles.css`: Colors, desktop grid, folders, responsive layout, and animation.
- `data.js`: English demo data.
- `app.js`: Rendering, interactions, date logic, persistence, backups, letter interactions, and the eye-tracking lifecycle.
- `assets/dog-workbench/`: Bree avatar, icons, six WebP/PNG stickers, static poster, and eye-tracking assets.

## Verified

- Home and primary module layouts at 1280×720 and 1440×900 desktop sizes.
- Task creation and completion, synchronized counts in both task views, and progress recalculation.
- Initial inspiration-to-topic conversion, preservation of the original record, and opening the existing topic on repeated conversion.
- Confirmation of a retrospective next action and creation of a linked task.
- Work previews loading in the central iframe, with independent scrolling in the work area.
- Linked tasks remaining intact after a project rename.
- Tool categories, font licensing reminders, skill details, asset details, and multiple calendar entries on the same date.
- Tasks and completion states persisting after refresh, and global search locating records.
- Actual text backup export, valid backup restoration, automatic export before restoration, and protection against corrupted backups.
- Successful loading of all six unique stickers, with individual checks of hover enlargement and restoration. Keyboard focus and Enter successfully open modules.
- Letter drag release and reset, Enter/Space bounce, and Escape reset. Returning from another module does not replay the entrance.
- Bree's eyes looking left, right, and back to center. The 1280×720 touch mode displays the static poster, and modules open successfully.
- Temporarily removing the eye atlas leaves the complete static poster visible. The asset was restored and normal loading was checked again.
- The public GitHub Pages deployment loads successfully and the Start Creating interaction works.

## Not yet verified

The available browser tool cannot switch `prefers-reduced-motion`, so that mode has been checked in code but not emulated in a live browser. System-level testing has not been performed for `pointercancel`, lost pointer capture, window blur, or touch-based letter dragging. Animation stopping at rest was verified by implementation review rather than browser performance profiling. External website availability inside third-party iframes has not been verified; this does not affect the built-in interactive work previews. A standalone Windows window and disk storage are outside the current release.
