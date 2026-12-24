import React from 'react';
import { StudySession } from '../types';
import { BarChart2, Clock, Flame, Star, Trash2, Calendar, BookOpen, Award } from 'lucide-react';

interface AnalyticsViewProps {
  sessions: StudySession[];
  onDeleteSession: (sessionId: string) => Promise<void>;
  isDark: boolean;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ sessions, onDeleteSession, isDark }) => {
  const totalSeconds = sessions.reduce((acc, s) => acc + s.durationSeconds, 0);
  const totalHours = (totalSeconds / 3600).toFixed(1);
  const totalSessionsCount = sessions.length;
  const avgRating = totalSessionsCount > 0 ? (sessions.reduce((acc, s) => acc + s.productivityRating, 0) / totalSessionsCount).toFixed(1) : '0';

  // Subject breakdown
  const subjectMap: Record<string, number> = {};
  sessions.forEach((s) => {
    subjectMap[s.subject] = (subjectMap[s.subject] || 0) + s.durationSeconds;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div
        className={`p-6 rounded-3xl backdrop-blur-2xl border shadow-xl flex items-center justify-between transition-all ${
          isDark ? 'bg-zinc-900/40 border-zinc-800' : 'bg-white/40 border-zinc-200'
        }`}
      >
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <BarChart2 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Study Records & Analytics</h2>
            <p className="text-sm text-zinc-400">Review your study history, time invested, and productivity</p>
          </div>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className={`p-6 rounded-3xl backdrop-blur-2xl border shadow-xl ${isDark ? 'bg-zinc-900/60 border-zinc-800' : 'bg-white/60 border-zinc-200'}`}>
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Total Time Studied</span>
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <p className="text-4xl font-extrabold font-mono tracking-tight">{totalHours} hrs</p>
        </div>

        <div className={`p-6 rounded-3xl backdrop-blur-2xl border shadow-xl ${isDark ? 'bg-zinc-900/60 border-zinc-800' : 'bg-white/60 border-zinc-200'}`}>
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Total Sessions</span>
            <div className="w-10 h-10 rounded-2xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <p className="text-4xl font-extrabold font-mono tracking-tight">{totalSessionsCount}</p>
        </div>

        <div className={`p-6 rounded-3xl backdrop-blur-2xl border shadow-xl ${isDark ? 'bg-zinc-900/60 border-zinc-800' : 'bg-white/60 border-zinc-200'}`}>
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Avg Productivity</span>
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Star className="w-5 h-5" />
            </div>
          </div>
          <p className="text-4xl font-extrabold font-mono tracking-tight">{avgRating} / 5</p>
        </div>

        <div className={`p-6 rounded-3xl backdrop-blur-2xl border shadow-xl ${isDark ? 'bg-zinc-900/60 border-zinc-800' : 'bg-white/60 border-zinc-200'}`}>
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Study Streak</span>
            <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-400 flex items-center justify-center">
              <Flame className="w-5 h-5" />
            </div>
          </div>
          <p className="text-4xl font-extrabold font-mono tracking-tight">{sessions.length > 0 ? '🔥 Active' : '0 Days'}</p>
        </div>
      </div>

      {/* Subject Breakdown & Session History Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Subject Breakdown */}
        <div className={`p-6 rounded-3xl backdrop-blur-2xl border shadow-xl lg:col-span-1 ${isDark ? 'bg-zinc-900/60 border-zinc-800' : 'bg-white/60 border-zinc-200'}`}>
          <h3 className="text-lg font-bold mb-4">Subject Breakdown</h3>
          {Object.keys(subjectMap).length === 0 ? (
            <p className="text-sm text-zinc-400 text-center py-8">No subjects recorded yet.</p>
          ) : (
            <div className="space-y-4">
              {Object.entries(subjectMap).map(([subj, secs]) => {
                const hrs = (secs / 3600).toFixed(1);
                const percentage = totalSeconds > 0 ? (secs / totalSeconds) * 100 : 0;
                return (
                  <div key={subj} className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold">{subj}</span>
                      <span className="text-zinc-400 font-mono">{hrs} hrs ({percentage.toFixed(0)}%)</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-zinc-500/20 overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500" style={{ width: `${percentage}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Study History Log */}
        <div className={`p-6 rounded-3xl backdrop-blur-2xl border shadow-xl lg:col-span-2 ${isDark ? 'bg-zinc-900/60 border-zinc-800' : 'bg-white/60 border-zinc-200'}`}>
          <h3 className="text-lg font-bold mb-4">Recent Study Sessions</h3>
          {sessions.length === 0 ? (
            <div className="text-center py-12">
              <Award className="w-12 h-12 mx-auto text-zinc-500 mb-3 opacity-50" />
              <p className="text-sm text-zinc-400">Complete a study session or Pomodoro to see records here.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
              {sessions.map((session) => (
                <div
                  key={session.id}
                  className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${
                    isDark ? 'bg-zinc-800/50 border-zinc-700/50' : 'bg-zinc-50 border-zinc-200'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-base">{session.subject}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                        {Math.round(session.durationSeconds / 60)} mins
                      </span>
                    </div>
                    {session.notes && <p className="text-xs text-zinc-400">{session.notes}</p>}
                    <div className="flex items-center space-x-3 text-xs text-zinc-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {session.date}
                      </span>
                      <span>⭐ {session.productivityRating} / 5</span>
                    </div>
                  </div>

                  <button
                    onClick={() => onDeleteSession(session.id)}
                    className="p-2 rounded-xl text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                    title="Delete session"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
