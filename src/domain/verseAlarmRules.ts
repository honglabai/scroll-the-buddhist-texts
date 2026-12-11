import { formatLocalDay } from './readingRules';
import type { VerseAlarm } from './types';

export function formatAlarmTime(hour: number, minute: number): string {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  const m = ((Math.floor(minute) % 60) + 60) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function findDueVerseAlarm(
  alarms: VerseAlarm[] | undefined,
  now: Date = new Date()
): VerseAlarm | null {
  if (!alarms || alarms.length === 0) return null;
  const todayKey = formatLocalDay(now);
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();

  for (const alarm of alarms) {
    if (!alarm.enabled) continue;
    if (
      alarm.hour === currentHour &&
      alarm.minute === currentMinute &&
      alarm.lastTriggeredDate !== todayKey
    ) {
      return alarm;
    }
  }
  return null;
}
