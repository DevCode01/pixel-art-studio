# 🎨 Pixel Art Studio

A full-featured, browser-based pixel art editor — draw, paint, and export your pixel creations. No frameworks, no dependencies — just vanilla HTML, CSS, and JavaScript.

## ✨ Features

- **Adjustable grid** — 8×8 up to 64×64 canvases
- **Paint & Erase** — draw with any color, erase mistakes freely
- **Flood Fill** — instantly fill contiguous areas with color
- **Color Picker** — sample any color on the canvas
- **30-color palette** — pre-selected palette plus custom color picker
- **Undo & Redo** — up to 50 steps of history (keyboard: `Z` / `Ctrl+Z` / `Ctrl+Y`)
- **Right-click pick** — right-click any pixel to sample its color instantly
- **Hover preview** — see which pixel you're about to paint with a subtle highlight
- **Export to PNG** — download your art as a clean pixel-perfect PNG
- **Resizable pixels** — adjust pixel size for comfortable drawing
- **Keyboard shortcuts** — fast tool switching without the mouse
- **Responsive design** — works on desktop and mobile
- **Dark theme** — easy on the eyes

## 🚀 Usage

Just open `index.html` in any modern browser. No server, no build step, no installation.

```bash
# Clone or download, then open:
open index.html
# Or serve locally:
python3 -m http.server 8080
# Then visit http://localhost:8080
```

## 🎮 Keyboard Shortcuts

| Key | Action       |
|-----|--------------|
| `P` | Paint tool   |
| `E` | Erase tool   |
| `F` | Fill tool    |
| `I` | Color picker |
| `Z` | Undo         |
| `Ctrl+Z` | Undo    |
| `Ctrl+Y` / `Ctrl+Shift+Z` | Redo |

## 🛠️ Technologies

- Vanilla JavaScript (ES6)
- HTML5 Canvas API
- CSS3 with CSS custom properties
- No external dependencies or frameworks

## 📱 Compatibility

Works in all modern browsers — Chrome, Firefox, Safari, Edge. Touch-optimized for mobile and tablet.

## 📄 License

MIT
