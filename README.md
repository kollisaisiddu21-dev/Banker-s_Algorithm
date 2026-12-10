# Banker's Algorithm

An interactive educational web simulation of **Edsger Dijkstra's Banker's Algorithm** for deadlock avoidance in operating systems, built for a college **Operating Systems Programming and Principles** project.

Runs **100% client-side** directly in any modern browser—no backend, database, build step, or external frameworks required.

---

## Features

- **9-Page Hash-Based Navigation:** Dedicated views for **Home**, **Introduction**, **Learn**, **Configuration**, **Simulation**, **Resource Requests**, **Analysis**, **Test Cases**, and **References** with full browser Back/Forward support.
- **Interactive System Configuration:**
  - Configurable process count (`1–10`) and resource type count (`1–6`) with custom number steppers.
  - Editable **Allocation**, **Maximum**, and **Available** matrices with real-time auto-calculated **Need** (`Need = Max − Allocation`).
  - Built-in presets: *Classic Safe Example*, *Unsafe State Example*, *Zero Available Resources*, *Safe Resource Request*, *Unsafe Resource Request*, and *Custom Scenario*.
  - Input validation blocking negative values, decimals, empty fields, invalid dimensions, and `Allocation > Maximum`.
- **Step-by-Step Safety Simulation:**
  - Two-column workspace with sticky execution controls and live process evaluation table.
  - **Auto Play / Pause** with 5 playback speeds (`0.5×`, `1×`, `1.5×`, `2×`, `3×`), **Previous**, **Next**, **Reset**, and progress bar.
  - Live updates for `Work`, `Finish[]`, component-wise `Need[i] <= Work` checks, highlighted active process row, execution sequence, and final **Safe / Unsafe** result.
- **Resource Request Simulation:**
  - Two-column layout comparing **Current State** vs. **Tentative State** before granting.
  - Checks `Request <= Need`, `Request <= Available`, and tentative Safety Algorithm execution.
  - Commits updated matrices on **REQUEST GRANTED** and rolls back on **REQUEST DENIED** or **INVALID REQUEST**, with an expandable **"View Safety Check Steps"** trace.
- **Learning Hub & Mathematical Analysis:**
  - Data Structures Explorer, `3 × 2` numerical walkthrough, Safe vs. Unsafe state-space diagram, inline SVG Safety Algorithm flowchart, $O(n^2 \cdot m)$ time/space complexity derivation, and limitations.
- **Light & Dark Theme Toggle:** Persisted in `localStorage` across page reloads.

---

## Project Structure

```text
Banker's Algorithm/
├── assets/
│   └── favicon.svg      # Custom SVG favicon
├── css/
│   └── styles.css       # Responsive Light/Dark theme, matrices, and layout styles
├── js/
│   ├── presets.js       # Predefined safe, unsafe, and resource-request scenarios
│   ├── algorithm.js     # Pure Banker's Safety & Resource Request algorithms
│   ├── ui.js            # Dynamic matrix rendering, step views, and trace breakdown
│   └── app.js           # Hash router, theme persistence, Auto Play, and event wiring
├── index.html           # Semantic 9-page application shell & educational content
└── README.md            # Project documentation
```

---

## Getting Started

Because the project uses standard HTML5, CSS3, and Vanilla JavaScript (without ES module imports or a backend), you can run it immediately:

1. **Direct Browser Open (`file://`):**
   - Clone or download this repository.
   - Open `index.html` directly in Google Chrome (or any modern browser).
2. **Optional Local Static Server:**
   - Serve the `Banker's Algorithm/` directory with any static file server (e.g., VS Code Live Server) and open `index.html`.

---

## Tech Stack

- **HTML5** (Semantic structure & inline SVG flowchart)
- **CSS3** (CSS variables, responsive grid/flexbox, Light & Dark themes)
- **Vanilla JavaScript** (DOM-independent algorithm module + state/UI controllers)

---

## References

- Silberschatz, A., Galvin, P. B., & Gagne, G. — *Operating System Concepts* (Deadlocks: Deadlock Avoidance & Banker's Algorithm).
- Tanenbaum, A. S., & Bos, H. — *Modern Operating Systems* (Deadlock Avoidance and Safe/Unsafe States).
- Dijkstra, E. W. (1965) — *Cooperating Sequential Processes* (EWD123).

## Author & Academic Information

- **Project:** Simulation of Edsger Dijkstra's Banker's Algorithm
- **Domain:** Operating Systems Programming and Principles Course Project
- **Author:** Kolli Sai Siddu
