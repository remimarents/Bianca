<?php
declare(strict_types=1);

/**
 * Ambient life: the hotel keeps breathing while nobody is logged in.
 * Guest mood drifts here, and guest letters and booking requests arrive on their
 * authored timers (unless paused). Days, events, tasks, decisions, pause and player
 * readiness are never changed by this function; those still wait for players.
 */
const AMBIENT_STEP_SECONDS = 60;
const AMBIENT_MAX_STEPS = 30; // at most 30 minutes of catch-up per run

/** Returns the number of drift steps applied. The first call only anchors the clock. */
function ambientTick(array &$s, int $now): int {
    if (!isset($s['ambient']['at'])) {
        $s['ambient'] = ['at' => $now];
        return 0;
    }
    $steps = min(AMBIENT_MAX_STEPS, intdiv(max(0, $now - $s['ambient']['at']), AMBIENT_STEP_SECONDS));
    if ($steps === 0) {
        return 0;
    }
    // Guest letters and booking requests run on their authored timers, unless the game is paused.
    if (empty($s['paused']) && isset($s['guestMail'])) {
        updateGuestMail($s, $now);
    }
    $m = $s['metrics'];
    $target = max(20, min(90,
        50 + intdiv(($m['joy'] ?? 50) - 50, 2) + intdiv(($m['cleanliness'] ?? 50) - 50, 4)
    ));
    $changed = false;
    $s['guests'] ??= [];
    foreach ($s['guests'] as &$g) { // by reference on the real array, not a temporary copy
        $mood = (int)($g['mood'] ?? 65);
        $delta = max(-$steps, min($steps, $target - $mood));
        if ($delta !== 0) {
            $g['mood'] = max(0, min(100, $mood + $delta));
            $changed = true;
        }
    }
    unset($g);
    $s['ambient']['at'] += $steps * AMBIENT_STEP_SECONDS;
    if ($changed) {
        $s['rev']++; // clients reload instead of acting on a stale revision
    }
    return $steps;
}
