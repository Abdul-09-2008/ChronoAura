export type TimerMode = 'pomodoro' | 'shortBreak' | 'longBreak' | 'stopwatch' | 'countdown';

export interface PomodoroSettings {
  workMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  autoStartBreaks: boolean;
  autoStartPomodoros: boolean;
}

export interface UserSettings {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  theme: 'dark' | 'light' | 'cozy' | 'academia' | 'pastel';
  wallpaper: string;
  pomodoroSettings: PomodoroSettings;
  updatedAt: string;
}

export interface StudySession {
  id: string;
  userId: string;
  subject: string;
  durationSeconds: number;
  date: string; // YYYY-MM-DD
  notes: string;
  productivityRating: number; // 1 to 5
  tags: string[];
}

export interface AttendanceCourse {
  id: string;
  userId: string;
  name: string;
  code: string;
  targetPercentage: number;
  color: string;
  totalHeld: number;
  totalAttended: number;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  courseId: string;
  date: string; // YYYY-MM-DD
  status: 'present' | 'absent' | 'excused';
  notes: string;
}

export type ActiveTab = 'timer' | 'analytics' | 'attendance' | 'settings';
