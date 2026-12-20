# rack

A 10-inch homelab and electronics bench with 8U of front rails, an aluminum frame and removable printed panels.

[SolidCraft assembly](rack.sc) · [Interactive viewer](viewer/) · [Control mapping](docs/controls.md)

![Rack with honeycomb panels installed](images/assembled.png)

| Rear and side panels | Front panel layout |
| --- | --- |
| ![Rear view with panels installed](images/rear.png) | ![Front controls and ports](images/face.png) |

## Layout

| Rack units | Hardware |
| --- | --- |
| U7–U8 | 5-inch MPI5001 touchscreen, two encoders and four buttons |
| U5–U6 | ASUS X512DA server board on a reinforced tray |
| U4 | Raspberry Pi 5, two MS2109 HDMI capture modules, a 3 × 2 USB/Ethernet bank and a Jetson DisplayPort cable opening |
| U3 | TP-Link TL-SG105PE PoE switch and Jetson Orin Nano |
| U2 | Five Ethernet keystones and clearance for the folding power supply display |
| U1 | Hantek 6022BE oscilloscope and FNIRSI DPS-150 power supply |

![Touchscreen and physical controls](images/controls.png)

![Network, capture and instrument panels](images/network.png)

Below the rails are two Gridfinity drawers with travel stops.

## Interactive viewer

Run `cd viewer && bun install && bun run dev` from the repository root. See the [viewer guide](viewer/) for controls and CAD export instructions.

## Assembly

Open [rack.sc](rack.sc) in SolidCraft. The assembly uses 20 × 20 × 1 mm aluminum angles. The PC tray rests on a separate rear support with a continuous aluminum core. Toggle the honeycomb panels in the body browser to inspect the interior.

| Open frame | Rear tray supports |
| --- | --- |
| ![Front with panels removed](images/rack.png) | ![Rear with panels removed](images/inside.png) |

This is a fit study. Check the motherboard mounting holes, connector positions and cable clearance against your hardware before printing. The load capacity and cooling performance have not been tested.
