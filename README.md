# City — Proof of Concept

A small 3D city prototype: walk a city as a human among humans. No HUD, no menus — the world is the interface.

## What's in this PoC

- A 5x5-block city with roads, sidewalks, parked cars, trees, streetlights, and varied buildings
- **One enterable building** (the café at the center block, marked by a green sign) with a full interior — counter, table, lights, and NPCs that go inside, linger, and leave
- **22 human NPCs** walking sidewalk routes with natural idle pauses and walk-cycle animation
- **First-person and third-person camera**, switchable
- **No UI**: nothing is drawn on screen. Movement, collision, and camera are all diegetic

## Run it

Any static file server works, e.g.:

```bash
npx serve .
# or
python3 -m http.server 8000
```

Then open `http://localhost:8000` (or `:3000` for `serve`) in a desktop browser. Three.js loads from a CDN, so an internet connection is needed the first time.

## Controls

| Input | Action |
| --- | --- |
| `W A S D` | Move |
| `Shift` | Run |
| Mouse | Look (click the page once to capture the mouse) |
| `V` | Toggle first-person / third-person |
| `Esc` | Release the mouse |

## Notes

- Deterministic city layout (seeded), so every run produces the same city
- Collision is simple circle-vs-AABB; NPCs follow waypoint graphs, not physics
- This is a proof of concept: the next steps would be interiors for more buildings, an in-game economy, richer NPC schedules, and traffic

## Stack

Plain [Three.js](https://threejs.org) ES modules, no build step.
