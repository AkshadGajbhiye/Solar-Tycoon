# Solar Tycoon

A browser-based renewable energy tycoon and management game built with vanilla HTML5, CSS3, and JavaScript. Build, upgrade, and expand your clean-energy empire by generating solar power, managing resources, and scaling production.

## Overview

**Solar Tycoon** is an interactive web game where players invest in solar infrastructure, optimize power generation, and grow their energy business. Powered by a lightweight client-side engine (`game.js`), the project requires no heavy frontend frameworks and is ready for instant deployment on Vercel.

## Project Structure

```text
Solar-Tycoon/
├── README.md                          # Root project documentation
└── Solar Tycoon/
    ├── index_Version2.html            # Main HTML5 game interface and layout
    ├── styles_Version2.css            # Styling, responsive layout, and animations
    ├── game.js                        # Core game loop, state management, and tycoon mechanics
    ├── package_Version2.json          # Project metadata and npm scripts
    ├── vercel_Version2.json           # Vercel hosting and routing configuration
    ├── README_Version2.md             # Secondary project notes
    ├── SECURITY_Version2.md           # Security policy and reporting guidelines
    └── gitignore_Version2.txt         # Git ignore rules template

```

## Tech Stack

* **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+)
* **Tooling & Configuration:** npm (`package_Version2.json`)
* **Deployment:** Vercel (`vercel_Version2.json`)

## Getting Started

### Option 1: Open Directly in a Browser

1. Clone the repository:
```bash
git clone [https://github.com/AkshadGajbhiye/Solar-Tycoon.git](https://github.com/AkshadGajbhiye/Solar-Tycoon.git)
cd "Solar-Tycoon/Solar Tycoon"

```


2. Open `index_Version2.html` directly in any modern web browser (Chrome, Edge, Firefox, Safari).

### Option 2: Run with a Local Development Server (Recommended)

Using a local server prevents browser CORS/storage quirks during development:

```bash
cd "Solar-Tycoon/Solar Tycoon"
npx serve .

```

*(Or use the **Live Server** extension in VS Code on `index_Version2.html`.)*

> **Tip for Clean Setup:** If you plan to use npm or deploy directly from the subfolder, consider renaming the `_Version2` files to standard filenames (`index.html`, `styles.css`, `package.json`, `vercel.json`, `.gitignore`) and updating the `<link>`/`<script>` references inside `index.html`.

## Deployment (Vercel)

This project includes a Vercel configuration file (`vercel_Version2.json`). To deploy:

1. Rename `vercel_Version2.json` to `vercel.json` and `index_Version2.html` to `index.html` (if not already configured as entry points).
2. Install the Vercel CLI or connect your GitHub repository on [vercel.com](https://vercel.com):
```bash
npm i -g vercel
vercel

```



## Security

Please refer to `Solar Tycoon/SECURITY_Version2.md` for security policies and vulnerability reporting guidelines.

## Contributing

Contributions, bug reports, and feature ideas are welcome! Feel free to fork the repository and submit a pull request.

## License

This project is open-source.
