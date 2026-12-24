import React, { useState, useEffect } from 'react';
import { ActiveTab, UserSettings, StudySession, AttendanceCourse, AttendanceRecord } from './types';
import { auth, googleProvider, db, isFirebaseConfigured, testConnection, handleFirestoreError } from './firebase';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { collection, doc, getDoc, setDoc, addDoc, deleteDoc, getDocs, updateDoc, increment } from 'firebase/firestore';

import { BackgroundWrapper } from './components/BackgroundWrapper';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { TimerView } from './components/TimerView';
import { AnalyticsView } from './components/AnalyticsView';
import { AttendanceView } from './components/AttendanceView';
import { SettingsView } from './components/SettingsView';

const defaultSettings: UserSettings = {
  uid: '',
  email: '',
  displayName: '',
  photoURL: '',
  theme: 'dark',
  wallpaper: 'library',
  pomodoroSettings: {
    workMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    autoStartBreaks: false,
    autoStartPomodoros: false,
  },
  updatedAt: new Date().toISOString(),
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('timer');

  const [userSettings, setUserSettings] = useState<UserSettings>(defaultSettings);
  const [studySessions, setStudySessions] = useState<StudySession[]>([]);
  const [courses, setCourses] = useState<AttendanceCourse[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);

  // Test Firestore connection on boot
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    testConnection().then((connected) => {
      console.log('Firestore connection status:', connected);
    });
  }, []);

  // Auth state listener
  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      setUserSettings({ ...defaultSettings, uid: 'local', email: 'guest@chronoaura.app' });
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      if (currentUser) {
        await loadUserData(currentUser);
      } else {
        setUserSettings({ ...defaultSettings, uid: 'local', email: 'guest@chronoaura.app' });
      }
    });
    return () => unsubscribe();
  }, []);

  const loadUserData = async (currentUser: User) => {
    if (!db) return;
    try {
      // 1. Load User Settings
      const userRef = doc(db, 'users', currentUser.uid);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        setUserSettings(userSnap.data() as UserSettings);
      } else {
        const newSettings: UserSettings = {
          ...defaultSettings,
          uid: currentUser.uid,
          email: currentUser.email || '',
          displayName: currentUser.displayName || '',
          photoURL: currentUser.photoURL || '',
        };
        await setDoc(userRef, newSettings);
        setUserSettings(newSettings);
      }

      // 2. Load Study Sessions
      const sessionsRef = collection(db, `users/${currentUser.uid}/studySessions`);
      const sessionsSnap = await getDocs(sessionsRef);
      const loadedSessions: StudySession[] = [];
      sessionsSnap.forEach((d) => loadedSessions.push({ id: d.id, ...d.data() } as StudySession));
      setStudySessions(loadedSessions);

      // 3. Load Courses
      const coursesRef = collection(db, `users/${currentUser.uid}/attendanceCourses`);
      const coursesSnap = await getDocs(coursesRef);
      const loadedCourses: AttendanceCourse[] = [];
      coursesSnap.forEach((d) => loadedCourses.push({ id: d.id, ...d.data() } as AttendanceCourse));
      setCourses(loadedCourses);

      // 4. Load Attendance Records
      const recordsRef = collection(db, `users/${currentUser.uid}/attendanceRecords`);
      const recordsSnap = await getDocs(recordsRef);
      const loadedRecords: AttendanceRecord[] = [];
      recordsSnap.forEach((d) => loadedRecords.push({ id: d.id, ...d.data() } as AttendanceRecord));
      setAttendanceRecords(loadedRecords);
    } catch (error) {
      handleFirestoreError(error, 'read', `users/${currentUser.uid}`);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!auth) {
      throw new Error('Firebase environment variables are not configured on this deployment.');
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Google Sign In Error:', error);
      throw error;
    }
  };

  const handleSignOut = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      setStudySessions([]);
      setCourses([]);
      setAttendanceRecords([]);
      setUserSettings(defaultSettings);
    } catch (error) {
      console.error('Sign Out Error:', error);
    }
  };

  const handleUpdateSettings = async (newProps: Partial<UserSettings>) => {
    const updated = { ...userSettings, ...newProps, updatedAt: new Date().toISOString() };
    setUserSettings(updated);
    if (user && db) {
      try {
        const userRef = doc(db, 'users', user.uid);
        await setDoc(userRef, updated, { merge: true });
      } catch (error) {
        handleFirestoreError(error, 'write', `users/${user.uid}`);
      }
    }
  };

  const handleSaveStudySession = async (sessionData: Omit<StudySession, 'id' | 'userId'>) => {
    const newId = 'session_' + Date.now();
    const newSession: StudySession = {
      ...sessionData,
      id: newId,
      userId: user ? user.uid : 'local',
    };
    setStudySessions([newSession, ...studySessions]);

    if (user && db) {
      try {
        const sessionRef = doc(db, `users/${user.uid}/studySessions`, newId);
        await setDoc(sessionRef, newSession);
      } catch (error) {
        handleFirestoreError(error, 'write', `users/${user.uid}/studySessions/${newId}`);
      }
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    setStudySessions(studySessions.filter((s) => s.id !== sessionId));
    if (user && db) {
      try {
        await deleteDoc(doc(db, `users/${user.uid}/studySessions`, sessionId));
      } catch (error) {
        handleFirestoreError(error, 'delete', `users/${user.uid}/studySessions/${sessionId}`);
      }
    }
  };

  const handleAddCourse = async (courseData: Omit<AttendanceCourse, 'id' | 'userId' | 'totalHeld' | 'totalAttended'>) => {
    const newId = 'course_' + Date.now();
    const newCourse: AttendanceCourse = {
      ...courseData,
      id: newId,
      userId: user ? user.uid : 'local',
      totalHeld: 0,
      totalAttended: 0,
    };
    setCourses([...courses, newCourse]);

    if (user && db) {
      try {
        const courseRef = doc(db, `users/${user.uid}/attendanceCourses`, newId);
        await setDoc(courseRef, newCourse);
      } catch (error) {
        handleFirestoreError(error, 'write', `users/${user.uid}/attendanceCourses/${newId}`);
      }
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    setCourses(courses.filter((c) => c.id !== courseId));
    if (user && db) {
      try {
        await deleteDoc(doc(db, `users/${user.uid}/attendanceCourses`, courseId));
      } catch (error) {
        handleFirestoreError(error, 'delete', `users/${user.uid}/attendanceCourses/${courseId}`);
      }
    }
  };

  const handleMarkAttendance = async (courseId: string, status: 'present' | 'absent' | 'excused', notes: string) => {
    const recordId = 'rec_' + Date.now();
    const newRecord: AttendanceRecord = {
      id: recordId,
      userId: user ? user.uid : 'local',
      courseId,
      date: new Date().toISOString().split('T')[0],
      status,
      notes,
    };
    setAttendanceRecords([newRecord, ...attendanceRecords]);

    setCourses(
      courses.map((c) => {
        if (c.id === courseId) {
          const held = c.totalHeld + (status !== 'excused' ? 1 : 0);
          const attended = c.totalAttended + (status === 'present' ? 1 : 0);
          return { ...c, totalHeld: held, totalAttended: attended };
        }
        return c;
      })
    );

    if (user && db) {
      try {
        const recordRef = doc(db, `users/${user.uid}/attendanceRecords`, recordId);
        await setDoc(recordRef, newRecord);

        const courseTarget = courses.find((c) => c.id === courseId);
        if (courseTarget) {
          const held = courseTarget.totalHeld + (status !== 'excused' ? 1 : 0);
          const attended = courseTarget.totalAttended + (status === 'present' ? 1 : 0);
          const courseRef = doc(db, `users/${user.uid}/attendanceCourses`, courseId);
          await updateDoc(courseRef, { totalHeld: held, totalAttended: attended });
        }
      } catch (error) {
        handleFirestoreError(error, 'write', `users/${user.uid}/attendanceRecords/${recordId}`);
      }
    }
  };

  const isDark = userSettings.theme === 'dark' || userSettings.theme === 'academia' || userSettings.theme === 'cozy';

  return (
    <BackgroundWrapper wallpaper={userSettings.wallpaper} theme={userSettings.theme}>
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        userSettings={userSettings}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 pb-16">
        {activeTab === 'timer' && (
          <TimerView
            pomodoroSettings={userSettings.pomodoroSettings}
            courses={courses}
            onSaveStudySession={handleSaveStudySession}
            isDark={isDark}
          />
        )}
        {activeTab === 'analytics' && (
          <AnalyticsView
            sessions={studySessions}
            onDeleteSession={handleDeleteSession}
            isDark={isDark}
          />
        )}
        {activeTab === 'attendance' && (
          <AttendanceView
            courses={courses}
            records={attendanceRecords}
            onAddCourse={handleAddCourse}
            onDeleteCourse={handleDeleteCourse}
            onMarkAttendance={handleMarkAttendance}
            isDark={isDark}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsView
            userSettings={userSettings}
            onUpdateSettings={handleUpdateSettings}
            user={user}
            isDark={isDark}
          />
        )}
      </main>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onGoogleSignIn={handleGoogleSignIn}
      />
    </BackgroundWrapper>
  );
}
