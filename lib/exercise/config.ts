// One simulated minute passes every (60 / SIM_SPEED) real seconds.
export const SIM_SPEED = 6
// Simulated minutes needed to complete a restore after isolation.
export const RESTORE_MINUTES = 3
// Acknowledging a high/critical alert within this window earns the timeliness bonus.
export const TIMELY_ACK_MINUTES = 3
// Score deducted per system-minute in which a system is unavailable.
export const DOWNTIME_POINTS_PER_SYSTEM_MINUTE = 0.5
