"""Dielectric Fresnel polarization, Jones birefringence, and paraxial blur physics."""

from __future__ import annotations

import math

import sympy as sp

from .tiers import FUSED_SILICA_ND, brewster_spread


def brewster_s_reflectance_exact(refractive_index: sp.Expr = FUSED_SILICA_ND) -> sp.Expr:
    """Compute exact single-surface s-polarized reflectance R_s at Brewster's angle.

    At tan(theta_B) = n, Fresnel's s-reflection coefficient simplifies algebraically to
    r_s = (1 - n^2) / (1 + n^2), making R_s = ((n^2 - 1) / (n^2 + 1))^2 strictly rational
    for any rational refractive index n, while R_p = 0 identically.

    Args:
        refractive_index: Exact symbolic refractive index n of the dielectric flat.

    Returns:
        Exact symbolic reflectance R_s(theta_B) in [0, 1].
    """
    n_sq = sp.sympify(refractive_index) ** 2
    return sp.simplify(((n_sq - 1) / (n_sq + 1)) ** 2)


def brewster_plate_s_reflectance_exact(
    refractive_index: sp.Expr = FUSED_SILICA_ND,
) -> sp.Expr:
    """Compute exact total incoherent s-reflectance across both faces of a dielectric plate.

    Summing front and rear reflections at Brewster's angle gives R_plate = 2*R_s / (1 + R_s),
    while p-polarized reflection vanishes identically at both faces (the internal refracted
    angle theta_t = 90 deg - theta_B also satisfies tan(theta_t) = 1/n, the internal Brewster
    condition).

    Args:
        refractive_index: Exact symbolic refractive index n of the dielectric flat.

    Returns:
        Exact symbolic two-surface s-reflectance in [0, 1].
    """
    r_s = brewster_s_reflectance_exact(refractive_index)
    return sp.simplify((2 * r_s) / (1 + r_s))


def fresnel_reflectance(
    theta_i_deg: float,
    n: float = float(FUSED_SILICA_ND),
) -> tuple[float, float, float]:
    """Evaluate single-surface Fresnel reflectances (R_s, R_p) and polarization degree P.

    Args:
        theta_i_deg: Angle of incidence in degrees relative to surface normal [0, 89.9].
        n: Dielectric refractive index (default 1.4585 for fused silica).

    Returns:
        Tuple ``(r_s, r_p, polarization_degree)`` each in ``[0.0, 1.0]``.
    """
    clamped_deg = max(0.0, min(89.9, theta_i_deg))
    theta_i = math.radians(clamped_deg)
    sin_i = math.sin(theta_i)
    cos_i = math.cos(theta_i)
    sin_t = sin_i / n
    if sin_t >= 1.0:
        return 1.0, 1.0, 0.0
    cos_t = math.sqrt(max(0.0, 1.0 - sin_t * sin_t))

    rs_num = cos_i - n * cos_t
    rs_den = cos_i + n * cos_t
    rp_num = n * cos_i - cos_t
    rp_den = n * cos_i + cos_t

    r_s = (rs_num / rs_den) ** 2 if rs_den > 0.0 else 0.0
    r_p = (rp_num / rp_den) ** 2 if rp_den > 0.0 else 0.0
    denom = r_s + r_p
    pol_deg = abs(r_s - r_p) / denom if denom > 1e-12 else 0.0
    return r_s, r_p, pol_deg


def birefringent_transmission(
    wavelength_nm: float,
    slow_axis_deg: float,
    opd_nm: float,
    analyzer_deg: float,
    polarization_degree: float = 1.0,
) -> float:
    """Compute normalized optical intensity through a waveplate between partial polarizers.

    Combines exact Jones-calculus uniaxial retarder transmission for the polarized fraction
    with isotropic leakage for any unpolarized residual (e.g., when Brewster reflectors are
    tilted away from 55.564 deg).

    Args:
        wavelength_nm: Illumination wavelength in nanometers (e.g., 550.0).
        slow_axis_deg: Waveplate voxel slow-axis orientation psi in degrees.
        opd_nm: Optical path difference Delta_n * d in nanometers (0 for clear silica).
        analyzer_deg: Analyzer azimuth relative to polarizer (0 = parallel, 90 = crossed).
        polarization_degree: Degree of linear polarization in [0.0, 1.0].

    Returns:
        Normalized transmitted intensity in ``[0.0, 1.0]``.
    """
    p_eff = max(0.0, min(1.0, polarization_degree)) ** 2
    psi = math.radians(slow_axis_deg)
    alpha = math.radians(analyzer_deg)
    half_gamma = math.pi * opd_nm / max(100.0, wavelength_nm)

    cos_a = math.cos(alpha)
    polarized_term = (
        cos_a * cos_a
        - math.sin(2.0 * psi) * math.sin(2.0 * (psi - alpha)) * (math.sin(half_gamma) ** 2)
    )
    polarized_term = max(0.0, min(1.0, polarized_term))
    # Unpolarized component transmits uniformly regardless of waveplate retardance
    return p_eff * polarized_term + (1.0 - p_eff) * 0.5


