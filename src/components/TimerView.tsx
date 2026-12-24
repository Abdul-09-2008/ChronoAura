import React, { useState, useEffect, useRef } from 'react';
import { PomodoroSettings, StudySession, AttendanceCourse } from '../types';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Sparkles, CheckCircle, Clock as ClockIcon, Disc, Timer, Flag, BookOpen, Plus } from 'lucide-react';
import confetti from 'canvas-confetti';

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

      // Realistic rain droplet plinks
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
  // Active Selected Subject
  const [selectedSubject, setSelectedSubject] = useState<string>(courses.length > 0 ? courses[0].name : 'General Study');

  // Update default selected subject if courses load
  useEffect(() => {
    if (courses.length > 0 && (!selectedSubject || selectedSubject === 'General Study')) {
      setSelectedSubject(courses[0].name);
    }
  }, [courses]);

  // Pomodoro / Countdown Timer State
  const [timerType, setTimerType] = useState<'pomodoro' | 'shortBreak' | 'longBreak'>('pomodoro');
  const [timeLeft, setTimeLeft] = useState<number>(pomodoroSettings.workMinutes * 60);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);

  // Stopwatch State
  const [stopwatchTime, setStopwatchTime] = useState<number>(0);
  const [isStopwatchRunning, setIsStopwatchRunning] = useState<boolean>(false);
  const [laps, setLaps] = useState<number[]>([]);

  // Ambient sound state
  const [activeSound, setActiveSound] = useState<'none' | 'rain' | 'cafe' | 'library'>('none');
  const [volume, setVolume] = useState<number>(0.5);

  // Session Logging Modal state
  const [showLogModal, setShowLogModal] = useState<boolean>(false);
  const [loggedNotes, setLoggedNotes] = useState<string>('');
  const [loggedRating, setLoggedRating] = useState<number>(5);
  const [completedSeconds, setCompletedSeconds] = useState<number>(0);

  // Live Clock state
  const [currentTime, setCurrentTime] = useState<Date>(new Date());

  useEffect(() => {
    const clockInterval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(clockInterval);
  }, []);

  useEffect(() => {
    if (!isTimerRunning) {
      if (timerType === 'pomodoro') setTimeLeft(pomodoroSettings.workMinutes * 60);
      else if (timerType === 'shortBreak') setTimeLeft(pomodoroSettings.shortBreakMinutes * 60);
      else if (timerType === 'longBreak') setTimeLeft(pomodoroSettings.longBreakMinutes * 60);
    }
  }, [pomodoroSettings, timerType]);

  // Pomodoro Timer Interval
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

  // Stopwatch Interval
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
    confetti({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.6 },
    });
    setCompletedSeconds(secs);
    setShowLogModal(true);
  };

  const handleStopwatchCompleteAndSave = () => {
    if (stopwatchTime < 10) return; // ignore accidental clicks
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
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Subject Selector Bar */}
      <div
        className={`p-4 sm:p-6 rounded-3xl backdrop-blur-2xl border shadow-xl flex flex-col sm:flex-row items-center justify-between transition-all gap-4 ${
          isDark ? 'bg-zinc-900/50 border-zinc-800' : 'bg-white/50 border-zinc-200'
        }`}
      >
        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-400">Current Study Subject</label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="mt-1 bg-transparent font-bold text-lg focus:outline-none cursor-pointer text-indigo-400"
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
        <div className="flex flex-wrap items-center justify-center gap-2 bg-zinc-500/10 p-2 rounded-2xl border border-zinc-500/15 w-full sm:w-auto">
          <span className="text-xs font-semibold px-2 text-zinc-400 flex items-center gap-1">
            <Disc className="w-3.5 h-3.5 animate-spin" /> Ambient:
          </span>
          {(['none', 'rain', 'cafe', 'library'] as const).map((snd) => (
            <button
              key={snd}
              onClick={() => handleSelectSound(snd)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium capitalize transition-all ${
                activeSound === snd ? 'bg-indigo-500 text-white shadow-md' : 'hover:bg-zinc-500/20'
              }`}
            >
              {snd}
            </button>
          ))}
          {activeSound !== 'none' && (
            <div className="flex items-center space-x-1 pl-2 border-l border-zinc-500/20">
              <button
                onClick={() => setVolume((v) => (v > 0 ? 0 : 0.5))}
                className="text-zinc-400 hover:text-white"
              >
                {volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="w-16 accent-indigo-500 cursor-pointer"
              />
            </div>
          )}
        </div>
      </div>

      {/* Aesthetic Clock Header */}
      <div
        className={`p-6 rounded-3xl backdrop-blur-2xl border shadow-xl flex items-center space-x-4 transition-all ${
          isDark ? 'bg-zinc-900/40 border-zinc-800' : 'bg-white/40 border-zinc-200'
        }`}
      >
        <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
          <ClockIcon className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </h2>
          <p className="text-sm text-zinc-400">
            {currentTime.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </div>

      {/* Dual Panel: Study Timer & Stopwatch side by side on the same screen */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Panel 1: Pomodoro & Countdown Timer */}
        <div
          className={`p-8 rounded-3xl backdrop-blur-3xl border shadow-2xl flex flex-col items-center text-center transition-all relative overflow-hidden ${
            isDark ? 'bg-zinc-900/60 border-zinc-800' : 'bg-white/60 border-zinc-200'
          }`}
        >
          <div className="flex items-center space-x-2 mb-6">
            <Timer className="w-5 h-5 text-indigo-400" />
            <h3 className="text-lg font-bold">Study Timer / Pomodoro</h3>
          </div>

          {/* Timer Mode Selector */}
          <div className="flex justify-center gap-1.5 p-1.5 rounded-2xl bg-zinc-500/10 border border-zinc-500/10 mb-6 w-full">
            <button
              onClick={() => handleSwitchTimerType('pomodoro')}
              className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-all ${
                timerType === 'pomodoro' ? 'bg-indigo-500 text-white shadow-lg' : 'hover:text-indigo-400'
              }`}
            >
              Pomodoro ({pomodoroSettings.workMinutes}m)
            </button>
            <button
              onClick={() => handleSwitchTimerType('shortBreak')}
              className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-all ${
                timerType === 'shortBreak' ? 'bg-indigo-500 text-white shadow-lg' : 'hover:text-indigo-400'
              }`}
            >
              Short Break
            </button>
            <button
              onClick={() => handleSwitchTimerType('longBreak')}
              className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-all ${
                timerType === 'longBreak' ? 'bg-indigo-500 text-white shadow-lg' : 'hover:text-indigo-400'
              }`}
            >
              Long Break
            </button>
          </div>

          {/* Timer Display */}
          <div className="my-6">
            <div className="text-6xl sm:text-8xl font-black tracking-tighter bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 bg-clip-text text-transparent font-mono">
              {formatTime(timeLeft)}
            </div>
          </div>

          {/* Timer Controls */}
          <div className="flex items-center space-x-3 w-full justify-center">
            <button
              onClick={() => {
                if (!isTimerRunning && activeSound !== 'none') {
                  soundSystem.startAmbient(activeSound, volume);
                }
                setIsTimerRunning(!isTimerRunning);
              }}
              className={`flex-1 max-w-[200px] flex items-center justify-center space-x-2 py-3.5 rounded-2xl font-bold text-base shadow-xl hover:scale-105 active:scale-95 transition-all ${
                isTimerRunning
                  ? 'bg-amber-500 text-white shadow-amber-500/30'
                  : 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-indigo-500/30'
              }`}
            >
              {isTimerRunning ? (
                <>
                  <Pause className="w-5 h-5" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-current" />
                  <span>Start Timer</span>
                </>
              )}
            </button>

            <button
              onClick={() => {
                setIsTimerRunning(false);
                if (timerType === 'pomodoro') setTimeLeft(pomodoroSettings.workMinutes * 60);
                else if (timerType === 'shortBreak') setTimeLeft(pomodoroSettings.shortBreakMinutes * 60);
                else if (timerType === 'longBreak') setTimeLeft(pomodoroSettings.longBreakMinutes * 60);
              }}
              title="Reset Timer"
              className="p-3.5 rounded-2xl bg-zinc-500/10 border border-zinc-500/20 hover:bg-zinc-500/20 text-zinc-400 hover:text-white transition-all"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Panel 2: Stopwatch */}
        <div
          className={`p-8 rounded-3xl backdrop-blur-3xl border shadow-2xl flex flex-col items-center text-center transition-all relative overflow-hidden ${
            isDark ? 'bg-zinc-900/60 border-zinc-800' : 'bg-white/60 border-zinc-200'
          }`}
        >
          <div className="flex items-center space-x-2 mb-6">
            <ClockIcon className="w-5 h-5 text-purple-400" />
            <h3 className="text-lg font-bold">Study Stopwatch</h3>
          </div>

          <div className="h-[43px] mb-6 flex items-center">
            <span className="text-xs text-zinc-400 font-medium">Record time for <span className="text-indigo-400 font-bold">{selectedSubject}</span></span>
          </div>

          {/* Stopwatch Display */}
          <div className="my-6">
            <div className="text-6xl sm:text-8xl font-black tracking-tighter bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 bg-clip-text text-transparent font-mono">
              {formatTime(stopwatchTime)}
            </div>
          </div>

          {/* Stopwatch Controls */}
          <div className="flex items-center space-x-3 w-full justify-center">
            <button
              onClick={() => setIsStopwatchRunning(!isStopwatchRunning)}
              className={`flex-1 max-w-[140px] flex items-center justify-center space-x-2 py-3.5 rounded-2xl font-bold text-base shadow-xl hover:scale-105 active:scale-95 transition-all ${
                isStopwatchRunning
                  ? 'bg-amber-500 text-white shadow-amber-500/30'
                  : 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-purple-500/30'
              }`}
            >
              {isStopwatchRunning ? (
                <>
                  <Pause className="w-5 h-5" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-current" />
                  <span>Start</span>
                </>
              )}
            </button>

            {stopwatchTime > 5 && !isStopwatchRunning && (
              <button
                onClick={handleStopwatchCompleteAndSave}
                className="px-4 py-3.5 rounded-2xl bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-500 shadow-lg shadow-emerald-500/25 transition-all flex items-center space-x-1"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Save Session</span>
              </button>
            )}

            <button
              onClick={() => setLaps([stopwatchTime, ...laps])}
              disabled={!isStopwatchRunning && stopwatchTime === 0}
              className="px-3 py-3.5 rounded-2xl bg-indigo-500/20 text-indigo-400 font-semibold text-sm hover:bg-indigo-500/30 disabled:opacity-50 transition-all"
            >
              Lap
            </button>

            <button
              onClick={() => {
                setIsStopwatchRunning(false);
                setStopwatchTime(0);
                setLaps([]);
              }}
              title="Reset Stopwatch"
              className="p-3.5 rounded-2xl bg-zinc-500/10 border border-zinc-500/20 hover:bg-zinc-500/20 text-zinc-400 hover:text-white transition-all"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>

          {/* Lap times list */}
          {laps.length > 0 && (
            <div className="mt-6 w-full max-h-32 overflow-y-auto space-y-1.5 pr-1">
              {laps.map((lap, idx) => (
                <div key={idx} className="flex justify-between items-center px-4 py-2 rounded-xl bg-zinc-500/10 text-xs">
                  <span className="text-zinc-400">Lap {laps.length - idx}</span>
                  <span className="font-mono font-bold">{formatTime(lap)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Manual Study Session Log Modal */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-md p-6 sm:p-8 rounded-3xl bg-zinc-900 border border-zinc-800 text-white shadow-2xl">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold">Save Study Session</h3>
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
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-indigo-500"
                  placeholder="What did you accomplish during this session?"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="flex-1 py-3 rounded-xl bg-zinc-800 text-zinc-300 font-semibold hover:bg-zinc-700 transition-colors"
                >
                  Discard
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-500/25"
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
