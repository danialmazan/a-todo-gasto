"""Nombres de países y agregados en castellano e inglés."""
from __future__ import annotations

NAMES = {
    "AT": ("Austria", "Austria"),
    "BE": ("Bélgica", "Belgium"),
    "BG": ("Bulgaria", "Bulgaria"),
    "CY": ("Chipre", "Cyprus"),
    "CZ": ("Chequia", "Czechia"),
    "DE": ("Alemania", "Germany"),
    "DK": ("Dinamarca", "Denmark"),
    "EE": ("Estonia", "Estonia"),
    "EL": ("Grecia", "Greece"),
    "ES": ("España", "Spain"),
    "FI": ("Finlandia", "Finland"),
    "FR": ("Francia", "France"),
    "HR": ("Croacia", "Croatia"),
    "HU": ("Hungría", "Hungary"),
    "IE": ("Irlanda", "Ireland"),
    "IT": ("Italia", "Italy"),
    "LT": ("Lituania", "Lithuania"),
    "LU": ("Luxemburgo", "Luxembourg"),
    "LV": ("Letonia", "Latvia"),
    "MT": ("Malta", "Malta"),
    "NL": ("Países Bajos", "Netherlands"),
    "PL": ("Polonia", "Poland"),
    "PT": ("Portugal", "Portugal"),
    "RO": ("Rumanía", "Romania"),
    "SE": ("Suecia", "Sweden"),
    "SI": ("Eslovenia", "Slovenia"),
    "SK": ("Eslovaquia", "Slovakia"),
    "NO": ("Noruega", "Norway"),
    "CH": ("Suiza", "Switzerland"),
    "IS": ("Islandia", "Iceland"),
    "EU27_2020": ("UE27", "EU27"),
}

# Código ISO 3166-1 alfa-2 para banderas (Eurostat usa EL para Grecia).
ISO2 = {g: ("GR" if g == "EL" else g) for g in NAMES if g != "EU27_2020"}
