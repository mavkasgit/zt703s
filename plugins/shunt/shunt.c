// SPDX-License-Identifier: GPL-3.0-only
// Shunt current: converts a DC voltage drop across an external shunt to current:
//   I = V / (R_mohm / 1000)
// Example: 50 mV across 100 mohm -> 0.5 A.
#include "osc_plugin.h"

OSC_EVAL double shunt(double volts, double milliohms, double p1, double p2, double p3) {
    (void)p1;
    (void)p2;
    (void)p3;
    if (!(milliohms > 0)) return OSC_NAN;
    return volts / (milliohms / 1000);
}
