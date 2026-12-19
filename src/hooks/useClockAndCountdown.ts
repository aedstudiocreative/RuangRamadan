import {useEffect, useMemo, useState} from 'react';
import {DailyPrayerTimes, NotifiablePrayerKey} from '../types/ramadan';
import {PRAYER_LABELS} from '../data/dailyContent';

function toSeconds(timeStr?: string): number | null {
  if (!timeStr) return null;
  const m = timeStr.match(/^(\d{2}):(\d{2})$/);
  if (!m) return null;
  return Number(m[1]) * 3600 + Number(m[2]) * 60;
}

function getSecondsInTimezone(now: Date, timeZone: string): {seconds: number; clockText: string} {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZone,
    }).formatToParts(now);
    const h = Number(parts.find((p) => p.type === 'hour')?.value || 0) % 24;
    const m = Number(parts.find((p) => p.type === 'minute')?.value || 0);
    const s = Number(parts.find((p) => p.type === 'second')?.value || 0);
    return {
      seconds: h * 3600 + m * 60 + s,
      clockText: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`,
    };
  } catch {
    const h = now.getHours();
    const m = now.getMinutes();
    const s = now.getSeconds();
    return {
      seconds: h * 3600 + m * 60 + s,
      clockText: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`,
    };
  }
}

export function formatCountdown(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

export interface CountdownSummary {
  now: Date;
  clockText: string;
  currentSeconds: number;
  isFastingHours: boolean; // between imsak/subuh and maghrib
  fastTargetLabel: string;
  fastTargetTime: string;
  fastRemainingSec: number;
  fastRemainingFormatted: string;
  fastProgressPct: number; // 0-100 elapsed progress between imsak and maghrib (or maghrib to next imsak)
  nextPrayerKey: NotifiablePrayerKey;
  nextPrayerLabel: string;
  nextPrayerTime: string;
  nextPrayerRemainingSec: number;
  nextPrayerRemainingFormatted: string;
}

export function useClockAndCountdown(
  todaySchedule: DailyPrayerTimes | null,
  timeZone: string
): CountdownSummary {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return useMemo(() => {
    const {seconds: currentSeconds, clockText} = getSecondsInTimezone(now, timeZone);

    if (!todaySchedule) {
      return {
        now,
        clockText,
        currentSeconds,
        isFastingHours: false,
        fastTargetLabel: 'Berbuka Puasa (Maghrib)',
        fastTargetTime: '--:--',
        fastRemainingSec: 0,
        fastRemainingFormatted: '--:--:--',
        fastProgressPct: 0,
        nextPrayerKey: 'maghrib',
        nextPrayerLabel: 'Maghrib',
        nextPrayerTime: '--:--',
        nextPrayerRemainingSec: 0,
        nextPrayerRemainingFormatted: '--:--:--',
      };
    }

    const imsakS = toSeconds(todaySchedule.imsak) ?? 4 * 3600;
    const subuhS = toSeconds(todaySchedule.subuh) ?? 4 * 3600 + 600;
    const dzuhurS = toSeconds(todaySchedule.dzuhur) ?? 12 * 3600;
    const asharS = toSeconds(todaySchedule.ashar) ?? 15 * 3600 + 900;
    const maghribS = toSeconds(todaySchedule.maghrib) ?? 18 * 3600;
    const isyaS = toSeconds(todaySchedule.isya) ?? 19 * 3600 + 900;

    // Fasting countdown: between Imsak and Maghrib -> counting down to Berbuka Puasa (Maghrib)
    const isFastingHours = currentSeconds >= imsakS && currentSeconds < maghribS;
    let fastRemainingSec = 0;
    let fastProgressPct = 0;
    let fastTargetLabel = 'Berbuka Puasa (Maghrib)';
    let fastTargetTime = todaySchedule.maghrib;

    if (isFastingHours) {
      const totalDuration = Math.max(1, maghribS - imsakS);
      fastRemainingSec = maghribS - currentSeconds;
      fastProgressPct = Math.min(100, Math.max(0, ((currentSeconds - imsakS) / totalDuration) * 100));
    } else {
      fastTargetLabel = 'Imsak (Sahur)';
      fastTargetTime = todaySchedule.imsak;
      const nightDuration = Math.max(1, 86400 - (maghribS - imsakS));
      if (currentSeconds >= maghribS) {
        fastRemainingSec = 86400 - currentSeconds + imsakS;
        fastProgressPct = Math.min(100, Math.max(0, ((currentSeconds - maghribS) / nightDuration) * 100));
      } else {
        fastRemainingSec = imsakS - currentSeconds;
        fastProgressPct = Math.min(100, Math.max(0, ((86400 - maghribS + currentSeconds) / nightDuration) * 100));
      }
    }

    // Next prayer
    const sequence: {key: NotifiablePrayerKey; sec: number; time: string}[] = [
      {key: 'imsak', sec: imsakS, time: todaySchedule.imsak},
      {key: 'subuh', sec: subuhS, time: todaySchedule.subuh},
      {key: 'dzuhur', sec: dzuhurS, time: todaySchedule.dzuhur},
      {key: 'ashar', sec: asharS, time: todaySchedule.ashar},
      {key: 'maghrib', sec: maghribS, time: todaySchedule.maghrib},
      {key: 'isya', sec: isyaS, time: todaySchedule.isya},
    ];

    const upcoming = sequence.find((item) => item.sec > currentSeconds);
    const nextItem = upcoming || {
      key: 'imsak' as NotifiablePrayerKey,
      sec: imsakS + 86400,
      time: todaySchedule.imsak,
    };

    const nextPrayerRemainingSec = nextItem.sec - currentSeconds;

    return {
      now,
      clockText,
      currentSeconds,
      isFastingHours,
      fastTargetLabel,
      fastTargetTime,
      fastRemainingSec,
      fastRemainingFormatted: formatCountdown(fastRemainingSec),
      fastProgressPct,
      nextPrayerKey: nextItem.key,
      nextPrayerLabel: PRAYER_LABELS[nextItem.key],
      nextPrayerTime: nextItem.time,
      nextPrayerRemainingSec,
      nextPrayerRemainingFormatted: formatCountdown(nextPrayerRemainingSec),
    };
  }, [now, todaySchedule, timeZone]);
}
