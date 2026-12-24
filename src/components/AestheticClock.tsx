import React, { useState, useEffect } from 'react';

interface AestheticClockProps {
  isDark: boolean;
}

export const AestheticClock: React.FC<AestheticClockProps> = ({ isDark }) => {
  const [time, setTime] = useState<Date>(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const hours24 = time.getHours();
  const hours12 = hours24 % 12 || 12;
  const minutes = time.getMinutes().toString().padStart(2, '0');
  const ampm = hours24 >= 12 ? 'PM' : 'AM';

  const dayName = time.toLocaleDateString([], { weekday: 'long' }).toUpperCase();
  const dateStr = `${time.getDate()} ${time.toLocaleDateString([], { month: 'long' }).toUpperCase()}`;

  let greeting = 'GOOD MORNING';
  if (hours24 >= 12 && hours24 < 17) greeting = 'GOOD AFTERNOON';
  else if (hours24 >= 17) greeting = 'GOOD EVENING';

  const totalSecondsInDay = 24 * 3600;
  const currentSecondsInDay = hours24 * 3600 + time.getMinutes() * 60 + time.getSeconds();
  const dayProgressPercent = Math.round((currentSecondsInDay / totalSecondsInDay) * 100);
  const remainingSeconds = totalSecondsInDay - currentSecondsInDay;
  const remHours = Math.floor(remainingSeconds / 3600);
  const remMins = Math.floor((remainingSeconds % 3600) / 60);

  const dayProgressFraction = currentSecondsInDay / totalSecondsInDay;
  const radius = 115;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - dayProgressFraction * circumference;

  return (
    <div className="flex flex-col items-center justify-center">
      {/* Big Circular Clock Card in Center */}
      <div className="relative w-72 h-72 sm:w-80 sm:h-80 rounded-full bg-zinc-950/90 border border-zinc-800/80 shadow-2xl flex flex-col items-center justify-center p-6 text-center backdrop-blur-xl overflow-hidden ring-1 ring-white/10">
        
        <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none p-4" viewBox="0 0 260 260">
          <circle
            cx="130"
            cy="130"
            r={radius}
            fill="none"
            stroke="rgba(255, 255, 255, 0.05)"
            strokeWidth="2"
            strokeDasharray="4 6"
          />
          <circle
            cx="130"
            cy="130"
            r={radius}
            fill="none"
            stroke="url(#clockGradient)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-1000"
          />
          <defs>
            <linearGradient id="clockGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2dd4bf" />
              <stop offset="50%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#c084fc" />
            </linearGradient>
          </defs>
        </svg>

        <div className="relative z-10 space-y-2">
          <p className="text-xs font-mono tracking-widest text-zinc-400 font-semibold">
            {dayName} &bull; {dateStr}
          </p>

          <div className="flex items-baseline justify-center space-x-1.5 my-1">
            <span className="text-4xl sm:text-6xl font-black font-mono tracking-tighter text-white drop-shadow-md">
              {hours12}:{minutes}
            </span>
            <span className="text-xs sm:text-sm font-bold text-zinc-400 font-mono">
              {ampm}
            </span>
          </div>

          <p className="text-xs font-mono tracking-wider text-teal-400 font-semibold">
            {greeting} &bull; FOCUS
          </p>
        </div>

        <div className="absolute inset-4 rounded-full border border-white/5 pointer-events-none" />
      </div>

      {/* Bottom Day Progress Bar */}
      <div className="mt-4 w-full max-w-xs flex items-center justify-between text-xs font-mono text-zinc-400 px-2">
        <span>{remHours}h {remMins}m left</span>
        <div className="flex-1 mx-3 h-1.5 rounded-full bg-zinc-800/80 overflow-hidden flex">
          <div
            className="h-full bg-gradient-to-r from-teal-400 via-indigo-500 to-purple-500 transition-all duration-1000"
            style={{ width: `${dayProgressPercent}%` }}
          />
        </div>
        <span>{dayProgressPercent}% day</span>
      </div>
    </div>
  );
};
