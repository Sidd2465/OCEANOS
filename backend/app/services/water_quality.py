from dataclasses import dataclass
from math import isfinite
from typing import Literal


@dataclass(frozen=True)
class ParameterRule:
    normal_min: float
    normal_max: float
    caution_min: float
    caution_max: float
    unit: str


# Operational monitoring thresholds. These are not drinking-water standards
# and must not be presented as evidence that water is safe for consumption.
RULES = {
    "ph": ParameterRule(6.5, 8.5, 6.0, 9.0, "pH"),
    "tds": ParameterRule(0.0, 500.0, 500.0, 1000.0, "ppm"),
    "turbidity": ParameterRule(0.0, 5.0, 5.0, 10.0, "NTU"),
    "temperature": ParameterRule(15.0, 30.0, 10.0, 35.0, "C"),
}

WEIGHTS = {
    "ph": 0.30,
    "tds": 0.30,
    "turbidity": 0.25,
    "temperature": 0.15,
}


def _parameter_assessment(
    name: str,
    value: float | None,
) -> dict[str, object]:
    rule = RULES[name]
    if value is None or not isfinite(value):
        return {
            "name": name,
            "status": "unavailable",
            "value": None,
            "threshold": f"Normal {rule.normal_min:g}-{rule.normal_max:g} {rule.unit}",
            "explanation": "A valid measurement is required for assessment.",
            "score": None,
        }

    if rule.normal_min <= value <= rule.normal_max:
        status = "normal"
        score = 100.0
        explanation = f"Within the configured normal range of {rule.normal_min:g}-{rule.normal_max:g} {rule.unit}."
    elif rule.caution_min <= value <= rule.caution_max:
        status = "caution"
        normal_distance = (
            rule.normal_min - value
            if value < rule.normal_min
            else value - rule.normal_max
        )
        allowed_distance = max(
            rule.normal_min - rule.caution_min,
            rule.caution_max - rule.normal_max,
            1.0,
        )
        score = max(50.0, 99.0 - (normal_distance / allowed_distance) * 49.0)
        explanation = f"Outside the normal range but within the configured caution range."
    else:
        status = "poor"
        score = 25.0
        explanation = f"Outside the configured caution range of {rule.caution_min:g}-{rule.caution_max:g} {rule.unit}."

    return {
        "name": name,
        "status": status,
        "value": value,
        "threshold": f"Normal {rule.normal_min:g}-{rule.normal_max:g} {rule.unit}; caution {rule.caution_min:g}-{rule.caution_max:g} {rule.unit}",
        "explanation": explanation,
        "score": round(score, 1),
    }


def assess_water_quality(
    temperature_c: float | None,
    ph: float | None,
    tds_ppm: float | None,
    turbidity_ntu: float | None,
) -> dict[str, object]:
    values = {
        "ph": ph,
        "tds": tds_ppm,
        "turbidity": turbidity_ntu,
        "temperature": temperature_c,
    }
    parameters = {
        name: _parameter_assessment(name, value)
        for name, value in values.items()
    }

    if any(value is None or not isfinite(value) for value in values.values()):
        return {
            "score": None,
            "category": "unavailable",
            "parameters": parameters,
            "formula": "No score calculated; all four required readings must be valid.",
            "disclaimer": "Monitoring result only. These sensors do not establish that water is safe for drinking.",
        }

    score = sum(
        float(parameters[name]["score"]) * WEIGHTS[name]
        for name in WEIGHTS
    )
    score = round(max(0.0, min(100.0, score)), 1)

    category: Literal["excellent", "good", "moderate", "poor"]
    if score >= 90:
        category = "excellent"
    elif score >= 75:
        category = "good"
    elif score >= 50:
        category = "moderate"
    else:
        category = "poor"

    return {
        "score": score,
        "category": category,
        "parameters": parameters,
        "formula": "Weighted parameter scores: pH 30%, TDS 30%, turbidity 25%, temperature 15%.",
        "disclaimer": "Monitoring result only. These sensors do not establish that water is safe for drinking.",
    }
