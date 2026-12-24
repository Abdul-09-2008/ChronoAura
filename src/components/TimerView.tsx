import React, { useState, useEffect, useRef } from 'react';
import { PomodoroSettings, StudySession, AttendanceCourse } from '../types';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Sparkles, CheckCircle, Clock as ClockIcon, Disc, Timer, Flag, BookOpen } from 'lucide-react';
import confetti from 'canvas-confetti';
import { AestheticClock } from './AestheticClock';

interface TimerViewProps {
  pomodoroSettings: PomodoroSettings;
  courses: AttendanceCourse[];
  onSaveStudySession: (session: Omit<StudySession, 'id' | 'userId'>) => Promise<void>;
  isDark: boolean;
}

// Highly polished Web Audio API Synthesizer for cozy, realistic ambient sounds
class WebAudioSoundSystem {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private sourceNode: AudioNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private dropletInterval: any = null;

  startAmbient(type: 'rain' | 'cafe' | 'library', volume: number) {
    this.stopAmbient();
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }

      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.setValueAtTime(volume, this.ctx.currentTime);

      const bufferSize = this.ctx.sampleRate * 3;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;

      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        if (type === 'rain') {
          b0 = 0.997 * b0 + white * 0.0555;
          b1 = 0.985 * b1 + white * 0.0750;
          b2 = 0.950 * b2 + white * 0.1538;
          data[i] = (b0 + b1 + b2 + white * 0.1) * 0.08;
        } else if (type === 'cafe') {
          b0 = (b0 + (0.02 * white)) / 1.02;
          data[i] = b0 * 3.0;
        } else {
          b0 = (b0 + (0.008 * white)) / 1.008;
          data[i] = b0 * 2.0;
        }
      }

      const noiseSource = this.ctx.createBufferSource();
      noiseSource.buffer = buffer;
      noiseSource.loop = true;

      this.filterNode = this.ctx.createBiquadFilter();
      this.filterNode.type = 'lowpass';
      this.filterNode.frequency.value = type === 'rain' ? 850 : type === 'cafe' ? 500 : 200;

      noiseSource.connect(this.filterNode);
      this.filterNode.connect(this.gainNode);
      this.gainNode.connect(this.ctx.destination);
      noiseSource.start();
      this.sourceNode = noiseSource;

      if (type === 'rain' && this.ctx) {
        const audioCtx = this.ctx;
        const mainGain = this.gainNode;
        this.dropletInterval = setInterval(() => {
          if (!audioCtx || audioCtx.state === 'closed') return;
          if (Math.random() > 0.4) {
            const osc = audioCtx.createOscillator();
            const dropGain = audioCtx.createGain();
            const freq = 1200 + Math.random() * 800;
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.7, audioCtx.currentTime + 0.08);
            dropGain.gain.setValueAtTime(0.015, audioCtx.currentTime);
            dropGain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.08);
            osc.connect(dropGain);
            dropGain.connect(mainGain);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.08);
          }
        }, 120);
      }
    } catch (e) {
      console.error('Web Audio ambient start error:', e);
    }
  }

  setVolume(volume: number) {
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setValueAtTime(volume, this.ctx.currentTime);
    }
  }

  stopAmbient() {
    if (this.dropletInterval) {
      clearInterval(this.dropletInterval);
      this.dropletInterval = null;
    }
    try {
      if (this.sourceNode && 'stop' in this.sourceNode) {
        (this.sourceNode as AudioBufferSourceNode).stop();
      }
      if (this.ctx && this.ctx.state !== 'closed') {
        this.ctx.close();
      }
    } catch (e) {
      // ignore
    }
    this.ctx = null;
    this.gainNode = null;
    this.sourceNode = null;
  }

  playChime() {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') ctx.resume();

      const now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        gain.gain.setValueAtTime(0.2, now + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.8);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.8);
      });
    } catch (e) {
      console.error('Chime error:', e);
    }
  }
}

const soundSystem = new WebAudioSoundSystem();

