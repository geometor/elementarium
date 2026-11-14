"""IngeTrazo 0.6.0 Live Parametric Builder for the Elementarium Mark I Prototype.

Constructs an optical laboratory bench (0.90 m height, preserving the 1.70 m Engineer
scale figure) carrying the 1:1 metric Elementarium Mark I passive optical assembly,
organized into clean IngeTrazo Layers (`Lab_Table`, `MK1_Chassis`, `MK1_Mounts`,
`SiO2_Optics`).

Usage (with IngeTrazo open and AI Bridge active on 127.0.0.1:4763):
    python model_3d/build_ingetrazo_mark_i.py --live
"""

from __future__ import annotations

import argparse
import json
import socket
from typing import Any

INGETRAZO_LIVE_SCRIPT: str = r'''
import math

# Remove any previous Elementarium groups while preserving the Engineer scale guide
for g in list(groups):
    if getattr(g, "is_guide", False) or g.name in ("Engineer", "Ingeniero"):
        continue
    if g.name.startswith("MK1") or g.name.startswith("Lab_") or g.name.startswith("Optic_"):
        groups.remove(g)

existing_layer_names = {ly.name for ly in layers}
for lname in ("Lab_Table", "MK1_Chassis", "MK1_Mounts", "SiO2_Optics"):
    if lname not in existing_layer_names:
        layers.append(Layer(lname))

# Optical table top at z = 0.90 m (900 mm), centered at x = 0.55 m so Engineer stands beside it
ox = 0.55
oy = 0.00
tz = 0.90

# 1. Optical Laboratory Table (0.90 x 0.60 m granite isolation slab + 4 steel legs)
slab = box((ox - 0.30, oy - 0.25, tz - 0.05), (0.60, 0.50, 0.05), name="Lab_Optical_Slab", color=(0.14, 0.16, 0.19, 1.0))
slab.layer = "Lab_Table"
for lx in (ox - 0.27, ox + 0.23):
    for ly_p in (oy - 0.22, oy + 0.18):
        leg = box((lx, ly_p, 0.0), (0.04, 0.04, tz - 0.05), name="Lab_Table_Leg", color=(0.24, 0.27, 0.32, 1.0))
        leg.layer = "Lab_Table"

# Golden station offsets in meters (u = 0.020 m, phi = (1 + sqrt(5))/2)
phi = (1.0 + math.sqrt(5.0)) / 2.0
u = 0.020
y0 = oy - 0.060
y1 = y0 + u * phi          # +0.03236 m
y2 = y0 + u * (phi ** 2)   # +0.05236 m
y3 = y0 + u * (phi ** 3)   # +0.08472 m
y4 = y0 + u * (phi ** 4)   # +0.13708 m
z_opt = tz + 0.064         # Optical centerline 64 mm above slab

# 2. MK1-01 Golden Kinematic V-Groove Rail (180 x 80 x 24 mm swept along +Y)
rail_pts = [
    (ox - 0.040, y0 - 0.020, tz),
    (ox + 0.040, y0 - 0.020, tz),
    (ox + 0.040, y0 - 0.020, tz + 0.021),
    (ox + 0.037, y0 - 0.020, tz + 0.024),
    (ox + 0.010, y0 - 0.020, tz + 0.024),
    (ox + 0.000, y0 - 0.020, tz + 0.014),
    (ox - 0.010, y0 - 0.020, tz + 0.024),
    (ox - 0.037, y0 - 0.020, tz + 0.024),
    (ox - 0.040, y0 - 0.020, tz + 0.021),
]
g_rail = prism(rail_pts, (0.0, 0.180, 0.0), name="MK1_01_Golden_Kinematic_Rail", color=(0.13, 0.17, 0.24, 1.0))
g_rail.layer = "MK1_Chassis"

def make_v_pedestal(yc, length, half_w, top_z, name_str, col=(0.24, 0.30, 0.39, 1.0)):
    prof = [
        (ox, yc - length * 0.5, tz + 0.0144),
        (ox + 0.0096, yc - length * 0.5, tz + 0.024),
        (ox + 0.015, yc - length * 0.5, tz + 0.024),
        (ox + 0.015, yc - length * 0.5, tz + 0.028),
        (ox + half_w, yc - length * 0.5, tz + 0.031),
        (ox + half_w, yc - length * 0.5, top_z),
        (ox - half_w, yc - length * 0.5, top_z),
        (ox - half_w, yc - length * 0.5, tz + 0.031),
        (ox - 0.015, yc - length * 0.5, tz + 0.028),
        (ox - 0.015, yc - length * 0.5, tz + 0.024),
        (ox - 0.0096, yc - length * 0.5, tz + 0.024),
    ]
    g = prism(prof, (0.0, length, 0.0), name=name_str, color=col)
    g.layer = "MK1_Mounts"
    return g

# 3. Z0 Keystone Carrier + 50x50mm Quartz Plate 0
make_v_pedestal(y0, 0.012, 0.0075, z_opt - 0.028, "MK1_02_Z0_Pedestal")
g_k = prism(
    [(ox - 0.029, y0 - 0.0035, z_opt - 0.028), (ox + 0.029, y0 - 0.0035, z_opt - 0.028),
     (ox + 0.029, y0 - 0.0035, z_opt + 0.028), (ox - 0.029, y0 - 0.0035, z_opt + 0.028)],
    (0.0, 0.007, 0.0),
    holes=[[(ox - 0.022, y0 - 0.0035, z_opt - 0.022), (ox + 0.022, y0 - 0.0035, z_opt - 0.022),
            (ox + 0.022, y0 - 0.0035, z_opt + 0.022), (ox - 0.022, y0 - 0.0035, z_opt + 0.022)]],
    name="MK1_02_Z0_Keystone_Frame",
    color=(0.24, 0.30, 0.39, 1.0),
)
g_k.layer = "MK1_Mounts"
g_p0 = box((ox - 0.025, y0 - 0.001, z_opt - 0.025), (0.050, 0.002, 0.050), name="Optic_P0_Keystone_SiO2", color=(0.96, 0.68, 0.22, 0.55))
g_p0.material = {"color": (0.96, 0.68, 0.22), "opacity": 0.55}
g_p0.layer = "SiO2_Optics"

# 4. Z1 Collimator Singlet Mount + L1 Fused-Silica Lens
make_v_pedestal(y1, 0.013, 0.006, z_opt - 0.021, "MK1_03_Z1_Pedestal")
n_s = 24
l_outer = [(ox + math.cos(2*math.pi*i/n_s)*0.023, y1 - 0.004, z_opt + math.sin(2*math.pi*i/n_s)*0.023) for i in range(n_s)]
l_inner = [(ox + math.cos(2*math.pi*i/n_s)*0.018, y1 - 0.004, z_opt + math.sin(2*math.pi*i/n_s)*0.018) for i in range(n_s)]
g_lring = prism(l_outer, (0.0, 0.008, 0.0), holes=[l_inner], name="MK1_03_Z1_Lens_Ring", color=(0.24, 0.30, 0.39, 1.0))
g_lring.layer = "MK1_Mounts"
l_glass = [(ox + math.cos(2*math.pi*i/n_s)*0.019, y1 - 0.002, z_opt + math.sin(2*math.pi*i/n_s)*0.019) for i in range(n_s)]
g_l1 = prism(l_glass, (0.0, 0.004, 0.0), name="Optic_L1_Singlet_SiO2", color=(0.30, 0.76, 0.98, 0.45))
g_l1.material = {"color": (0.30, 0.76, 0.98), "opacity": 0.45}
g_l1.layer = "SiO2_Optics"

# 5. Z2 Bronze/ZrO2 Rotary Reticle Stage + Quartz Reticle
make_v_pedestal(y2, 0.016, 0.0085, z_opt - 0.034, "MK1_04_Z2_Pedestal", col=(0.76, 0.56, 0.25, 1.0))
r_outer = [(ox + math.cos(2*math.pi*i/16)*0.037, y2 - 0.005, z_opt + math.sin(2*math.pi*i/16)*0.037) for i in range(16)]
r_inner = [(ox + math.cos(2*math.pi*i/16)*0.0285, y2 - 0.005, z_opt + math.sin(2*math.pi*i/16)*0.0285) for i in range(16)]
g_rot = prism(r_outer, (0.0, 0.010, 0.0), holes=[r_inner], name="MK1_04_Z2_Rotary_Stage", color=(0.76, 0.56, 0.25, 1.0))
g_rot.layer = "MK1_Mounts"
g_r2 = box((ox - 0.025, y2 - 0.001, z_opt - 0.025), (0.050, 0.002, 0.050), name="Optic_R2_Reticle_SiO2", color=(0.32, 0.90, 0.56, 0.50))
g_r2.material = {"color": (0.32, 0.90, 0.56), "opacity": 0.50}
g_r2.layer = "SiO2_Optics"

# 6. Z3 Dual-Brewster 55.564-deg Cradle + Crossed Silica Flats (B3a & B3b)
make_v_pedestal(y3, 0.024, 0.008, z_opt - 0.026, "MK1_08_Z3_Pedestal")
g_bcradle = prism(
    [(ox - 0.027, y3 - 0.0245, z_opt - 0.027), (ox + 0.027, y3 - 0.0245, z_opt - 0.027),
     (ox + 0.027, y3 - 0.0245, z_opt + 0.027), (ox - 0.027, y3 - 0.0245, z_opt + 0.027)],
    (0.0, 0.049, 0.0),
    holes=[[(ox - 0.022, y3 - 0.0245, z_opt - 0.022), (ox + 0.022, y3 - 0.0245, z_opt - 0.022),
            (ox + 0.022, y3 - 0.0245, z_opt + 0.022), (ox - 0.022, y3 - 0.0245, z_opt + 0.022)]],
    name="MK1_08_Z3_Brewster_Cradle",
    color=(0.26, 0.24, 0.38, 1.0),
)
g_bcradle.layer = "MK1_Mounts"

tilt = math.radians(90.0 - 55.564)
dy_b = math.sin(tilt) * 0.0195
dz_b = math.cos(tilt) * 0.0195
g_b3a = prism(
    [(ox - 0.018, y3 - 0.0124 - dy_b, z_opt - dz_b), (ox + 0.018, y3 - 0.0124 - dy_b, z_opt - dz_b),
     (ox + 0.018, y3 - 0.0124 + dy_b, z_opt + dz_b), (ox - 0.018, y3 - 0.0124 + dy_b, z_opt + dz_b)],
    (0.0, 0.002, 0.0),
    name="Optic_B3a_Brewster_Polarizer",
    color=(0.76, 0.52, 0.98, 0.48),
)
g_b3a.material = {"color": (0.76, 0.52, 0.98), "opacity": 0.48}
g_b3a.layer = "SiO2_Optics"

g_b3b = prism(
    [(ox - dz_b, y3 + 0.0124 - dy_b, z_opt - 0.018), (ox + dz_b, y3 + 0.0124 + dy_b, z_opt - 0.018),
     (ox + dz_b, y3 + 0.0124 + dy_b, z_opt + 0.018), (ox - dz_b, y3 + 0.0124 - dy_b, z_opt + 0.018)],
    (0.0, 0.002, 0.0),
    name="Optic_B3b_Brewster_Analyzer",
    color=(0.76, 0.52, 0.98, 0.48),
)
g_b3b.material = {"color": (0.76, 0.52, 0.98), "opacity": 0.48}
g_b3b.layer = "SiO2_Optics"

# 7. Z4 Ground-Silica Screen Frame + 75x75mm Diffuser
make_v_pedestal(y4, 0.014, 0.009, z_opt - 0.040, "MK1_10_Z4_Pedestal")
g_sframe = prism(
    [(ox - 0.041, y4 - 0.0035, z_opt - 0.040), (ox + 0.041, y4 - 0.0035, z_opt - 0.040),
     (ox + 0.041, y4 - 0.0035, z_opt + 0.040), (ox - 0.041, y4 - 0.0035, z_opt + 0.040)],
    (0.0, 0.007, 0.0),
    holes=[[(ox - 0.034, y4 - 0.0035, z_opt - 0.034), (ox + 0.034, y4 - 0.0035, z_opt - 0.034),
            (ox + 0.034, y4 - 0.0035, z_opt + 0.034), (ox - 0.034, y4 - 0.0035, z_opt + 0.034)]],
    name="MK1_10_Z4_Screen_Frame",
    color=(0.24, 0.30, 0.39, 1.0),
)
g_sframe.layer = "MK1_Mounts"
g_s4 = box((ox - 0.0375, y4 - 0.001, z_opt - 0.0375), (0.075, 0.002, 0.075), name="Optic_S4_Ground_Silica_Screen", color=(0.94, 0.96, 0.99, 0.72))
g_s4.material = {"color": (0.94, 0.96, 0.99), "opacity": 0.72}
g_s4.layer = "SiO2_Optics"

# Frame camera closely onto the Mark I optical bench on the lab table
viewport.camera.target = QVector3D(ox, y2, z_opt - 0.01)
viewport.camera.distance = 0.34
viewport.camera.yaw = math.radians(-42.0)
viewport.camera.pitch = math.radians(24.0)
viewport.update()
print("Built Elementarium Mark I on IngeTrazo optical bench.")
'''


