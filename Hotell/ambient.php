<?php
declare(strict_types=1);

/**
 * Ambient life: the hotel keeps breathing while nobody is logged in.
 * Guest mood drifts here, and guest letters and booking requests arrive on their
 * authored timers (unless paused). Days, events, tasks, decisions, pause and player
 * readiness are never changed by this function. Guests can ring reception (a phone task that
 * players must answer), but never decide or solve anything for them.
 */
const AMBIENT_STEP_SECONDS = 60;
const AMBIENT_MAX_STEPS = 30; // at most 30 minutes of catch-up per run

/** Whole days since anyone in the household was last seen. */
function absenceDays(array $s, int $now): int {
    $seen = array_column($s['players'] ?? [], 'seen');
    $last = $seen ? max($seen) : 0;
    return $last > 0 ? intdiv(max(0, $now - $last), 86400) : 0;
}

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
    // Guests may ring reception on their own during the day.
    ambientCall($s, $now);
    // Absence has mild consequences: after the first full day without anyone logged in,
    // guests settle a little lower and reputation drops by 1 per extra day (never below 20).
    $days = absenceDays($s, $now);
    if ($days === 0) {
        $s['ambient']['absenceCharged'] = 0;
    } else {
        $due = max(0, $days - 1);
        $already = $s['ambient']['absenceCharged'] ?? 0;
        if ($due > $already) {
            $s['metrics']['reputation'] = max(20, ($s['metrics']['reputation'] ?? 50) - ($due - $already));
            $s['ambient']['absenceCharged'] = $due;
            $s['rev']++;
        }
    }
    $m = $s['metrics'];
    $target = max(20, min(90,
        50 + intdiv(($m['joy'] ?? 50) - 50, 2) + intdiv(($m['cleanliness'] ?? 50) - 50, 4)
        - ($days >= 1 ? 10 : 0)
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

/**
 * A guest rings reception on their own. This becomes an ordinary phone task, so players
 * answer it and solve it with the existing choices. At most one unanswered call, and at most
 * one new call per hour. Returns true when a call was created.
 */
const AMBIENT_CALL_GAP_SECONDS = 3600;
function ambientCall(array &$s, int $now, int $odds = 10): bool {
    if (($s['phase'] ?? '') !== 'day' || !empty($s['paused']) || empty($s['guests']) || empty($s['players'])) {
        return false;
    }
    // Guests sleep between 22 and 07 Norwegian time, so nobody rings at night.
    $hour = (int)(new DateTimeImmutable('@'.$now))->setTimezone(new DateTimeZone('Europe/Oslo'))->format('G');
    if ($hour >= 22 || $hour < 7) {
        return false;
    }
    if (($s['ambientCallAt'] ?? 0) > $now - AMBIENT_CALL_GAP_SECONDS) {
        return false;
    }
    foreach ($s['tasks'] ?? [] as $t) {
        if (pendingCall($t)) {
            return false;
        }
    }
    if (random_int(1, $odds) !== 1) {
        return false;
    }
    $t = drawContent($s, 'tasks', $s['event']['category'] ?? null);
    $t['sourceId'] = $t['id'];
    $t['id'] = token();
    $t['done'] = false;
    $t['owner'] = null;
    $t['ambient'] = true;
    $team = present($s, $now) ?: array_column($s['players'], 'id');
    $guest = $s['guests'][random_int(0, count($s['guests']) - 1)];
    $t['request'] = [
        'channel' => 'phone',
        'guest' => $guest['id'], 'at' => $now,
        'girl' => $team[random_int(0, count($team) - 1)],
        'answeredBy' => null,
    ];
    $s['tasks'][] = $t;
    $s['ambientCallAt'] = $now;
    $s['rev']++;
    return true;
}
