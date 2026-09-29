export interface DaySchedule {
  open: string;  // "HH:MM"
  close: string; // "HH:MM"
}

// Öffnungszeiten Calwer Pizza & Kebaphaus
// 0=So, 1=Mo, 2=Di, 3=Mi, 4=Do, 5=Fr, 6=Sa
const HOURS: Record<number, DaySchedule | null> = {
  0: { open: '11:00', close: '22:00' }, // Sonntag
  1: { open: '11:00', close: '22:00' }, // Montag
  2: { open: '11:00', close: '22:00' }, // Dienstag
  3: { open: '11:00', close: '22:00' }, // Mittwoch
  4: { open: '11:00', close: '22:00' }, // Donnerstag
  5: { open: '11:00', close: '23:00' }, // Freitag
  6: { open: '11:00', close: '23:00' }, // Samstag
};

const DAY_NAMES = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function isOpen(now: Date = new Date()): boolean {
  const day = now.getDay();
  const schedule = HOURS[day];
  if (!schedule) return false;
  const current = now.getHours() * 60 + now.getMinutes();
  return current >= toMinutes(schedule.open) && current < toMinutes(schedule.close);
}

export function getNextOpenInfo(now: Date = new Date()): string {
  for (let i = 0; i <= 7; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    const day = d.getDay();
    const schedule = HOURS[day];
    if (!schedule) continue;
    if (i === 0) {
      const current = now.getHours() * 60 + now.getMinutes();
      if (current < toMinutes(schedule.open)) {
        return `Heute ab ${schedule.open} Uhr`;
      }
      continue;
    }
    return i === 1 ? `Morgen ab ${schedule.open} Uhr` : `${DAY_NAMES[day]} ab ${schedule.open} Uhr`;
  }
  return 'bald wieder';
}

export function getTodayHours(now: Date = new Date()): string {
  const schedule = HOURS[now.getDay()];
  if (!schedule) return 'Heute geschlossen';
  return `${schedule.open}–${schedule.close} Uhr`;
}
