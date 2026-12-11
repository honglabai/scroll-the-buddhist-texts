import { findDueVerseAlarm, formatAlarmTime } from '../src/domain/verseAlarmRules';
import type { VerseAlarm } from '../src/domain/types';

describe('Verse alarm scheduling helpers', () => {
  test('formatAlarmTime pads single-digit hours and minutes and normalizes overflow', () => {
    expect(formatAlarmTime(7, 5)).toBe('07:05');
    expect(formatAlarmTime(22, 30)).toBe('22:30');
    expect(formatAlarmTime(24, 60)).toBe('00:00');
    expect(formatAlarmTime(-1, -5)).toBe('23:55');
  });

  test('findDueVerseAlarm returns enabled alarm matching current local HH:MM once per day', () => {
    const alarms: VerseAlarm[] = [
      { id: 'a1', segmentId: 'bd-01', hour: 8, minute: 0, enabled: true },
      { id: 'a2', segmentId: 'bd-02', hour: 9, minute: 30, enabled: false },
    ];

    const morning = new Date(2026, 4, 15, 8, 0, 10);
    expect(findDueVerseAlarm(alarms, morning)?.id).toBe('a1');

    // Disabled alarm at 09:30 must not fire
    const disabledSlot = new Date(2026, 4, 15, 9, 30, 0);
    expect(findDueVerseAlarm(alarms, disabledSlot)).toBeNull();

    // Already triggered today must not fire again today
    const alreadyTriggered: VerseAlarm[] = [
      { id: 'a1', segmentId: 'bd-01', hour: 8, minute: 0, enabled: true, lastTriggeredDate: '2026-05-15' },
    ];
    expect(findDueVerseAlarm(alreadyTriggered, morning)).toBeNull();

    // Fires again on the next day
    const nextMorning = new Date(2026, 4, 16, 8, 0, 0);
    expect(findDueVerseAlarm(alreadyTriggered, nextMorning)?.id).toBe('a1');
  });
});
