import { describe, it, expect } from 'vitest';
import { scheduleSteps, getCurrentStep } from './scheduleData';

// A moment in Bangkok time (UTC+7), the time zone the schedule dates are in
const bkk = (iso) => new Date(`${iso}+07:00`);

describe('getCurrentStep', () => {
  it('keeps the steps in date order', () => {
    const starts = scheduleSteps.map((s) => s.start);
    expect([...starts].sort()).toEqual(starts);
  });

  it('shows the first step before anything has started', () => {
    expect(getCurrentStep(bkk('2026-01-01T12:00:00'))).toBe(1);
  });

  it.each(scheduleSteps.slice(1).map((s, i) => [scheduleSteps[i].step, s.step, s.start]))(
    'moves from step %i to step %i at midnight Bangkok time on %s',
    (before, after, start) => {
      expect(getCurrentStep(bkk(`${start}T00:00:00`))).toBe(after);
      expect(getCurrentStep(new Date(bkk(`${start}T00:00:00`).getTime() - 1))).toBe(before);
    }
  );

  it('does not change step at midnight UTC, which is 07:00 in Bangkok', () => {
    // 2026-12-14T23:30 UTC is already 15 ธ.ค. 06:30 in Bangkok: step 2 has started
    expect(getCurrentStep(new Date('2026-12-14T23:30:00Z'))).toBe(2);
  });

  it('stays on the last step after the event', () => {
    expect(getCurrentStep(bkk('2028-01-01T00:00:00'))).toBe(scheduleSteps[scheduleSteps.length - 1].step);
  });
});
