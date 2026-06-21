/**
 * Mascot Animation Configuration
 * Centralized configuration for mascot animation parameters
 */

export const BLINK_CONFIG = {
  MIN_GAP: 4000, // Minimum time between ambient blinks (ms)
  MAX_GAP: 9000, // Maximum time between ambient blinks (ms)
  INACTIVITY_TIMEOUT: 12000, // Time of no interaction in IDLE before falling asleep (ms)
  SINGLE_DURATION: 180, // Duration of a single blink (ms) - increased to account for transitions
  DOUBLE_PAUSE: 80, // Pause between blinks in a double-blink (ms) - increased for smoother effect
  TRIPLE_PAUSE: 180, // Pause between blinks in a triple-blink (ms)
  DOUBLE_CHANCE: 0.25, // Probability (0-1) of double blink vs single
  THINKING_RATE: 180, // Time between blinks in thinking state (ms)
  THINKING_INTERVAL: 1000, // Interval for thinking blink pattern (ms)
  RESUME_DELAY: 500, // Delay before resuming blinks after state change (ms)
};

export const WOBBLE_CONFIG = {
  // Duration for combined left-right animation
  DURATION: 390, // Duration of mascot wobble animation (ms) - Increased for more noticeable effect
  LEFT_CHANCE: 0.5, // Probability (0-1) of wobbling left vs right - No longer used for start/stop
  CLEANUP_DELAY: 450, // Delay for wobble animation cleanup (ms) - Slightly longer than duration
  RECORDING_START_CLASS: "wobble-left", // CSS class for recording start wobble
  RECORDING_STOP_CLASS: "wobble-right", // CSS class for recording stop wobble
};

export const SPECIAL_CONFIG = {
  CHECK_INTERVAL: 5000, // Time between special animation checks (ms)
  CHANCE: 0.05, // Probability (0-1) of special animation occurring
  DURATION: 2000, // Duration of special animation (ms)
};

export const PULSE_CONFIG = {
  DURATION: 600, // Duration of pulse animation (ms)
};

export const EYE_CONFIG = {
  CLOSED_SCALE: 0.05, // Scale factor when eyes are closed
  X_MULTIPLIER: 6, // Horizontal movement multiplier for eyes (increased for better visibility)
  Y_MULTIPLIER: 3, // Vertical movement multiplier for eyes (increased for better visibility)
  X_DIVISOR: 3, // Divisor for max horizontal tracking distance
  Y_DIVISOR: 3, // Divisor for max vertical tracking distance
  DEAD_ZONE: 0.05, // Dead zone for eye movement (0-1)
  SMOOTHING: 0.45, // Smoothing factor for eye movement (0-1) - Higher = more responsive
  REACT_DELAY: 500, // Delay before reacting to transcript (ms)
  TEXT_THRESHOLD: 20, // Threshold for "long" transcript reactions
  BLINK_TRANSITION: "0.075s cubic-bezier(0.4, 0.0, 0.2, 1)", // Transition for smooth eye blinks
};

export const ANIMATION_TIMING = {
  INITIAL_LOAD_DURATION: 2500,
  OBSERVER_SETUP_DELAY: 50,
  BASE_TRANSITION: "0.3s ease",
  SHIMMER_DURATION: "5s",
  GRADIENT_SHIFT_DURATION: "12s",
  COLOR_PULSE_DURATION: "5s",
  COLOR_PULSE_STAGGER: "0.5s",
  HOVER_DURATION: "1.2s",
  GENTLE_FLOAT_DURATION: "3s",
  RECORDING_PULSE_DURATION: "2s",
  GROW_DURATION: "2s",
  FLOAT_DELAY: "2.5s",
  FLOW_EASE: "cubic-bezier(0.4, 0, 0.6, 1)",
  SHIMMER_EASE: "ease-in-out",
};

export const ANIMATION_EFFECTS = {
  SHIMMER_OPACITY_MIN: 0.88,
  SHIMMER_OPACITY_MAX: 1.0,
  GRADIENT_SHIFT_MAGNITUDE: "4%",
  COLOR_PULSE_START_OPACITY_MIN: 0.9,
  COLOR_PULSE_START_OPACITY_MAX: 1.0,
  COLOR_PULSE_MID_OPACITY_MIN: 0.8,
  COLOR_PULSE_MID_OPACITY_MAX: 0.9,
  COLOR_PULSE_END_OPACITY_MIN: 0.85,
  COLOR_PULSE_END_OPACITY_MAX: 0.95,
};

