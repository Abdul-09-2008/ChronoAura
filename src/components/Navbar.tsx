import React from 'react';
import { ActiveTab, UserSettings } from '../types';
import { Clock, BarChart2, CheckSquare, Settings, LogOut, User as UserIcon, Sparkles } from 'lucide-react';
import { User } from 'firebase/auth';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  user: User | null;
  userSettings: UserSettings | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  user,
  userSettings,
  onOpenAuth,
  onSignOut,
}) => {
  const isDark = userSettings?.theme === 'dark' || userSettings?.theme === 'academia' || userSettings?.theme === 'cozy';

  return (
    <header
      className={`sticky top-0 z-40 backdrop-blur-xl border-b transition-colors duration-300 ${
        isDark ? 'bg-zinc-900/60 border-zinc-800/80' : 'bg-white/60 border-zinc-200/80'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('timer')}>
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">
              ChronoAura
            </h1>
            <p className="text-xs text-zinc-400 font-medium hidden sm:block">Aesthetic Study & Attendance</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center space-x-1 p-1 rounded-2xl bg-zinc-500/10 border border-zinc-500/10">
          <button
            onClick={() => setActiveTab('timer')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
              activeTab === 'timer'
                ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/30'
                : 'hover:text-indigo-400'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Clock & Timers</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
              activeTab === 'analytics'
                ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/30'
                : 'hover:text-indigo-400'
            }`}
          >
            <BarChart2 className="w-4 h-4" />
            <span>Study Records</span>
          </button>

          <button
            onClick={() => setActiveTab('attendance')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
              activeTab === 'attendance'
                ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/30'
                : 'hover:text-indigo-400'
            }`}
          >
            <CheckSquare className="w-4 h-4" />
            <span>Attendance</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
              activeTab === 'settings'
                ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/30'
                : 'hover:text-indigo-400'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Settings</span>
          </button>
        </nav>

        {/* User Account / Google Sign-In */}
        <div className="flex items-center space-x-3">
          {user ? (
            <div className="flex items-center space-x-3 bg-zinc-500/10 px-3 py-1.5 rounded-2xl border border-zinc-500/10">
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName || 'User'} className="w-8 h-8 rounded-full ring-2 ring-indigo-500/50" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-indigo-500 text-white flex items-center justify-center font-bold text-xs">
                  {user.email?.charAt(0).toUpperCase() || 'U'}
                </div>
              )}
              <div className="hidden lg:block text-left">
                <p className="text-xs font-semibold truncate max-w-[120px]">{user.displayName || user.email}</p>
                <p className="text-[10px] text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                  Synced to cloud
                </p>
              </div>
              <button
                onClick={onSignOut}
                title="Sign out"
                className="p-1.5 rounded-xl hover:bg-red-500/20 hover:text-red-400 transition-colors text-zinc-400"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-medium shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              <UserIcon className="w-4 h-4" />
              <span>Connect Gmail</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <div className={`md:hidden flex items-center justify-around py-2 border-t ${isDark ? 'bg-zinc-900/90 border-zinc-800' : 'bg-white/90 border-zinc-200'}`}>
        <button
          onClick={() => setActiveTab('timer')}
          className={`flex flex-col items-center p-2 rounded-xl text-xs font-medium ${
            activeTab === 'timer' ? 'text-indigo-500' : 'text-zinc-400'
          }`}
        >
          <Clock className="w-5 h-5 mb-1" />
          <span>Timer</span>
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex flex-col items-center p-2 rounded-xl text-xs font-medium ${
            activeTab === 'analytics' ? 'text-indigo-500' : 'text-zinc-400'
          }`}
        >
          <BarChart2 className="w-5 h-5 mb-1" />
          <span>Records</span>
        </button>
        <button
          onClick={() => setActiveTab('attendance')}
          className={`flex flex-col items-center p-2 rounded-xl text-xs font-medium ${
            activeTab === 'attendance' ? 'text-indigo-500' : 'text-zinc-400'
          }`}
        >
          <CheckSquare className="w-5 h-5 mb-1" />
          <span>Attendance</span>
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          className={`flex flex-col items-center p-2 rounded-xl text-xs font-medium ${
            activeTab === 'settings' ? 'text-indigo-500' : 'text-zinc-400'
          }`}
        >
          <Settings className="w-5 h-5 mb-1" />
          <span>Settings</span>
        </button>
      </div>
    </header>
  );
};