def push_to_ingetrazo_bridge(host: str = "127.0.0.1", port: int = 4763) -> dict[str, Any]:
    """Send ``INGETRAZO_LIVE_SCRIPT`` to a running IngeTrazo MCP TCP bridge.

    Args:
        host: Bridge loopback address.
        port: Bridge TCP port (default ``4763``).

    Returns:
        Parsed JSON response dictionary from IngeTrazo.
    """
    req = json.dumps({"cmd": "run_python", "args": {"code": INGETRAZO_LIVE_SCRIPT}}) + "\n"
    with socket.create_connection((host, port), timeout=10.0) as sock:
        sock.sendall(req.encode("utf-8"))
        chunks: list[bytes] = []
        while True:
            data = sock.recv(65536)
            if not data:
                break
            chunks.append(data)
            if b"\n" in data:
                break
    return json.loads(b"".join(chunks).decode("utf-8"))


def main() -> int:
    """CLI entry point for pushing Mark I live into IngeTrazo."""
    parser = argparse.ArgumentParser(description="Push Elementarium Mark I 3D CAD to IngeTrazo")
    parser.add_argument("--live", action="store_true", help="Send to live bridge at 127.0.0.1:4763")
    args = parser.parse_args()
    if args.live:
        resp = push_to_ingetrazo_bridge()
        print(resp)
    else:
        print("Pass --live once IngeTrazo AI Bridge (127.0.0.1:4763) is active.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
