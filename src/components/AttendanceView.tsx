import React, { useState } from 'react';
import { AttendanceCourse, AttendanceRecord } from '../types';
import { CheckSquare, Plus, Trash2, Calendar, AlertTriangle, CheckCircle, XCircle, Sparkles, Award } from 'lucide-react';

interface AttendanceViewProps {
  courses: AttendanceCourse[];
  records: AttendanceRecord[];
  onAddCourse: (course: Omit<AttendanceCourse, 'id' | 'userId' | 'totalHeld' | 'totalAttended'>) => Promise<void>;
  onDeleteCourse: (courseId: string) => Promise<void>;
  onMarkAttendance: (courseId: string, status: 'present' | 'absent' | 'excused', notes: string) => Promise<void>;
  isDark: boolean;
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  courses,
  records,
  onAddCourse,
  onDeleteCourse,
  onMarkAttendance,
  isDark,
}) => {
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [newCourseName, setNewCourseName] = useState<string>('');
  const [newCourseCode, setNewCourseCode] = useState<string>('');
  const [newTarget, setNewTarget] = useState<number>(75);
  const [newColor, setNewColor] = useState<string>('#6366f1');

  // Modal for marking attendance
  const [selectedCourseForMark, setSelectedCourseForMark] = useState<AttendanceCourse | null>(null);
  const [attendanceStatus, setAttendanceStatus] = useState<'present' | 'absent' | 'excused'>('present');
  const [attendanceNotes, setAttendanceNotes] = useState<string>('');

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseName.trim()) return;
    await onAddCourse({
      name: newCourseName,
      code: newCourseCode || 'SUB101',
      targetPercentage: newTarget,
      color: newColor,
    });
    setNewCourseName('');
    setNewCourseCode('');
    setShowAddModal(false);
  };

  const handleMarkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseForMark) return;
    await onMarkAttendance(selectedCourseForMark.id, attendanceStatus, attendanceNotes);
    setSelectedCourseForMark(null);
    setAttendanceNotes('');
  };

  // Helper calculation for skip / attend advisor
  const getAttendanceAdvice = (attended: number, held: number, target: number) => {
    if (held === 0) return 'No classes held yet.';
    const currentPct = (attended / held) * 100;
    if (currentPct >= target) {
      // How many classes can be skipped while maintaining target?
      // (attended) / (held + x) >= target / 100 => attended * 100 >= target * held + target * x => x <= (100 * attended - target * held) / target
      const skippable = Math.floor((100 * attended - target * held) / target);
      if (skippable > 0) {
        return `You can safely skip the next ${skippable} class${skippable > 1 ? 'es' : ''} and stay above ${target}%.`;
      }
      return `You are at ${currentPct.toFixed(1)}%. Attend the next class to maintain your target.`;
    } else {
      // How many classes must be attended consecutively to reach target?
      // (attended + x) / (held + x) >= target / 100 => 100*attended + 100*x >= target*held + target*x => (100 - target)*x >= target*held - 100*attended
      const needed = Math.ceil((target * held - 100 * attended) / (100 - target));
      return `You need to attend the next ${needed} consecutive class${needed > 1 ? 'es' : ''} to reach ${target}%.`;
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div
        className={`p-6 rounded-3xl backdrop-blur-2xl border shadow-xl flex flex-col sm:flex-row items-center justify-between transition-all ${
          isDark ? 'bg-zinc-900/40 border-zinc-800' : 'bg-white/40 border-zinc-200'
        }`}
      >
        <div className="flex items-center space-x-4 mb-4 sm:mb-0">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <CheckSquare className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Attendance Tracker</h2>
            <p className="text-sm text-zinc-400">Keep track of your classes and skip calculations</p>
          </div>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center space-x-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold shadow-lg shadow-indigo-500/25 hover:scale-105 active:scale-95 transition-all"
        >
          <Plus className="w-5 h-5" />
          <span>Add Course</span>
        </button>
      </div>

      {/* Courses Grid */}
      {courses.length === 0 ? (
        <div
          className={`p-12 rounded-3xl text-center backdrop-blur-2xl border ${
            isDark ? 'bg-zinc-900/40 border-zinc-800' : 'bg-white/40 border-zinc-200'
          }`}
        >
          <Award className="w-16 h-16 mx-auto text-zinc-500 mb-4 opacity-50" />
          <h3 className="text-xl font-bold mb-2">No Courses Added Yet</h3>
          <p className="text-sm text-zinc-400 mb-6">Add your subjects to monitor attendance percentages and get smart skip advice.</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-6 py-3 rounded-2xl bg-indigo-600 text-white font-semibold shadow-lg hover:bg-indigo-500 transition-colors"
          >
            Add Your First Course
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => {
            const percentage = course.totalHeld > 0 ? (course.totalAttended / course.totalHeld) * 100 : 100;
            const isSafe = percentage >= course.targetPercentage;

            return (
              <div
                key={course.id}
                className={`p-6 rounded-3xl backdrop-blur-2xl border shadow-xl flex flex-col justify-between transition-all relative overflow-hidden ${
                  isDark ? 'bg-zinc-900/60 border-zinc-800' : 'bg-white/60 border-zinc-200'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <span className="px-3 py-1 rounded-xl text-xs font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                        {course.code}
                      </span>
                      <h3 className="text-xl font-bold mt-2">{course.name}</h3>
                    </div>
                    <button
                      onClick={() => onDeleteCourse(course.id)}
                      className="p-2 rounded-xl text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      title="Delete course"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Percentage Display */}
                  <div className="flex items-baseline justify-between mb-2">
                    <span className="text-3xl font-extrabold font-mono">
                      {percentage.toFixed(1)}%
                    </span>
                    <span className="text-xs font-semibold text-zinc-400">
                      Target: {course.targetPercentage}%
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-3 rounded-full bg-zinc-500/20 overflow-hidden mb-4">
                    <div
                      className={`h-full transition-all duration-500 ${
                        isSafe ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${Math.min(percentage, 100)}%` }}
                    />
                  </div>

                  {/* Stats & Advice */}
                  <div className="space-y-2 mb-6">
                    <div className="flex justify-between text-xs text-zinc-400">
                      <span>Attended: {course.totalAttended} / {course.totalHeld}</span>
                      <span className={isSafe ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                        {isSafe ? 'Safe' : 'Action Required'}
                      </span>
                    </div>
                    <p className="text-xs bg-zinc-500/10 p-3 rounded-2xl border border-zinc-500/10 text-zinc-300">
                      {getAttendanceAdvice(course.totalAttended, course.totalHeld, course.targetPercentage)}
                    </p>
                  </div>
                </div>

                {/* Mark Attendance Button */}
                <button
                  onClick={() => setSelectedCourseForMark(course)}
                  className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold shadow-lg shadow-indigo-500/20 transition-all flex items-center justify-center space-x-2"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Mark Attendance Today</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Course Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-md p-6 sm:p-8 rounded-3xl bg-zinc-900 border border-zinc-800 text-white shadow-2xl">
            <h3 className="text-xl font-bold mb-6">Add New Course</h3>

            <form onSubmit={handleCreateCourse} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Course Name</label>
                <input
                  type="text"
                  required
                  value={newCourseName}
                  onChange={(e) => setNewCourseName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-indigo-500"
                  placeholder="e.g. Data Structures & Algorithms"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Course Code</label>
                <input
                  type="text"
                  value={newCourseCode}
                  onChange={(e) => setNewCourseCode(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-indigo-500"
                  placeholder="e.g. CS201"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Minimum Target Percentage (%)</label>
                <input
                  type="number"
                  min="50"
                  max="95"
                  value={newTarget}
                  onChange={(e) => setNewTarget(parseInt(e.target.value) || 75)}
                  className="w-full px-4 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-3 rounded-xl bg-zinc-800 text-zinc-300 font-semibold hover:bg-zinc-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-500/25"
                >
                  Create Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mark Attendance Modal */}
      {selectedCourseForMark && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-md p-6 sm:p-8 rounded-3xl bg-zinc-900 border border-zinc-800 text-white shadow-2xl">
            <h3 className="text-xl font-bold mb-2">Mark Attendance</h3>
            <p className="text-xs text-zinc-400 mb-6">{selectedCourseForMark.name} ({selectedCourseForMark.code})</p>

            <form onSubmit={handleMarkSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Status</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setAttendanceStatus('present')}
                    className={`py-3 rounded-xl font-bold text-sm flex items-center justify-center space-x-2 transition-all ${
                      attendanceStatus === 'present' ? 'bg-emerald-600 text-white shadow-lg' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                    }`}
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Present</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttendanceStatus('absent')}
                    className={`py-3 rounded-xl font-bold text-sm flex items-center justify-center space-x-2 transition-all ${
                      attendanceStatus === 'absent' ? 'bg-red-600 text-white shadow-lg' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                    }`}
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Absent</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttendanceStatus('excused')}
                    className={`py-3 rounded-xl font-bold text-sm flex items-center justify-center space-x-2 transition-all ${
                      attendanceStatus === 'excused' ? 'bg-amber-600 text-white shadow-lg' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>Excused</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Notes (Optional)</label>
                <input
                  type="text"
                  value={attendanceNotes}
                  onChange={(e) => setAttendanceNotes(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-indigo-500"
                  placeholder="e.g. Guest lecture, lab session"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedCourseForMark(null)}
                  className="flex-1 py-3 rounded-xl bg-zinc-800 text-zinc-300 font-semibold hover:bg-zinc-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-500/25"
                >
                  Confirm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