// CSS class names for consistent reference
export const CSS_CLASSES = {
  WOBBLE_LEFT: "wobble-left", // Still used? Maybe for other triggers? Keep for now.
  WOBBLE_RIGHT: "wobble-right", // Still used? Maybe for other triggers? Keep for now.
  WOBBLE_BOTH: "wobble-both", // New class for combined wobble
  SPIN: "spin",
  PULSE: "mascot-pulse",
  INITIAL_LOAD: "initial-load",
  RECORDING: "recording",
  RECORDING_PEACH: "recording-glow-peach",
  RECORDING_MINT: "recording-glow-mint",
  RECORDING_BUBBLEGUM: "recording-glow-bubblegum",
  RAINBOW_CYCLE: "rainbow-color-cycle",
  ASLEEP: "asleep", // CSS class for the asleep state
  WAKING_UP: "waking-up", // CSS class for the waking up state
};

// Animation state definitions
export const ANIMATION_STATES = {
  INITIAL: "initial",
  IDLE: "idle",
  THINKING: "thinking",
  RECORDING: "recording",
  REACTING: "reacting",
  EASTER_EGG: "easter_egg", // New state for special animations
  ASLEEP: "asleep", // New state for inactivity
  WAKING_UP: "waking_up", // New state for waking transition
};

// Valid state transitions
export const ANIMATION_TRANSITIONS = {
  [ANIMATION_STATES.INITIAL]: [ANIMATION_STATES.IDLE],
  [ANIMATION_STATES.IDLE]: [
    ANIMATION_STATES.THINKING,
    ANIMATION_STATES.THINKING,
    ANIMATION_STATES.RECORDING,
    ANIMATION_STATES.REACTING,
    ANIMATION_STATES.EASTER_EGG, // IDLE can transition to EASTER_EGG
    ANIMATION_STATES.ASLEEP, // IDLE can transition to ASLEEP
  ],
  [ANIMATION_STATES.THINKING]: [
    ANIMATION_STATES.IDLE,
    ANIMATION_STATES.RECORDING,
  ],
  [ANIMATION_STATES.RECORDING]: [
    ANIMATION_STATES.THINKING,
    ANIMATION_STATES.IDLE,
  ],
  [ANIMATION_STATES.REACTING]: [ANIMATION_STATES.IDLE],
  [ANIMATION_STATES.EASTER_EGG]: [ANIMATION_STATES.IDLE], // EASTER_EGG transitions back to IDLE
  [ANIMATION_STATES.ASLEEP]: [ANIMATION_STATES.WAKING_UP], // ASLEEP transitions to WAKING_UP
  [ANIMATION_STATES.WAKING_UP]: [ANIMATION_STATES.IDLE], // WAKING_UP transitions to IDLE
};

// Animation behaviors for each state
export const ANIMATION_BEHAVIORS = {
  [ANIMATION_STATES.INITIAL]: {
    blinkPattern: "none",
    eyeTracking: false,
    cleanupDelay: 0, // Manually controlled transition after initial animation + blink
    growAnimation: true,
  },
  [ANIMATION_STATES.IDLE]: {
    blinkPattern: "random",
    blinkMinGap: BLINK_CONFIG.MIN_GAP,
    blinkMaxGap: BLINK_CONFIG.MAX_GAP,
    eyeTracking: true, // Ensure this is true for IDLE state eye tracking
    cleanupDelay: 0,
  },
  [ANIMATION_STATES.THINKING]: {
    blinkPattern: "rhythmic",
    blinkInterval: BLINK_CONFIG.THINKING_INTERVAL,
    blinkDuration: BLINK_CONFIG.THINKING_RATE,
    eyeTracking: false,
    cleanupDelay: BLINK_CONFIG.RESUME_DELAY,
  },
  [ANIMATION_STATES.RECORDING]: {
    blinkPattern: "none",
    eyeTracking: true,
    cleanupDelay: 0,
  },
  [ANIMATION_STATES.REACTING]: {
    blinkPattern: "expression",
    eyeTracking: true,
    cleanupDelay: EYE_CONFIG.REACT_DELAY,
  },
  [ANIMATION_STATES.EASTER_EGG]: {
    blinkPattern: "none", // No blinking during easter egg
    eyeTracking: true, // Eyes can still track if desired, or set to false
    cleanupDelay: SPECIAL_CONFIG.DURATION, // Duration of the easter egg
    // Note: The actual animation (spin) is applied via CSS class in Mascot.svelte
  },
  [ANIMATION_STATES.ASLEEP]: {
    blinkPattern: "none", // Eyes will be managed as closed by the state store
    eyeTracking: false, // No eye tracking while asleep
    cleanupDelay: 0, // Does not auto-transition out; requires interaction
  },
  [ANIMATION_STATES.WAKING_UP]: {
    blinkPattern: "none", // Eyes controlled by wake-up animation
    eyeTracking: false, // No eye tracking during wake-up
    cleanupDelay: 1000, // Duration of the wake-up animation (ms)
  },
};

/**
 * Generates CSS variables from animation config and returns CSS string
 */
