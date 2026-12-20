import * as T from "three";
import { ports } from "./patch";

export function effects(scene: T.Scene, parts: Record<string, T.Group>) {
  const video = document.createElement("video");
  video.muted = video.loop = video.playsInline = true;
  video.src = "/ponsuke.webm";
  const start = () => video.play().catch(() => {});
  start();
  const screen = document.createElement("canvas");
  screen.width = 512;
  screen.height = 384;
  function panel(
    map: T.Texture,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    name: string,
  ) {
    map.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, toneMapped: false }),
    );
    mesh.position.set(x, y, z);
    mesh.rotation.x = Math.PI / 2;
    mesh.name = name;
    scene.add(mesh);
  }
  panel(new T.VideoTexture(video), 108, 64.8, 94.7, -2.62, 428.9, "display");
  const readout = new T.CanvasTexture(screen);
  panel(readout, 61.2, 45.8, 182.5, -9.85, 181.1, "power");
  const ctx = screen.getContext("2d")!;
  const lightCanvas = document.createElement("canvas");
  lightCanvas.width = lightCanvas.height = 64;
  const glow = lightCanvas.getContext("2d")!;
  const fade = glow.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "#ffffff99");
  fade.addColorStop(0.35, "#ffffff42");
  fade.addColorStop(1, "#ffffff00");
  glow.fillStyle = fade;
  glow.fillRect(0, 0, 64, 64);
  const map = new T.CanvasTexture(lightCanvas);
  function halo(
    name: string,
    x: number,
    y: number,
    z: number,
    size: number,
    color: number,
  ) {
    const plane = new T.Mesh(
      new T.PlaneGeometry(size, size),
      new T.MeshBasicMaterial({
        map,
        color,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    plane.rotation.x = Math.PI / 2;
    plane.position.set(x, y, z);
    plane.name = name;
    scene.add(plane);
    plane.raycast = () => {};
    return plane;
  }
  const terminals = [
    { group: parts.redRing, color: 0xff1834, x: 150.7 },
    { group: parts.blueRing, color: 0x1877ff, x: 174.5 },
  ].map(({ group, color, x }) => {
    const material = (
      group.children[0] as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
    ).material;
    material.color.setHex(color).multiplyScalar(0.33);
    material.emissive.setHex(color);
    return { material, glow: halo("power", x, -23, 139.9, 22, color) };
  });
  let active = false;
  function power() {
    const text = (
      s: string,
      x: number,
      y: number,
      size: number,
      color: string,
    ) => {
      ctx.font = "bold " + size + "px monospace";
      ctx.fillStyle = color;
      ctx.fillText(s, x, y);
    };
    ctx.fillStyle = "#081520";
    ctx.fillRect(0, 0, 512, 384);
    text("FNIRSI    DPS-150", 30, 47, 31, "#acc2cd");
    text(active ? "ON" : "OFF", 411, 47, 32, active ? "#7affc9" : "#ff776f");
    text(active ? "12.000 V" : " 0.000 V", 21, 158, 94, "#6ef6d2");
    text(" 0.000 A", 21, 264, 94, "#74caff");
    text("0.000 W      25°C", 30, 350, 42, "#e0e8ef");
    readout.needsUpdate = true;
    for (const { material, glow } of terminals) {
      glow.visible = active;
      material.emissiveIntensity = active ? 1.6 : 0;
    }
  }
  power();
  // Width, inset and offset follow each RJ45 housing's LED windows.
  const leds = ports
    .filter((p) => p.kind === "lan" && p.source)
    .map((port) => {
      const { device, point } = port;
      const [dx, y, z, w] =
        device === "pi"
          ? [5, -5.55, 269.4, 4.3]
          : device === "jetson"
            ? [5.55, -4.97, 222.2, 2.4]
            : [5.1, -5.08, 237.8, 2.3];
      function indicator(x: number, color: number) {
        const led = new T.Mesh(
          new T.BoxGeometry(w, 0.15, 1.52),
          new T.MeshBasicMaterial({ toneMapped: false }),
        );
        led.position.set(x, y, z);
        led.name = device;
        led.raycast = () => {};
        scene.add(led);
        return { led, light: halo(device, x, y - 0.15, z, 6, color) };
      }
      const green = indicator(point.x - dx, 0x45ff88);
      const yellow =
        device === "pi" || device === "jetson"
          ? indicator(device === "pi" ? 42.2 : 215.2, 0xffc520)
          : undefined;
      return { port, green, yellow };
    });
  const angles = [0, 0];
  const lastPress = [-1, -1, -1, -1];
  const rings = lastPress.map((_, i) => {
    const ring = new T.Mesh(
      new T.TorusGeometry(5.8, 0.62, 10, 48),
      new T.MeshBasicMaterial({
        color: [0xff6973, 0x83cfff, 0x91ffbf, 0xffc471][i],
        transparent: true,
        toneMapped: false,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(i < 2 ? 191 : 218, -7.84, i % 2 ? 419 : 399);
    ring.name = "button" + i;
    scene.add(ring);
    return ring;
  });
  angles.forEach((_, i) => {
    const pivot = new T.Vector3(191 + 27 * i, 0, 459);
    const knob = parts["knob" + i];
    knob.position.copy(pivot);
    for (const child of knob.children) child.position.sub(pivot);
  });
  return {
    angles,
    start,
    stop() {
      video.pause();
      video.removeAttribute("src");
      video.load();
    },
    press(name: string) {
      if (name === "power") {
        active = !active;
        power();
      }
      if (name.startsWith("button"))
        lastPress[Number(name.at(-1))] = performance.now() / 1000;
    },
    update(
      t: number,
      dt: number,
      connected: (port: (typeof ports)[number]) => boolean,
    ) {
      rings.forEach((ring, i) => {
        const elapsed = t - lastPress[i];
        ring.material.opacity = Math.max(0, 1 - elapsed * 1.7);
        parts[ring.name].position.y = Math.max(0, 1 - elapsed * 5) * 1.1;
      });
      angles.forEach((angle, i) => {
        const knob = parts["knob" + i];
        knob.rotation.y = T.MathUtils.damp(knob.rotation.y, angle, 20, dt);
      });
      leds.forEach(({ green, yellow, port }, i) => {
        const linked = connected(port);
        const activity =
          linked && Math.sin(Math.floor(t * 7 + i) * 17.31 + i * 13) > -0.58;
        green.light.visible = yellow ? linked : activity;
        green.led.material.color.setHex(
          green.light.visible ? 0x69ff99 : linked ? 0x37b877 : 0x164b31,
        );
        if (yellow) {
          yellow.light.visible = activity;
          yellow.led.material.color.setHex(activity ? 0xffdc42 : 0x624416);
        }
      });
    },
  };
}
