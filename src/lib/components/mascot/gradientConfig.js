/**
 * Gradient Animation Configuration — cryptkeep edition
 *
 * Core animation timing parameters only. Per-theme shape/gradient animation
 * configs removed (peach/mint/bubblegum/rainbow not used by cryptkeep).
 * All color values are defined in mascotTheme.js and injected as CSS variables.
 */

export const animationTiming = {
  shimmer: {
    duration: 5,
    ease: "ease-in-out",
    opacityRange: [0.88, 1.0],
  },
  gradientShift: {
    duration: 12,
    ease: "ease-in-out",
    magnitude: 16,
  },
  colorPulse: {
    duration: 5,
    ease: "ease-in-out",
    staggerDelay: 0.5,
    opacityRanges: {
      start: [0.9, 1.0],
      mid: [0.8, 0.9],
      end: [0.85, 0.95],
    },
  },
};

export const shapeAnimations = {};
export const gradientAnimations = {};

export default {
  animationTiming,
  shapeAnimations,
  gradientAnimations,
};
