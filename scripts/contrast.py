#!/usr/bin/env python3
"""WCAG 2.x contrast ratio between two hex colours: python3 ./scripts/contrast.py '#6750a4' '#ffffff'"""
import sys


def luminance(hex_):
    h = hex_.lstrip("#")
    channels = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def ratio(a, b):
    la, lb = sorted((luminance(a), luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


assert round(ratio("#000000", "#ffffff"), 2) == 21.0
if __name__ == "__main__":
    print(f"{ratio(sys.argv[1], sys.argv[2]):.2f}")
