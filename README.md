# Building 2: 3D walkthrough

Villa in Chad on a plot of about 12.35 x 37.3 m, built from the two plans and the front picture in `Desktop\Building 2` (FREE DIVE Architectural Design Studio).

**To open it:** double-click `Open walkthrough.cmd` (needs Node.js), then use Chrome, Edge, Firefox or Safari (made for Safari 15 and later).
`app/` is a plain static site: copy it to any web host to publish it.

## Controls
- Click a room on the plan to go there, or click the floor to walk. Arrow keys / WASD and mouse drag also work.
- Guided tour, outside view, floor-by-floor cut view, hour of the day, lights, 3 marble finishes, ruler, drawings.
- French, English, Arabic.

## Sources and limits
- Ground floor: `GROUND FLOOR  hass.pdf`. First floor: `First Floor hass.pdf`. Walls, doors and windows are placed from the vector plans; the scale comes from the written sizes.
- Street front, finishes and heights: `WhatsApp Image 2026-12-29 at 2.56.26 PM.jpeg`. The plans give no heights. Read from the picture: first floor at 4.30 m, roof at 7.87 m, stairhead top at about 11.5 m.
- Not supplied, so indicative: roof plan, sections, side and back elevations. Also indicative: window sill and head heights, furniture, plants, inside finishes, lamps, car, neighbouring houses.
- The roof over the street-side room runs on to the dashed line of the plan (x = 5.93 m) and is shown without a post.
- The Revit template file is incomplete (cut off), so nothing was taken from it.
- The people in the picture are not modelled.

## Credits
- Car: "Toyota Land Cruiser J200 2017" by David_Holiday, Sketchfab, CC BY 4.0 (https://sketchfab.com/3d-models/toyota-land-cruiser-j200-2017-374e85a6e18743429f6d9c0e7bbffb3c). The credit line in the app must stay.
- Palms: "Coconut Palm" (https://sketchfab.com/3d-models/none-26e787f2ff2e4c0fb004c3b0210805a3) and "Curly Palm" (https://sketchfab.com/3d-models/none-00f2b57dd0e844edbeb116034fa471ec) by evolveduk, CC BY 4.0.
- Marble: "Marble016", ambientCG (CC0), recoloured. Stacked stone: "Exterior Wall Cladding", Poly Haven (CC0), recoloured.
- Other plants, furniture, materials and clouds: Poly Haven and ambientCG (CC0).

## Changing the model
The page loads `app/app.js`, one file made from the other scripts. After any change in `app/*.js` or `style.css`, run `node bundle.mjs` from `build/`.
`app/model.js` holds the building. After moving walls or lamps, recompute the light from `build/`: `node bake.mjs 32` (needs WSL with g++). If it stops with "Segmentation fault" after the trace, run `node bake.mjs 0` to write the files.
Tests, from `build/` with the server running: `navtest.mjs`, `tourtest.mjs`, `ui.mjs desk|phone`, `rooms.mjs 0/4`, `oldpath.mjs`.
