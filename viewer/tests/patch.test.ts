import { expect, test } from "bun:test";
import { compatible, passage, ports } from "../src/patch";

test("every pair of distinct USB sockets connects in either direction", () => {
  const usb = ports.filter((port) => port.kind === "usb");
  expect(usb.length).toBeGreaterThan(1);
  for (const a of usb) {
    for (const b of ports) {
      expect(compatible(a, b)).toBe(b.kind === "usb" && a !== b);
    }
  }
});

test("only the Jetson video port routes through the opening", () => {
  const matches = ports.filter((port) => compatible(port, passage));
  expect(matches).toHaveLength(1);
  expect(matches[0]).toMatchObject({ device: "jetson", kind: "hdmi" });
  expect(compatible(passage, matches[0])).toBe(true);
});

test("the Pi can connect to all five switch ports", () => {
  const pi = ports.find((port) => port.device === "pi" && port.kind === "lan")!;
  const sockets = ports.filter((port) => port.device === "switch");
  expect(sockets).toHaveLength(5);
  for (const socket of sockets) {
    expect(compatible(pi, socket)).toBe(true);
    expect(compatible(socket, pi)).toBe(true);
  }
});
