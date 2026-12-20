"""Export SolidCraft bodies to the viewer's indexed mesh format (millimetres)."""

import json
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
LOOSE_PARTS = ("Redmi", "B550", "Chieftec", "ZBDongle")


def materials(path):
    colors = {}
    for line in path.read_text().splitlines():
        if line.startswith("newmtl "):
            key = line[7:]
        elif line.startswith("Kd "):
            rgb = (round(float(value) * 255) for value in line.split()[1:])
            colors[key] = "#" + "".join(f"{channel:02x}" for channel in rgb)
    return colors


def values(lines, prefix, dtype):
    text = " ".join(line[len(prefix) :] for line in lines if line.startswith(prefix))
    return np.fromstring(text.replace("//", " "), dtype=dtype, sep=" ")


def pack(obj, output):
    colors = materials(obj.with_suffix(".mtl"))
    parts = []
    # OBJ uses independent, one-based position and normal indices across bodies.
    vertex_start = normal_start = 1
    for body in obj.read_text().split("\no ")[1:]:
        name, material, *lines = body.splitlines()

        vertices = values(lines, "v ", float).reshape(-1, 3)
        normals = values(lines, "vn ", float).reshape(-1, 3)
        faces = values(lines, "f ", int).reshape(-1, 2)
        faces -= (vertex_start, normal_start)
        vertex_start += len(vertices)
        normal_start += len(normals)
        if name.startswith(LOOSE_PARTS):
            continue

        # WebGL expects one shared index for each position/normal pair.
        pairs, indices = np.unique(faces, axis=0, return_inverse=True)
        count = len(pairs)
        if not count or indices.size % 3 or pairs.min() < 0:
            raise ValueError(f"Invalid triangle data for {name}")
        parts.append(
            [name, colors[material.removeprefix("usemtl ")], count, indices.size]
        )
        vertices[pairs[:, 0]].astype("<f4").tofile(output)
        np.rint(normals[pairs[:, 1]] * 127).astype("i1").tofile(output)
        output.write(bytes(-output.tell() % 4))
        indices.astype("<u4" if count > 65535 else "<u2").tofile(output)
        output.write(bytes(-output.tell() % 4))
    if not parts:
        raise ValueError("SolidCraft returned no visible bodies")
    return parts


def export(source):
    public = ROOT / "public"
    with TemporaryDirectory(dir=ROOT) as temporary:
        folder = Path(temporary)
        obj = folder / "rack.obj"
        subprocess.run(
            [
                "solidcraft-cli",
                "run",
                source,
                "--out",
                obj,
                "--chord",
                "0.13",
                "--flat-faces",
                "compact",
                "--quiet",
            ],
            check=True,
        )
        mesh = folder / "rack.bin"
        with mesh.open("wb") as output:
            parts = pack(obj, output)
        manifest = folder / "rack.json"
        manifest.write_text(
            "[\n" + ",\n".join("  " + json.dumps(row) for row in parts) + "\n]\n"
        )
        for path in (mesh, manifest):
            path.replace(public / path.name)
        print(f"Exported {len(parts)} bodies")


if __name__ == "__main__":
    export(
        Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT.parent / "rack.sc"
    )
