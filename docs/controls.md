# Rack controls

The front panel has two KY-040 rotary encoders and four momentary push buttons. The table shows their planned functions. The CAD model includes the controls and panel cutouts. Firmware and wiring are pending.

| Control | Planned function |
| --- | --- |
| Encoder 1 | Navigate dashboard |
| Encoder 2 | Fan speed / brightness |
| Button 1 | Server power |
| Button 2 | Display toggle |
| Button 3 | Cooling mode |
| Button 4 | Configurable shortcut |

## Controller plan

An ESP32-S3 would read the controls, monitor temperature and fan speed, and control cooling independently of the server. The Raspberry Pi 5 would run the dashboard and remote KVM. ESPHome would expose the controller to Home Assistant.

[Back to the rack](../README.md)
