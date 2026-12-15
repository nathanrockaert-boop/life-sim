# City — Proof of Concept

A small 3D city prototype: walk a city as a human among humans. No HUD, no menus — the world is the interface.

## What's in this PoC

- **Life systems**: earn money working café shifts, buy coffee for an energy boost, and **buy one of 4 houses** — each with a furnished interior you own (bed, table, lights), a hinged door you open/close, and a for-sale sign that turns gold when sold
- **Phone system (diegetic UI)**: press **Tab** — your character pulls out a phone (visible in-hand in third person too); Bank, Maps (live minimap), Health and Real Estate live on the phone, not on your screen
- **Traffic with real braking**: cars brake for pedestrians; too fast and they cannot stop — accidents break bones, send you to the clinic with a bill, and cause a limp; honks included
- **Interactions**: approach signs, counters and doors and press **E**; the café's sliding glass door opens automatically for anyone nearby
- **Moving traffic**: cars loop the ring roads and shove you if you step in front of them
- **NPC animations**: walk cycles plus idle breathing, looking around, and body sway
- A 5x5-block city with textured asphalt and sidewalks, lane markings, crosswalks, parked cars, trees, benches, streetlights, and varied buildings with rooftop clutter
- **Full day/night cycle** (8-minute days): moving sun, physical sky, stars, moonlight — windows light up and streetlamps glow after dark
- Filmic tone mapping (ACES) and physically-based lighting
- **One enterable building** (the café at the center block, marked by a green sign) with a full interior — counter, table, lights, and NPCs that go inside, linger, and leave
- **22 human NPCs** walking sidewalk routes with natural idle pauses and walk-cycle animation
- **First-person and third-person camera**, switchable
- **No UI**: nothing is drawn on screen. Movement, collision, and camera are all diegetic

## Run it

**Easiest:** download the repo as a ZIP (green **Code** button → **Download ZIP**), unzip it, and **double-click `index.html`**. That's it — the whole game is in that one file. (Internet needed once, to load the Three.js library from a CDN.)

Alternative — serve the folder:

```bash
npx serve .
# or
python3 -m http.server 8000
```

Then open `http://localhost:8000` (or `:3000` for `serve`) in a desktop browser.

## Controls

| Input | Action |
| --- | --- |
| `W A S D` | Move |
| `Shift` | Run (faster for 90s after a coffee) |
| Mouse | Look (click the page once to capture the mouse) |
| `E` | Interact: buy houses/coffee, work shifts, open doors |
| `Tab` | Pull out / pocket your phone |
| `1 2 3 4` (phone out) | Bank / Maps / Health / Homes, `0` back |
| `V` | Toggle first-person / third-person |

## Dangers

Cars brake for you if they can — but stand in front of one going too fast and it cannot stop: you get run over, break bones, wake up at the City Clinic with a hospital bill, and limp for a while. If you're lucky, it's just a scratch. Your phone tracks injuries and recovery.
| `Esc` | Release the mouse |

## Notes

- Deterministic city layout (seeded), so every run produces the same city
- Collision is simple circle-vs-AABB; NPCs follow waypoint graphs, not physics
- This is a proof of concept: the next steps would be interiors for more buildings, an in-game economy, richer NPC schedules, and traffic

## Stack

Plain [Three.js](https://threejs.org). `index.html` is a single self-contained file built from the modules in `src/` — edit `src/`, rebuild `index.html`, or just edit `index.html` directly.
