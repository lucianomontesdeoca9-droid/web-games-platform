# Web Games Platform

A clean, professional browser-based games platform built with HTML, CSS, vanilla JavaScript, and TypeScript. No frameworks, no dependencies — runs entirely in the browser using `localStorage` for persistence.

## Live Demo

> Open `index.html` directly in any modern browser or serve with a local dev server.

## Features

### Homepage
- Responsive game catalog with difficulty filters (Easy / Medium / Hard)
- Player overview panel: games played, best score, favorite game, and daily streak
- Recent activity timeline
- Top 3 leaderboard snapshot
- Quick Play shortcut — jump back to your last session instantly
- **You May Like** — personalized game recommendations based on your play history and tag affinity

### Player Profile
- Custom username and avatar (preset or uploaded image)
- Stats dashboard: games played, best score, average score, total play time, achievements
- Full activity history
- Light / Dark theme switcher with system preference detection

### Games (8 total)

| Game | Difficulty | Duration | Mode |
|---|---|---|---|
| Memory Game | Easy | 2–4 min | Solo |
| Tic Tac Toe | Easy | 1–3 min | PvP / Solo |
| Reaction Time | Easy | 1–2 min | Solo |
| Snake | Medium | 2–8 min | Solo |
| Breakout | Medium | 3–8 min | Solo |
| Aim Trainer | Medium | 1–3 min | Solo |
| Typing Speed Test | Medium | 1–2 min | Solo |
| Sudoku | Hard | 5–15 min | Solo |

### Score & Leaderboard
- Per-game best score, last score, and games played stored in `localStorage`
- Global leaderboard with reset option
- Score normalization across different unit types (pts, ms, wpm, wins)

## Tech Stack

| Layer | Technology |
|---|---|
| Markup | HTML5 (semantic) |
| Styles | CSS3 — custom properties, Flexbox, Grid, animations |
| Logic | Vanilla JavaScript (ES6+, IIFEs, no bundler) |
| Types | TypeScript (game engine, scoreboard, themes) |
| Storage | `localStorage` |
| Fonts | Manrope via Google Fonts |

## Project Structure

```
web-games-platform/
├── index.html              # Homepage
├── leaderboard.html        # Global leaderboard
├── styles/
│   └── main.css            # All styles, variables, dark mode, responsive
├── scripts/
│   ├── app.js              # Core platform API (scores, profile, stats, recommendations)
│   ├── ui.js               # Homepage UI: player overview, top games, recommendations
│   ├── game-exit-modal.js  # Shared exit modal across game pages
│   └── games/
│       ├── memory.js
│       ├── snake.js
│       ├── tictactoe.js
│       ├── reaction.js
│       ├── breakout.js
│       ├── aimtrainer.js
│       └── sudoku.js
├── ts/                     # TypeScript source files
│   ├── gameEngine.ts
│   ├── scoreboard.ts
│   ├── breakout.ts
│   ├── aimTrainer.ts
│   ├── tictactoe.ts
│   ├── sudoku.ts
│   └── theme.ts
├── games/                  # Individual game pages
│   ├── memory.html
│   ├── snake.html
│   ├── tictactoe.html
│   ├── reaction.html
│   ├── breakout.html
│   ├── aimtrainer.html
│   ├── sudoku.html
│   └── typing-test/
│       ├── index.html
│       ├── typing.css
│       ├── typing.js
│       └── typing.ts
├── profile/
│   ├── index.html
│   ├── profile.css
│   ├── profile.js
│   └── profile.ts
└── assets/
    └── images/             # SVG thumbnails and social preview
```

## Getting Started

No build step or package manager required.

**Option 1 — Open directly:**
```
Open index.html in any modern browser.
```

**Option 2 — Local server (recommended for best experience):**
```bash
# Using VS Code Live Server extension, or:
npx serve .
# then visit http://localhost:3000
```

## Browser Support

Works in all modern browsers: Chrome, Firefox, Edge, Safari.

## License

MIT

- `assets/images/homepage.png`
- `assets/images/leaderboard.png`
- `assets/images/memory-game.png`
- `assets/images/snake-game.png`
- `assets/images/tictactoe-game.png`
- `assets/images/reaction-game.png`
- `assets/images/breakout-game.png`
- `assets/images/aimtrainer-game.png`

## Usage

1. Open the `web-games-platform` folder in Visual Studio Code.
2. Install the **Live Server** extension if needed.
3. Right-click `index.html` and select **Open with Live Server**.
4. Use the navigation and game cards to launch each game.

## Notes on TypeScript

- TypeScript source files are in `ts/` and represent reusable architecture for game engines and scoreboard services.
- The running browser version uses JavaScript files under `scripts/` so it works directly with Live Server without a build step.