export const TimerView: React.FC<TimerViewProps> = ({ pomodoroSettings, courses, onSaveStudySession, isDark }) => {
  const [selectedSubject, setSelectedSubject] = useState<string>(courses.length > 0 ? courses[0].name : 'General Study');

  useEffect(() => {
    if (courses.length > 0 && (!selectedSubject || selectedSubject === 'General Study')) {
      setSelectedSubject(courses[0].name);
    }
  }, [courses]);

  const [timerType, setTimerType] = useState<'pomodoro' | 'shortBreak' | 'longBreak'>('pomodoro');
  const [timeLeft, setTimeLeft] = useState<number>(pomodoroSettings.workMinutes * 60);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);

  const [stopwatchTime, setStopwatchTime] = useState<number>(0);
  const [isStopwatchRunning, setIsStopwatchRunning] = useState<boolean>(false);

  const [activeSound, setActiveSound] = useState<'none' | 'rain' | 'cafe' | 'library'>('none');
  const [volume, setVolume] = useState<number>(0.5);

  const [showLogModal, setShowLogModal] = useState<boolean>(false);
  const [loggedNotes, setLoggedNotes] = useState<string>('');
  const [loggedRating, setLoggedRating] = useState<number>(5);
  const [completedSeconds, setCompletedSeconds] = useState<number>(0);

  useEffect(() => {
    if (!isTimerRunning) {
      if (timerType === 'pomodoro') setTimeLeft(pomodoroSettings.workMinutes * 60);
      else if (timerType === 'shortBreak') setTimeLeft(pomodoroSettings.shortBreakMinutes * 60);
      else if (timerType === 'longBreak') setTimeLeft(pomodoroSettings.longBreakMinutes * 60);
    }
  }, [pomodoroSettings, timerType]);

  useEffect(() => {
    let timerInterval: any = null;
    if (isTimerRunning) {
      timerInterval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setIsTimerRunning(false);
            soundSystem.playChime();
            const workedSecs = timerType === 'pomodoro' ? pomodoroSettings.workMinutes * 60 : 0;
            if (timerType === 'pomodoro' && workedSecs > 0) {
              triggerCompletion(workedSecs);
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerInterval);
  }, [isTimerRunning, timerType, pomodoroSettings]);

  useEffect(() => {
    let stopwatchInterval: any = null;
    if (isStopwatchRunning) {
      stopwatchInterval = setInterval(() => {
        setStopwatchTime((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(stopwatchInterval);
  }, [isStopwatchRunning]);

  const triggerCompletion = (secs: number) => {
    confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    setCompletedSeconds(secs);
    setShowLogModal(true);
  };

  const handleStopwatchCompleteAndSave = () => {
    if (stopwatchTime < 10) return;
    setIsStopwatchRunning(false);
    setCompletedSeconds(stopwatchTime);
    setShowLogModal(true);
  };

  const handleSwitchTimerType = (type: 'pomodoro' | 'shortBreak' | 'longBreak') => {
    setIsTimerRunning(false);
    setTimerType(type);
    if (type === 'pomodoro') setTimeLeft(pomodoroSettings.workMinutes * 60);
    if (type === 'shortBreak') setTimeLeft(pomodoroSettings.shortBreakMinutes * 60);
    if (type === 'longBreak') setTimeLeft(pomodoroSettings.longBreakMinutes * 60);
  };

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSelectSound = (snd: 'none' | 'rain' | 'cafe' | 'library') => {
    setActiveSound(snd);
    if (snd === 'none') {
      soundSystem.stopAmbient();
    } else {
      soundSystem.startAmbient(snd, volume);
    }
  };

  useEffect(() => {
    soundSystem.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    return () => {
      soundSystem.stopAmbient();
    };
  }, []);

  const handleSaveLoggedSession = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveStudySession({
      subject: selectedSubject || 'General Study',
      durationSeconds: completedSeconds,
      date: new Date().toISOString().split('T')[0],
      notes: loggedNotes,
      productivityRating: loggedRating,
      tags: ['Study', selectedSubject],
    });
    setShowLogModal(false);
    setLoggedNotes('');
    setStopwatchTime(0);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-3 space-y-3">
      {/* Top Bar: Subject Selector & Ambient Sounds */}
      <div
        className={`p-2.5 sm:p-3.5 rounded-2xl backdrop-blur-xl border shadow-lg flex flex-col sm:flex-row items-center justify-between transition-all gap-3 ${
          isDark ? 'bg-zinc-900/50 border-zinc-800' : 'bg-white/50 border-zinc-200'
        }`}
      >
        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400">Subject</label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="bg-transparent font-bold text-sm focus:outline-none cursor-pointer text-indigo-400"
            >
              {courses.length === 0 ? (
                <option value="General Study" className="bg-zinc-900 text-white">General Study</option>
              ) : (
                courses.map((c) => (
                  <option key={c.id} value={c.name} className="bg-zinc-900 text-white">
                    {c.name} ({c.code})
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {/* Ambient Sound Selector */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 bg-zinc-500/10 p-1.5 rounded-xl border border-zinc-500/15">
          <span className="text-[10px] font-semibold px-1 text-zinc-400 flex items-center gap-1">
            <Disc className="w-3 h-3 animate-spin" /> Ambient:
          </span>
          {(['none', 'rain', 'cafe', 'library'] as const).map((snd) => (
            <button
              key={snd}
              onClick={() => handleSelectSound(snd)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-all ${
                activeSound === snd ? 'bg-indigo-500 text-white shadow-md' : 'hover:bg-zinc-500/20'
              }`}
            >
              {snd}
            </button>
          ))}
          {activeSound !== 'none' && (
            <div className="flex items-center space-x-1 pl-1.5 border-l border-zinc-500/20">
              <button
                onClick={() => setVolume((v) => (v > 0 ? 0 : 0.5))}
                className="text-zinc-400 hover:text-white"
              >
                {volume === 0 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="w-14 accent-indigo-500 cursor-pointer"
              />
            </div>
          )}
        </div>
      </div>

      {/* 3-Column Layout: Pomodoro Timer (Left) | BIG Center Aesthetic Clock | Stopwatch (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
        
        {/* Left Column: Pomodoro Timer */}
        <div
          className={`p-5 rounded-3xl backdrop-blur-2xl border shadow-xl flex flex-col items-center text-center transition-all ${
            isDark ? 'bg-zinc-900/60 border-zinc-800' : 'bg-white/60 border-zinc-200'
          }`}
        >
          <div className="flex items-center space-x-1.5 mb-2">
            <Timer className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-bold">Pomodoro Timer</h3>
          </div>

          <div className="flex justify-center gap-1 p-1 rounded-xl bg-zinc-500/10 border border-zinc-500/10 mb-3 w-full">
            <button
              onClick={() => handleSwitchTimerType('pomodoro')}
              className={`flex-1 py-1 rounded-lg text-[10px] font-semibold transition-all ${
                timerType === 'pomodoro' ? 'bg-indigo-500 text-white shadow' : 'hover:text-indigo-400'
              }`}
            >
              Focus ({pomodoroSettings.workMinutes}m)
            </button>
            <button
              onClick={() => handleSwitchTimerType('shortBreak')}
              className={`flex-1 py-1 rounded-lg text-[10px] font-semibold transition-all ${
                timerType === 'shortBreak' ? 'bg-indigo-500 text-white shadow' : 'hover:text-indigo-400'
              }`}
            >
              Break
            </button>
            <button
              onClick={() => handleSwitchTimerType('longBreak')}
              className={`flex-1 py-1 rounded-lg text-[10px] font-semibold transition-all ${
                timerType === 'longBreak' ? 'bg-indigo-500 text-white shadow' : 'hover:text-indigo-400'
              }`}
            >
              Long
            </button>
          </div>

          <div className="my-1">
            <div className="text-4xl sm:text-5xl font-black tracking-tighter bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 bg-clip-text text-transparent font-mono">
              {formatTime(timeLeft)}
            </div>
          </div>

          <div className="flex items-center space-x-2 mt-3 w-full justify-center">
            <button
              onClick={() => {
                if (!isTimerRunning && activeSound !== 'none') {
                  soundSystem.startAmbient(activeSound, volume);
                }
                setIsTimerRunning(!isTimerRunning);
              }}
              className={`flex-1 py-2.5 rounded-xl font-bold text-xs shadow-lg transition-all ${
                isTimerRunning
                  ? 'bg-amber-500 text-white shadow-amber-500/20'
                  : 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-indigo-500/20'
              }`}
            >
              {isTimerRunning ? 'Pause' : 'Start'}
            </button>
            <button
              onClick={() => {
                setIsTimerRunning(false);
                if (timerType === 'pomodoro') setTimeLeft(pomodoroSettings.workMinutes * 60);
                else if (timerType === 'shortBreak') setTimeLeft(pomodoroSettings.shortBreakMinutes * 60);
                else if (timerType === 'longBreak') setTimeLeft(pomodoroSettings.longBreakMinutes * 60);
              }}
              className="p-2.5 rounded-xl bg-zinc-500/10 border border-zinc-500/20 text-zinc-400 hover:text-white transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Center Column: BIG Aesthetic Clock (Largest Element) */}
        <div className="flex justify-center scale-105">
          <AestheticClock isDark={isDark} />
        </div>

        {/* Right Column: Stopwatch */}
        <div
          className={`p-5 rounded-3xl backdrop-blur-2xl border shadow-xl flex flex-col items-center text-center transition-all ${
            isDark ? 'bg-zinc-900/60 border-zinc-800' : 'bg-white/60 border-zinc-200'
          }`}
        >
          <div className="flex items-center space-x-1.5 mb-2">
            <ClockIcon className="w-4 h-4 text-purple-400" />
            <h3 className="text-sm font-bold">Stopwatch</h3>
          </div>

          <div className="h-[28px] mb-3 flex items-center">
            <span className="text-[10px] text-zinc-400">For <span className="text-indigo-400 font-bold">{selectedSubject}</span></span>
          </div>

          <div className="my-1">
            <div className="text-4xl sm:text-5xl font-black tracking-tighter bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 bg-clip-text text-transparent font-mono">
              {formatTime(stopwatchTime)}
            </div>
          </div>

          <div className="flex items-center space-x-2 mt-3 w-full justify-center">
            <button
              onClick={() => setIsStopwatchRunning(!isStopwatchRunning)}
              className={`flex-1 py-2.5 rounded-xl font-bold text-xs shadow-lg transition-all ${
                isStopwatchRunning
                  ? 'bg-amber-500 text-white shadow-amber-500/20'
                  : 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-purple-500/20'
              }`}
            >
              {isStopwatchRunning ? 'Pause' : 'Start'}
            </button>

            {stopwatchTime > 5 && !isStopwatchRunning && (
              <button
                onClick={handleStopwatchCompleteAndSave}
                className="px-2.5 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-[11px] hover:bg-emerald-500 transition-all"
              >
                Save
              </button>
            )}

            <button
              onClick={() => {
                setIsStopwatchRunning(false);
                setStopwatchTime(0);
              }}
              className="p-2.5 rounded-xl bg-zinc-500/10 border border-zinc-500/20 text-zinc-400 hover:text-white transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>

      {/* Manual Study Session Log Modal */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-md p-6 rounded-3xl bg-zinc-900 border border-zinc-800 text-white shadow-2xl">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold">Save Study Session</h3>
                <p className="text-xs text-zinc-400">Subject: <span className="text-indigo-400 font-bold">{selectedSubject}</span></p>
              </div>
            </div>

            <form onSubmit={handleSaveLoggedSession} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Productivity Rating (1-5)</label>
                <div className="flex space-x-2">
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <button
                      type="button"
                      key={rating}
                      onClick={() => setLoggedRating(rating)}
                      className={`flex-1 py-2 rounded-xl font-bold transition-all ${
                        loggedRating === rating ? 'bg-indigo-600 text-white shadow-lg' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                      }`}
                    >
                      {rating} ⭐
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Session Notes (Optional)</label>
                <textarea
                  value={loggedNotes}
                  onChange={(e) => setLoggedNotes(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-800 border border-zinc-700 text-white text-sm focus:outline-none focus:border-indigo-500"
                  placeholder="What did you accomplish?"
                />
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-semibold text-sm hover:bg-zinc-700 transition-colors"
                >
                  Discard
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-500 transition-colors shadow-lg"
                >
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
