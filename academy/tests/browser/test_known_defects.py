"""Defects found in the 14 Dec 2026 audit, tracked explicitly.

Each one is a strict xfail: the suite stays green while the defect exists,
and turns red as soon as it is fixed, so the marker must be removed in the
fixing commit. A new regression elsewhere is never hidden by these markers.
"""
import json

import pytest

from conftest import act, open_mode


# D1, D2 and D3 are fixed: their scenarios now live in test_core.py.
# Add a new strict xfail here whenever a defect is found but not yet fixed.
