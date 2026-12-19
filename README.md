# rack

A 10-inch homelab and electronics bench with 8U of front rails, an aluminum frame and removable printed panels.

[SolidCraft assembly](rack.sc) · [Control mapping](docs/controls.md)

![Assembled rack viewed from the front](images/rack.png)

## Layout

| Rack units | Hardware |
| --- | --- |
| U7–U8 | 5-inch MPI5001 touchscreen, two encoders and four buttons |
| U5–U6 | ASUS X512DA server board on a reinforced tray |
| U4 | Raspberry Pi 5, two MS2109 HDMI capture modules and USB/Ethernet patch ports |
| U3 | TP-Link TL-SG105PE PoE switch and Jetson Orin Nano |
| U2 | Five Ethernet keystones and clearance for the folding power supply display |
| U1 | Hantek 6022BE oscilloscope and FNIRSI DPS-150 power supply |

![Touchscreen and physical controls](images/controls.png)

![Network, capture and instrument panels](images/network.png)

## Assembly

Open [rack.sc](rack.sc) in SolidCraft. The assembly uses 20 × 20 × 1 mm aluminum angles. The PC tray rests on a separate rear support with a continuous aluminum core. Toggle the honeycomb panels in the body browser to inspect the interior.

![Rear view showing the tray and internal supports](images/inside.png)

This is a fit study. Check the motherboard mounting holes, connector positions and cable clearance against your hardware before printing. The load capacity and cooling performance have not been tested.
