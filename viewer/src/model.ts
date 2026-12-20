import { acceleratedRaycast, MeshBVH } from "three-mesh-bvh";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Use SolidCraft names so inserting a body cannot shift unrelated controls.
const bodyGroups: Record<string, string> = {
  "Instrument-cradle-1U": "scope",
  "Hantek-6022BE": "scope",
  "FNIRSI-DPS-150": "power",
  "FNIRSI-DPS-150 (8)": "redRing",
  "FNIRSI-DPS-150 (14)": "blueRing",
  "TL-SG105PE-rack": "switch",
  "U3-tray": "switch",
  "Keystone-5": "patch",
  "Keystone-panel": "patch",
  "Orin-medium": "jetson",
  KVM: "pi",
  Pi5: "pi",
  "MS2109-A": "capture",
  "MS2109-B": "capture",
  WK: "pc",
  Ports: "bank",
  "LCD-Bezel": "display",
  "LCD-Clip": "display",
  "KY-040": "display",
  Lower: "lower",
  GridLower: "lower",
  Upper: "upper",
  GridUpper: "upper",
};

function group(body: string) {
  // Duplicate names start at (2). Each button has ten parts, each knob two.
  const base = body.split(" (")[0];
  const index = Number(body.match(/\((\d+)\)$/)?.[1] ?? 1) - 1;
  if (base === "FLM-C1-12HJ") return "button" + Math.floor(index / 10);
  if (base === "D-knob") return "knob" + Math.floor(index / 2);
  if (base.startsWith("MPI5001-")) return "display";
  return bodyGroups[body] ?? bodyGroups[base] ?? "frame";
}

async function asset(path: string, signal: AbortSignal) {
  const response = await fetch(path, { signal });
  if (!response.ok)
    throw new Error("Failed to load " + path + " (" + response.status + ")");
  return response;
}

type Part = [string, string, number, number];
export async function load(signal: AbortSignal) {
  const [parts, data]: [Part[], ArrayBuffer] = await Promise.all([
    asset("/rack.json", signal).then((r) => r.json()),
    asset("/rack.bin", signal).then((r) => r.arrayBuffer()),
  ]);
  const groups: Record<string, T.Group> = {};
  const batches = new Map<string, T.BufferGeometry[]>();
  let offset = 0;
  function take<
    TArray extends Float32Array | Int8Array | Uint32Array | Uint16Array,
  >(
    type: new (buffer: ArrayBuffer, offset: number, count: number) => TArray,
    count: number,
  ) {
    const result = new type(data, offset, count);
    offset = (offset + result.byteLength + 3) & ~3;
    return result;
  }
  for (const [body, color, n, count] of parts) {
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      "position",
      new T.BufferAttribute(take(Float32Array, n * 3), 3),
    );
    geo.setAttribute(
      "normal",
      new T.BufferAttribute(take(Int8Array, n * 3), 3, true),
    );
    geo.setIndex(
      new T.BufferAttribute(
        n > 65535 ? take(Uint32Array, count) : take(Uint16Array, count),
        1,
      ),
    );
    const key = group(body) + ":" + color;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key)!.push(geo);
  }
  if (offset !== data.byteLength)
    throw new Error("Rack mesh and manifest do not match");
  for (const [key, list] of batches) {
    const [name, color] = key.split(":");
    const parent = (groups[name] ??= new T.Group());
    parent.name = name;
    const metal = /^#(bf|ba|b9|ae|ac|ab|da|c6|91|9e|88)/.test(color);
    const glass = color === "#101319" || color === "#182b3c";
    const mesh = new T.Mesh(
      mergeGeometries(list),
      new T.MeshStandardMaterial({
        color,
        roughness: glass ? 0.16 : metal ? 0.32 : 0.56,
        metalness: metal ? 0.72 : 0.04,
      }),
    );
    mesh.castShadow = mesh.receiveShadow = true;
    if (mesh.geometry.index!.count > 2500) {
      mesh.geometry.boundsTree = new MeshBVH(mesh.geometry);
      mesh.raycast = acceleratedRaycast;
    }
    mesh.name = name;
    parent.add(mesh);
  }
  return groups;
}
