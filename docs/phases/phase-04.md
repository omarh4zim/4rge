# Phase 4: Monaco Editor, Dart Syntax & Workspace State Engine

**Goal:** Establish the interactive coding environment, connect the code editor to the live preview, and manage workspace state.

## Task List

| ID      | Task                    | Owner             | Dependencies | Status | DoD                                                                                        |
| ------- | ----------------------- | ----------------- | ------------ | ------ | ------------------------------------------------------------------------------------------ |
| **4.1** | Setup Monaco Editor     | frontend-engineer | None         | ✅     | `@monaco-editor/react` installed, Dart syntax registered, matching dark theme.             |
| **4.2** | Markdown Instructions   | frontend-engineer | None         | ✅     | `react-markdown` installed and used to render task instructions cleanly in the left panel. |
| **4.3** | Workspace State Engine  | frontend-engineer | None         | ✅     | Zustand store created for managing active code, execution status, and mobile layout tabs.  |
| **4.4** | FlutterLite Integration | frontend-engineer | 4.1, 4.3     | ✅     | Phone preview connected to Monaco editor using `spikes/s1-flutterlite` logic.              |

## Notes

- Ensure FlutterLite parses the active code dynamically and updates the Android UI frame.