def paraxial_blur_mm(
    lens_pos_mm: float,
    focal_length_mm: float,
    reticle_pos_mm: float,
    screen_pos_mm: float,
    collimator_inserted: bool = True,
    source_radius_mm: float = 0.6,
) -> float:
    """Estimate geometric circle-of-confusion blur radius (mm) on the projection screen.

    When the collimator singlet is inserted at ``lens_pos_mm == focal_length_mm`` (station
    ``u * phi``), rays from the entrance pinhole emerge collimated and project micro-reticle
    features sharply onto the ground-silica screen. Displacing or removing the singlet
    introduces realistic geometric penumbra blur.

    Args:
        lens_pos_mm: Axial position of the singlet lens in millimeters.
        focal_length_mm: Focal length of the singlet lens (nominal ``u * phi``).
        reticle_pos_mm: Axial position of the reticle stage (nominal ``u * phi^2``).
        screen_pos_mm: Axial position of the screen (nominal ``u * phi^4``).
        collimator_inserted: Whether the Stage 1 collimator lens is mounted on the rail.
        source_radius_mm: Effective entrance aperture radius in millimeters.

    Returns:
        Blur radius in millimeters at the projection screen.
    """
    drift = max(1.0, screen_pos_mm - reticle_pos_mm)
    if not collimator_inserted:
        # Uncollimated point-source cone from z=0 through reticle to screen
        return source_radius_mm * (drift / max(5.0, reticle_pos_mm)) + 1.85

    defocus_ratio = abs(lens_pos_mm - focal_length_mm) / max(1.0, focal_length_mm)
    diffraction_floor = 0.035
    return diffraction_floor + drift * 0.045 * defocus_ratio * 2.4


def fused_silica_sellmeier_n(wavelength_nm: float) -> float:
    """Evaluate refractive index n(lambda) of UV fused silica at 20 C (Malitson 1965).

    Uses the standard 3-term Sellmeier dispersion formula over [210 nm, 3710 nm]:
    ``n^2 - 1 = sum_i B_i * lambda_um^2 / (lambda_um^2 - C_i^2)``.

    Args:
        wavelength_nm: Vacuum wavelength in nanometers (e.g., 587.56 for Helium d-line).

    Returns:
        Refractive index ``n(wavelength_nm)``.
    """
    lam_um = max(0.21, min(3.70, wavelength_nm * 1e-3))
    lam2 = lam_um * lam_um
    n_sq_minus_1 = (
        (0.6961663 * lam2) / (lam2 - 0.0684043**2)
        + (0.4079426 * lam2) / (lam2 - 0.1162414**2)
        + (0.8974794 * lam2) / (lam2 - 9.896161**2)
    )
    return math.sqrt(1.0 + n_sq_minus_1)


def fused_silica_abbe_vd() -> float:
    """Compute Fraunhofer Abbe dispersion number V_d = (n_d - 1) / (n_F - n_C) for SiO2."""
    n_d = fused_silica_sellmeier_n(587.5618)
    n_f = fused_silica_sellmeier_n(486.1327)
    n_c = fused_silica_sellmeier_n(656.2725)
    return (n_d - 1.0) / (n_f - n_c)


def equilateral_prism_deviation_deg(wavelength_nm: float, apex_deg: float = 60.0) -> float:
    """Compute minimum deviation angle (degrees) through a fused-silica equilateral prism.

    An equilateral prism (apex 60 deg constructed directly from Plate 0 Euclid I.1)
    disperses broadband solar light into a wavelength-calibrated Fraunhofer spectrum
    without external rulers or electronic spectrometers.

    Args:
        wavelength_nm: Vacuum wavelength in nanometers.
        apex_deg: Prism apex angle A in degrees (default 60.0).

    Returns:
        Minimum deviation angle ``delta_min`` in degrees.
    """
    n_lam = fused_silica_sellmeier_n(wavelength_nm)
    half_a = math.radians(0.5 * apex_deg)
    arg = max(-1.0, min(1.0, n_lam * math.sin(half_a)))
    return math.degrees(2.0 * math.asin(arg)) - apex_deg


class OpticsMixin:
    """Mixin for Elementarium class providing Fresnel, Jones, Sellmeier, and paraxial optics."""

    def brewster_metrics(self) -> dict[str, object]:
        """Return exact rational and numeric fused-silica Brewster polarization metrics."""
        s_b = brewster_spread(FUSED_SILICA_ND)
        r_s_single = brewster_s_reflectance_exact(FUSED_SILICA_ND)
        r_s_plate = brewster_plate_s_reflectance_exact(FUSED_SILICA_ND)
        return {
            "n_d": str(FUSED_SILICA_ND),
            "brewster_spread": str(s_b),
            "r_s_single_exact": str(r_s_single),
            "r_s_single_pct": round(float(r_s_single) * 100.0, 4),
            "r_s_plate_exact": str(r_s_plate),
            "r_s_plate_pct": round(float(r_s_plate) * 100.0, 4),
        }

    def dispersion_metrics(self) -> dict[str, float]:
        """Return Fraunhofer refractive indices, Abbe V_d, and 60-deg prism angular spread."""
        dev_violet = equilateral_prism_deviation_deg(404.656)
        dev_red = equilateral_prism_deviation_deg(656.273)
        return {
            "n_C_656nm": round(fused_silica_sellmeier_n(656.2725), 5),
            "n_d_588nm": round(fused_silica_sellmeier_n(587.5618), 5),
            "n_F_486nm": round(fused_silica_sellmeier_n(486.1327), 5),
            "n_g_436nm": round(fused_silica_sellmeier_n(435.8343), 5),
            "abbe_vd": round(fused_silica_abbe_vd(), 2),
            "prism60_dev_d_deg": round(equilateral_prism_deviation_deg(587.5618), 3),
            "prism60_angular_spread_deg": round(dev_violet - dev_red, 4),
        }
