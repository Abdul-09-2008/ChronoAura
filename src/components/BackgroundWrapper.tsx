import React from 'react';

interface BackgroundProps {
  wallpaper: string;
  theme: string;
  children: React.ReactNode;
}

const wallpapers: Record<string, string> = {
  library: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=1920&q=80',
  japandi: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1920&q=80',
  cafe: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1920&q=80',
  academia: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1920&q=80',
  pastel: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=1920&q=80',
  solid: '',
};

export const BackgroundWrapper: React.FC<BackgroundProps> = ({ wallpaper, theme, children }) => {
  const bgUrl = wallpapers[wallpaper] || wallpapers.library;
  const isDark = theme === 'dark' || theme === 'academia' || theme === 'cozy';

  return (
    <div
      className={`min-h-screen relative flex flex-col transition-colors duration-500 ${
        isDark ? 'text-zinc-100' : 'text-zinc-800'
      }`}
    >
      {/* Background Image / Gradient */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        {bgUrl ? (
          <>
            <div
              className="absolute inset-0 bg-cover bg-center filter blur-xs scale-105 transition-all duration-700"
              style={{ backgroundImage: `url(${bgUrl})` }}
            />
            <div
              className={`absolute inset-0 ${
                isDark ? 'bg-zinc-950/80 backdrop-blur-md' : 'bg-white/75 backdrop-blur-md'
              }`}
            />
          </>
        ) : (
          <div
            className={`absolute inset-0 ${
              isDark
                ? 'bg-gradient-to-br from-zinc-950 via-zinc-900 to-indigo-950'
                : 'bg-gradient-to-br from-amber-50 via-rose-50 to-indigo-50'
            }`}
          />
        )}
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col min-h-screen">{children}</div>
    </div>
  );
};
