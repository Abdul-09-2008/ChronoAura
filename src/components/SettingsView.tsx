import React, { useState } from 'react';
import { UserSettings, PomodoroSettings } from '../types';
import { Settings, Palette, Image as ImageIcon, Timer, User, ShieldCheck } from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';

interface SettingsViewProps {
  userSettings: UserSettings;
  onUpdateSettings: (newSettings: Partial<UserSettings>) => Promise<void>;
  user: FirebaseUser | null;
  isDark: boolean;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ userSettings, onUpdateSettings, user, isDark }) => {
  const [workMins, setWorkMins] = useState<number>(userSettings.pomodoroSettings.workMinutes);
  const [shortBreakMins, setShortBreakMins] = useState<number>(userSettings.pomodoroSettings.shortBreakMinutes);
  const [longBreakMins, setLongBreakMins] = useState<number>(userSettings.pomodoroSettings.longBreakMinutes);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  const handleThemeChange = async (theme: UserSettings['theme']) => {
    await onUpdateSettings({ theme });
  };

  const handleWallpaperChange = async (wallpaper: string) => {
    await onUpdateSettings({ wallpaper });
  };

  const handlePomodoroSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const pomodoroSettings: PomodoroSettings = {
      ...userSettings.pomodoroSettings,
      workMinutes: workMins,
      shortBreakMinutes: shortBreakMins,
      longBreakMinutes: longBreakMins,
    };
    await onUpdateSettings({ pomodoroSettings });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div
        className={`p-6 rounded-3xl backdrop-blur-2xl border shadow-xl flex items-center space-x-4 transition-all ${
          isDark ? 'bg-zinc-900/40 border-zinc-800' : 'bg-white/40 border-zinc-200'
        }`}
      >
        <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
          <Settings className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Preferences & Customization</h2>
          <p className="text-sm text-zinc-400">Tailor your aesthetic study environment and Pomodoro intervals</p>
        </div>
      </div>

      {/* Account Info Card */}
      <div className={`p-6 sm:p-8 rounded-3xl backdrop-blur-2xl border shadow-xl space-y-4 ${isDark ? 'bg-zinc-900/60 border-zinc-800' : 'bg-white/60 border-zinc-200'}`}>
        <div className="flex items-center space-x-3">
          <User className="w-5 h-5 text-indigo-400" />
          <h3 className="text-lg font-bold">Account & Database Sync</h3>
        </div>
        {user ? (
          <div className="flex items-center justify-between p-4 rounded-2xl bg-zinc-500/10 border border-zinc-500/10">
            <div className="flex items-center space-x-3">
              {user.photoURL ? (
                <img src={user.photoURL} alt="Avatar" className="w-10 h-10 rounded-full" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold">
                  {user.email?.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <p className="font-semibold">{user.displayName || 'Connected User'}</p>
                <p className="text-xs text-zinc-400">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center space-x-1.5 text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20">
              <ShieldCheck className="w-4 h-4" />
              <span>Database Safe</span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-zinc-400">
            Connect your Gmail account via the top navbar to automatically back up records to your secure Firestore database.
          </p>
        )}
      </div>

      {/* Theme Switcher */}
      <div className={`p-6 sm:p-8 rounded-3xl backdrop-blur-2xl border shadow-xl space-y-4 ${isDark ? 'bg-zinc-900/60 border-zinc-800' : 'bg-white/60 border-zinc-200'}`}>
        <div className="flex items-center space-x-3">
          <Palette className="w-5 h-5 text-indigo-400" />
          <h3 className="text-lg font-bold">Theme Mode</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { id: 'dark', name: 'Dark Zen', bg: 'bg-zinc-950 text-white border-zinc-700' },
            { id: 'academia', name: 'Dark Academia', bg: 'bg-stone-950 text-amber-100 border-stone-800' },
            { id: 'cozy', name: 'Cozy Cafe', bg: 'bg-amber-950 text-amber-200 border-amber-900' },
            { id: 'light', name: 'Minimalist Light', bg: 'bg-white text-zinc-800 border-zinc-300' },
            { id: 'pastel', name: 'Pastel Dream', bg: 'bg-rose-50 text-zinc-800 border-rose-200' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => handleThemeChange(t.id as any)}
              className={`p-4 rounded-2xl border font-semibold text-xs sm:text-sm flex flex-col items-center justify-center space-y-2 transition-all ${t.bg} ${
                userSettings.theme === t.id ? 'ring-2 ring-indigo-500 shadow-lg scale-105' : 'opacity-80 hover:opacity-100'
              }`}
            >
              <span>{t.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Wallpaper Switcher */}
      <div className={`p-6 sm:p-8 rounded-3xl backdrop-blur-2xl border shadow-xl space-y-4 ${isDark ? 'bg-zinc-900/60 border-zinc-800' : 'bg-white/60 border-zinc-200'}`}>
        <div className="flex items-center space-x-3">
          <ImageIcon className="w-5 h-5 text-indigo-400" />
          <h3 className="text-lg font-bold">Aesthetic Wallpapers</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {[
            { id: 'library', name: 'Cozy Rainy Library', img: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=400&q=80' },
            { id: 'japandi', name: 'Minimalist Japandi', img: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=400&q=80' },
            { id: 'cafe', name: 'Warm Coffee Shop', img: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=400&q=80' },
            { id: 'academia', name: 'Night Academia', img: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=400&q=80' },
            { id: 'pastel', name: 'Pastel Dreamy Study', img: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=400&q=80' },
            { id: 'solid', name: 'Clean Gradient', img: '' },
          ].map((w) => (
            <button
              key={w.id}
              onClick={() => handleWallpaperChange(w.id)}
              className={`relative h-24 rounded-2xl overflow-hidden border transition-all group ${
                userSettings.wallpaper === w.id ? 'ring-2 ring-indigo-500 shadow-xl scale-[1.02]' : 'opacity-70 hover:opacity-100'
              }`}
            >
              {w.img ? (
                <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${w.img})` }} />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-600 to-purple-600" />
              )}
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center p-2 text-center">
                <span className="text-xs font-bold text-white drop-shadow">{w.name}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Pomodoro Durations */}
      <div className={`p-6 sm:p-8 rounded-3xl backdrop-blur-2xl border shadow-xl space-y-6 ${isDark ? 'bg-zinc-900/60 border-zinc-800' : 'bg-white/60 border-zinc-200'}`}>
        <div className="flex items-center space-x-3">
          <Timer className="w-5 h-5 text-indigo-400" />
          <h3 className="text-lg font-bold">Pomodoro Durations (Minutes)</h3>
        </div>

        <form onSubmit={handlePomodoroSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Focus Work</label>
              <input
                type="number"
                min="1"
                max="120"
                value={workMins}
                onChange={(e) => setWorkMins(parseInt(e.target.value) || 25)}
                className="w-full px-4 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Short Break</label>
              <input
                type="number"
                min="1"
                max="30"
                value={shortBreakMins}
                onChange={(e) => setShortBreakMins(parseInt(e.target.value) || 5)}
                className="w-full px-4 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Long Break</label>
              <input
                type="number"
                min="1"
                max="60"
                value={longBreakMins}
                onChange={(e) => setLongBreakMins(parseInt(e.target.value) || 15)}
                className="w-full px-4 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            {savedSuccess && <span className="text-xs text-emerald-400 font-semibold animate-pulse">Settings saved successfully!</span>}
            <button
              type="submit"
              className="ml-auto px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold shadow-lg shadow-indigo-500/25 transition-all"
            >
              Save Intervals
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
