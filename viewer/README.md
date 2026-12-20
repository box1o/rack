# Rack viewer

A local React and Three.js viewer for the SolidCraft rack. Run `bun install` and
`bun run dev` here. Use `bun test` for connection checks and `bun run build` for the static site in `dist/`.

Drag to orbit and pinch or scroll to zoom. Two fingers or right-drag pan.
Selecting another panel realigns the camera. Operating a focused drawer preserves your angle. Escape or a tap on the frame resets the
camera. Click a drawer or the DPS-150 to focus, then click it again to toggle.
Scroll over a knob or swipe it vertically to turn it. Press a metal button for a light pulse.

Click a device to focus, select a port, then click a highlighted destination.
Click a lead to unplug it. Ethernet connects the switch, Pi, Jetson and RJ45
keystones. Any two free USB sockets can be linked. Route the Jetson DisplayPort
cable through the round opening above it or use an HDMI adapter to reach a
capture module. The PC can also connect to either capture input. Connections, activity and readings
are visual simulations. No hardware is controlled. Reloading resets the scene.

## Assets

- `public/rack.bin` and `public/rack.json` contain indexed CAD bodies and their
  materials. Dimensions are in mm, Z is up and the front faces negative Y.
  Rebuild with SolidCraft CLI, Python and NumPy using
  `python tools/export.py ../rack.sc`. The viewer groups parts by SolidCraft body name.
  Check the group map in `src/model.ts` and port locations in `src/patch.ts`
  after CAD edits. The optional panels are shown and loose parts are omitted.
- The LCD loops a muted 36-second excerpt from [Spring Comes to Ponsuke (1934)](https://commons.wikimedia.org/wiki/File:Spring_Comes_to_Ponsuke_%281934%29.webm), listed as public domain on Wikimedia Commons. The image is center-cropped to match the LCD.
