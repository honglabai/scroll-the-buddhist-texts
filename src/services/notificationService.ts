import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export { findDueVerseAlarm, formatAlarmTime } from '../domain/verseAlarmRules';

export async function requestWebNotificationPermission(): Promise<'granted' | 'denied' | 'default' | 'unsupported'> {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    if (window.Notification.permission === 'granted') return 'granted';
    if (window.Notification.permission === 'denied') return 'denied';
    const perm = await window.Notification.requestPermission();
    return perm;
  } catch {
    return 'unsupported';
  }
}

export function showWebVerseNotification(params: { title: string; body: string; tag?: string }): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  try {
    if (window.Notification.permission !== 'granted') return false;
    new window.Notification(params.title, {
      body: params.body,
      tag: params.tag ?? 'maeumgongdeok-verse-alarm',
      icon: '/icon-192.png',
    });
    return true;
  } catch {
    return false;
  }
}

export async function scheduleDailyPlanReminder(params: {
  planId: string;
  planTitle: string;
  hour: number;
  minute: number;
}): Promise<{ scheduled: boolean; reason?: string }> {
  if (Platform.OS === 'web') {
    return { scheduled: false, reason: '웹 환경에서는 로컬 푸시 알림이 지원되지 않습니다.' };
  }

  try {
    const perm = await Notifications.requestPermissionsAsync();
    if (perm.status !== 'granted') {
      return { scheduled: false, reason: '알림 권한이 허용되지 않았습니다.' };
    }

    // Cancel any existing notification for this planId to prevent duplicates
    await cancelPlanReminder(params.planId);

    await Notifications.scheduleNotificationAsync({
      identifier: `plan-reminder-${params.planId}`,
      content: {
        title: '마음공덕 · 오늘의 말씀',
        body: `${params.planTitle} — 오늘의 구절을 천천히 읽어보세요.`,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: params.hour,
        minute: params.minute,
      },
    });
    return { scheduled: true };
  } catch (err) {
    return {
      scheduled: false,
      reason: err instanceof Error ? err.message : '알림 예약에 실패했습니다.',
    };
  }
}

export async function cancelPlanReminder(planId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(`plan-reminder-${planId}`);
  } catch {
    // Ignore if not scheduled
  }
}

export async function scheduleVerseAlarmNotification(params: {
  alarmId: string;
  title: string;
  body: string;
  hour: number;
  minute: number;
}): Promise<{ scheduled: boolean; webInAppOnly?: boolean; reason?: string }> {
  if (Platform.OS === 'web') {
    const perm = await requestWebNotificationPermission();
    return {
      scheduled: true,
      webInAppOnly: perm !== 'granted',
    };
  }

  try {
    const perm = await Notifications.requestPermissionsAsync();
    if (perm.status !== 'granted') {
      return { scheduled: false, reason: '알림 권한이 허용되지 않았습니다.' };
    }

    await cancelVerseAlarmNotification(params.alarmId);

    await Notifications.scheduleNotificationAsync({
      identifier: `verse-alarm-${params.alarmId}`,
      content: {
        title: params.title,
        body: params.body,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: params.hour,
        minute: params.minute,
      },
    });
    return { scheduled: true };
  } catch (err) {
    return {
      scheduled: false,
      reason: err instanceof Error ? err.message : '말씀 알람 예약에 실패했습니다.',
    };
  }
}

export async function cancelVerseAlarmNotification(alarmId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(`verse-alarm-${alarmId}`);
  } catch {
    // Ignore if not scheduled
  }
}

export async function cancelAllScheduledAppNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // Ignore if notifications API unavailable
  }
}
