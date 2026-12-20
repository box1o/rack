import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const colors = { lan: 0x77b9c4, usb: 0xe19476, hdmi: 0xb4abed };
type Kind = keyof typeof colors;
export type Port = {
  device: string;
  kind: Kind;
  point: T.Vector3;
  source: boolean;
  typeC?: boolean;
};
export const ports: Port[] = [];
function row(
  device: string,
  kind: Kind,
  source: boolean,
  z: number,
  ...xs: number[]
) {
  for (const x of xs)
    ports.push({ device, kind, source, point: new T.Vector3(x, -5.6, z) });
}
row("switch", "lan", true, 232.5, 38.1, 54.1, 70.1, 86.1, 103.1);
row("patch", "lan", false, 184.5, 37.4, 53.9, 70.4, 86.9, 103.4);
const jetsonEthernet = 209.69;
const columns = [jetsonEthernet - 40, jetsonEthernet - 20, jetsonEthernet];
row("bank", "lan", false, 264.1, ...columns);
row("jetson", "lan", true, 227, jetsonEthernet);
row("pi", "lan", true, 274.5, 37.4);
for (const [i, x] of columns.entries()) {
  // The center socket sits 4.5 mm deeper to clear the clips.
  const point = new T.Vector3(x, -5.6 + (i === 1 ? 4.5 : 0), 287.475);
  ports.push({ device: "bank", kind: "usb", source: false, point });
}
for (const z of [271.5, 279.5]) row("pi", "usb", true, z, 56.3, 74.2);
for (const z of [224.5, 233]) row("jetson", "usb", true, z, 175.4, 192.4);
row("pc", "usb", true, 333, 70);
ports.push(
  {
    device: "pc",
    kind: "usb",
    source: true,
    typeC: true,
    point: new T.Vector3(109, -5.6, 331.4),
  },
  {
    device: "jetson",
    kind: "usb",
    source: true,
    typeC: true,
    point: new T.Vector3(224.75, -5.1, 221.8),
  },
);
row("pc", "hdmi", true, 333, 90);
// The Jetson can also drive an HDMI capture input via an adapter.
const displayPort: Port = {
  device: "jetson",
  kind: "hdmi",
  source: true,
  point: new T.Vector3(155.55, -5.6, 223.45),
};
export const passage: Port = {
  device: "bank",
  kind: "hdmi",
  source: false,
  point: new T.Vector3(153, -5.6, 266.175),
};
ports.push(displayPort, passage);
row("capture", "hdmi", false, 271, 103, 125);

export function compatible(a: Port, b: Port) {
  if (a === passage || b === passage)
    return a === displayPort || b === displayPort;
  if (a.kind !== b.kind || a === b) return false;
  if (a.kind === "usb") return true;
  if (a.kind === "lan") return a.device !== b.device;
  return a.source !== b.source;
}
export function cable(a: Port, b: Port) {
  const group = new T.Group();
  const color = colors[a.kind];
  const jacket = new T.MeshStandardMaterial({ color, roughness: 0.52 });
  const rubber = new T.MeshStandardMaterial({ color: 0x262930 });
  const width = { lan: 12, usb: 14, hdmi: 17 }[a.kind];
  const radius = { lan: 2, usb: 1.7, hdmi: 2.25 }[a.kind];
  // Route from the plug to the split insert regardless of selection order.
  const ordered = a === passage ? [b, a] : [a, b];
  const ends = ordered.map((port) => {
    const { point, typeC } = port;
    if (port === passage) return point.clone().setY(-20);
    const plug = new T.Mesh(
      new RoundedBoxGeometry(
        port === displayPort ? 18 : typeC ? 10 : width,
        15,
        typeC ? 5 : a.kind === "lan" ? 10 : 7,
        2,
        1.1,
      ),
      rubber,
    );
    plug.position.copy(point);
    plug.position.y -= 7.4;
    const boot = new T.Mesh(
      new T.CylinderGeometry(radius + 1.6, radius + 0.5, 8, 16),
      jacket,
    );
    boot.position.copy(point);
    boot.position.y -= 18.8;
    group.add(plug, boot);
    return point.clone().setY(point.y - 22.4);
  });
  const [p, q] = ends;
  // Normal exit tangents keep the strain relief straight. Longer leads sag more.
  const span = p.distanceTo(q);
  const bend = Math.min(60, span * 0.48 + 7);
  const mid = p.clone().lerp(q, 0.5);
  mid.y -= bend;
  mid.z -= span * 0.055;
  const tangent = q.clone().sub(p).multiplyScalar(0.23);
  const out = new T.Vector3(0, -bend * 0.6, 0);
  const path = new T.CurvePath<T.Vector3>();
  path.add(
    new T.CubicBezierCurve3(
      p,
      p.clone().add(out),
      mid.clone().sub(tangent),
      mid,
    ),
  );
  path.add(
    new T.CubicBezierCurve3(
      mid,
      mid.clone().add(tangent),
      q.clone().add(out),
      q,
    ),
  );
  if (ordered[1] === passage) {
    // Straight through the 7 mm bore and past the rear of the insert (Y=16).
    path.add(new T.LineCurve3(q, q.clone().setY(36)));
  }
  group.add(
    new T.Mesh(new T.TubeGeometry(path, 48, radius, 12, false), jacket),
  );
  return group;
}
