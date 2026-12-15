# Folio

A minimal, **Apple + Notion-inspired** nested task dashboard built natively for **macOS (Apple Silicon — M1 / M2 / M3 / M4)**.

In Folio, **every task is also a folder**. Start with a simple to-do, or click into any task to turn it into a full Notion-style workspace with infinitely nested subtasks, deadlines, priorities, tags, rich notes, and custom properties — all stored locally and offline on your Mac.

---

## Key Features

- **Board, Table & Details Views** — Switch seamlessly between a Kanban-style **Board** (with drag-and-drop columns), a structured **Table**, and a focused **Details** view inside any task or top-level workspace.
- **Infinitely Nestable Task Folders** — Every task acts as a folder. Click any task to open it as a dedicated page with breadcrumb navigation, its own subtasks, properties, and notes.
- **Deadlines, Priorities & Tags** — Track due dates (with automatic Today, Upcoming, and Overdue smart views), set priority levels, and organize work with color-coded tags.
- **Notes & Custom "+ Add more info" Fields** — Attach long-form notes and add custom key-value properties (links, owners, estimates, references, etc.) to any task using **+ Add more info**.
- **Light, Dark & System Themes** — Native macOS vibrancy, hidden inset titlebar with traffic-light integration, and automatic Light / Dark / System appearance switching.
- **Local-First, Offline JSON Storage** — No account or cloud required. Tasks are automatically saved locally to `~/Library/Application Support/Folio/tasks.json` in Electron (with `localStorage` fallback when previewed in a browser).

---

## Download & Install on Mac (M1 / M2 / M3 / M4)

### Option 1: Direct Download (Recommended)

No Terminal or Node.js required:

1. Go to the [**Latest Release on GitHub**](https://github.com/amirhariri97/folio-tasks/releases/latest) and download **`Folio-1.0.0-arm64.dmg`**.
2. Open the downloaded `.dmg` file and drag **Folio** into your **Applications** folder.
3. Launch **Folio** from **Applications** or Spotlight.

> **macOS Gatekeeper Tip (First Launch):**
> Because Folio is distributed as an unsigned ad-hoc build without an Apple Developer certificate, macOS may show a warning the first time you open it:
> 1. **Right-click (Control-click)** `Folio.app` in **Applications** and choose **Open**.
> 2. Click **Open** in the confirmation dialog.
> (You only need to do this once.)

### Option 2: Build from Source

#### Prerequisites

- **macOS** on Apple Silicon (M1, M2, M3, or M4)
- **Node.js 18+** (includes `npm`) — install from [nodejs.org](https://nodejs.org/) or via Homebrew (`brew install node`)
- **Git** — preinstalled with Xcode Command Line Tools (`xcode-select --install`)

#### Step-by-Step Build & Install

1. **Clone the repository:**

   ```bash
   git clone https://github.com/amirhariri97/folio-tasks.git
   cd folio-tasks
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Build the macOS Apple Silicon (`.dmg`) installer:**

   ```bash
   npm run dist:mac
   ```

4. **Install Folio into Applications:**
   - Open `release/Folio-1.0.0-arm64.dmg` in Finder (or run `open release/Folio-1.0.0-arm64.dmg`).
   - Drag **Folio** into your **Applications** folder.
   - Launch **Folio** from Applications or Spotlight (using the Gatekeeper tip above if prompted on first launch).

---

## Running in Development Mode

To run the full Electron desktop app with hot reload:

```bash
npm install
npm run dev
```

To run only the Vite web frontend in your browser:

```bash
npm run dev:vite
```

To type-check and build production assets without packaging a `.dmg`:

```bash
npm run typecheck
npm run build
```

---

## How to Use Folio

- **Create a task:** Press `⌘N` (or click **New Task**) to open the Spotlight-style Quick Add modal and add a task to the current workspace or any folder.
- **Open any task as a folder:** Click a task's title or row to dive into its dedicated folder page. Use the top breadcrumb trail to jump back up any level.
- **Nest subtasks:** Inside any task folder, add subtasks just like top-level tasks—and click into those subtasks to nest as deeply as you need.
- **Organize on the Board:** Switch to **Board** view and drag task cards between status columns (`To Do`, `In Progress`, `Done`) to update progress instantly.
- **Add deadlines, notes & custom properties:** Open any task to set a due date, priority, tags, and free-form notes, or click **+ Add more info** to attach custom fields.
- **Filter & search:** Use the sidebar smart views (**Dashboard**, **Today**, **Upcoming**, **Overdue**, **Completed**) or press `⌘K` to search across all nested tasks.

### Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `⌘N` | Open Quick Add modal to create a new task |
| `⌘K` | Focus live search across all tasks and folders |
| `Esc` | Close active modal or clear search |

---

## Tech Stack

- **Desktop Runtime:** Electron 33 + `electron-builder` (macOS `arm64` `.dmg` & `.zip`)
- **Frontend:** React 18, TypeScript 5, Vite 6
- **Icons:** Lucide React
- **Styling:** Custom CSS design tokens with Apple + Notion-inspired Light / Dark / System theming
- **Storage:** Local JSON persistence via Electron IPC (`app.getPath('userData')/tasks.json`)

## Project Structure

```text
folio-tasks/
├── build/
│   ├── electron-builder.yml   # macOS arm64 DMG/ZIP packaging config
│   └── icon.png               # macOS application icon
├── electron/
│   ├── main.ts                # Electron main process, native menu & JSON storage IPC
│   └── preload.ts             # Context-isolated preload bridge (window.folioAPI)
├── src/
│   ├── components/
│   │   ├── DashboardView.tsx  # Smart views, Board / Table switching & drag-and-drop
│   │   ├── TaskFolderView.tsx # Nested task folder page, notes & "+ Add more info" fields
│   │   ├── TaskRow.tsx        # Reusable task row / card item
│   │   ├── QuickAddModal.tsx  # Spotlight-style Cmd+N task creation modal
│   │   ├── Sidebar.tsx        # Navigation tree, smart filters & theme switcher
│   │   ├── TopBar.tsx         # Breadcrumbs, view switcher & Cmd+K search
│   │   └── views.css          # Component & view layout styles
│   ├── store/
│   │   └── taskStore.ts       # React Context state + IPC / localStorage persistence
│   ├── styles/
│   │   └── theme.css          # Light / Dark / System CSS variables & typography
│   ├── types/
│   │   └── task.ts            # Shared Task domain models & IPC types
│   ├── utils/
│   │   └── dateUtils.ts       # Due-date formatting and Today/Upcoming/Overdue helpers
│   ├── App.tsx                # Root layout & global keyboard shortcuts
│   └── main.tsx               # React entry point
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## License

MIT
