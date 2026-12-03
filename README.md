# TERRAINX: OFFROAD EXPEDITION

A realistic-looking, side-scrolling 2D off-road driving game for desktop and mobile, designed to become an installable offline web app and an Android app.

## Project goals

- Seven selectable environments, including **02 · THAR DESERT**.
- Ten vehicle classes, beginning with the Off-road Pickup.
- Physics-based hill driving, suspension response, jumps and vehicle rotation.
- Coins, fuel pickups, distance records and local progress saving.
- Responsive keyboard and touch controls.
- Offline-first browser experience (PWA) and a later Android package using Capacitor.

## Environments

1. Green Hills
2. **THAR DESERT**
3. Rocky Mountains
4. Snow Peaks
5. Forest Trails
6. Grand Canyon
7. Volcanic Valley

## Vehicle roster

1. Off-road Pickup
2. 4×4 Jeep
3. Monster Truck
4. Dirt Bike
5. Rally Buggy
6. Off-road SUV
7. Trophy Truck
8. Heavy Truck
9. Quad Bike
10. Rally Car

The first vehicle is available at the start. The remaining vehicles have coin unlock prices in the prototype garage selector.

## Run locally

No build step or package installation is required for the current prototype.

1. Download or clone this repository.
2. Open `index.html` in a modern browser to try the game.
3. For install/offline testing, serve the folder over localhost or deploy it to a static HTTPS host. Service workers do not run from `file://`.

Example local server command:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Controls

- Right Arrow / Up Arrow / D: accelerate
- Left Arrow / Down Arrow / A: brake
- On mobile: press and hold the on-screen pedals

## Cloudflare deployment

The repository includes `wrangler.jsonc` for Cloudflare Workers Builds. It serves the static game files from the repository root with no build step. In Cloudflare, use repository `mashrafrahimoon11-stack/terrainx-offroad`, production branch `main`, leave the optional build command blank, and retain the default deploy command (`npx wrangler deploy`). The Cloudflare Worker name must remain `terrainx-offroad` to match `wrangler.jsonc`.

## Offline support

The service worker caches the app shell (HTML, CSS, JavaScript, manifest and icon). The game stores local coins, vehicle unlocks and the best distance in the browser's local storage. The first visit requires an internet connection to load the app from its host; after the app shell has been cached, it can run offline on that device.

## Current build status

**Prototype v0.1:** playable driving foundation, seven procedural environment palettes/terrain profiles, named THAR DESERT environment, vehicle roster with coin locks, fuel/coin pickups, responsive controls and app-shell caching.

This is an early prototype, not the finished release. Vehicle art, deeper suspension/rigid-body simulation, unique environment set pieces, full upgrade tuning, audio, QA, and Android packaging are planned development milestones.

## Technology

- HTML5 Canvas
- Vanilla JavaScript (no runtime CDN dependency)
- CSS
- Web App Manifest + Service Worker

## Ownership and assets

TERRAINX is an original project. The game should use original or appropriately licensed artwork, audio and fonts; it should not copy protected Hill Climb Racing assets, branding or code.
