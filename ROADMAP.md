# Elementarium Engineering Roadmap

## Phase 1: Mark I Desktop Optical Prototype *(Active)*

Design, simulate, and fabricate a self-contained benchtop optical prototype requiring zero electrical power inside the archive assembly—operated solely by an external light beam and a flat projection surface.

- [x] Establish 4-Tier Optical Bootstrap Specification (`T0` Pinhole/Caustic $\rightarrow$ `T1` Collimated Reticle $\rightarrow$ `T2` Brewster Birefringence $\rightarrow$ `T3` Combinatorial / Cold-Boot Matrix).
- [x] Finalize Mark I physical optical rail geometry (`180 × 80 × 24 mm` baseplate, `50 × 50 mm` reticle standard, $z_k = u\phi^k$ kinematic detents, 11-item BOM, and multi-view CAD blueprint).
- [x] Build exact float-free `geometor.model` constructions and 1:1 `50 × 50 mm` SVG reticle masks for `P0`–`P5` (*Vesica Keystone*, *Complete Quadrangle Harmonic Lock*, *(3,4,5) Quadrance Lattice*, *Brewster $90^\circ$ Key*, *Dual-Azimuth Pentagram Waveplate*, and *Hexagonal 7-Node DAG + 49-Bit Ring*).
- [x] Implement **Mark I Virtual Optical Bench** (`docsrc/_static/simulator/index.html`) simulating real-time 3D ray optics, paraxial defocus, two-surface Fresnel polarization, spectral Jones birefringence, and autonomous sensor cold-boot decoding.
- [x] Generate 1:1 watertight 3D CAD fabrication kit (`cad.py`, `cad_render.py`, 6 binary `.stl` mounts, `.obj`/`.mtl` assembly, interactive Exploded STL Inspector, and live `IngeTrazo` / `FreeCAD` parametric scripts in `model_3d/`).
- [ ] Extend Primer mask set (`P6`–`P12`) bridging Euclidean proportion to harmonic wave mechanics, $\text{SiO}_2$ lattice metrology, and periodic atomic structure.
- [ ] Fabricate physical Mark I Track I benchtop rig and conduct blind human & camera cold-boot trials.

## Phase 2: Zero-Context Geometric & Deductive Canon

- [ ] Map `geometor.elements` (`G.1`–`G.601`), `geometor.wildberger` (quadrance/spread invariants), and `geometor.codes` visual syntax into glyph-free constructive Primer sequences.
- [ ] Encode minimal self-describing combinator / DAG virtual machine in geometric fiduciary matrices for camera/sensor cold-boot execution.

## Phase 3: Monolithic Fused-Silica (`SiO₂`) Fabrication

- [ ] Transition discrete Mark I benchtop plates into monolithic fused-quartz substrates combining chrome-free phase gratings (`T0`/`T1`) with femtosecond-laser-induced form-birefringent nanogratings (`T2`/`T3`).
- [ ] Accelerated thermal-annealing and environmental durability characterization for a $10^5$-year geological baseline.

## Phase 4: $T + 10^5\text{ yr}$ Adversarial Cold-Boot Verification

- [ ] Blind recovery trials with zero-prior human test teams (no verbal or written instructions provided; raw light source + Mark I unit only).
- [ ] Autonomous vision-agent cold-boot trials verifying whether unprompted machine sensors can reconstruct syntax, logic, and the embedded symbolic engine from projected optical frames alone.
