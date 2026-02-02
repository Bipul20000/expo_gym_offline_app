
import { Exercise } from '@/constants/Exercises';
import {
    addBodyMetric,
    deleteProgressPhoto,
    getBodyMetrics,
    getExercises,
    getHistory,
    getLastExercisePerformance,
    getProgressPhotos,
    getWorkoutDates,
    getWorkoutsByDate,
    initDB,
    insertWorkout,
    saveProgressPhoto
} from '@/services/db';
import { saveImagePermanently } from '@/services/files';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';

export interface WorkoutSet {
    id: string;
    kg: string;
    reps: string;
    completed: boolean;
}

export interface WorkoutExercise {
    id: string;
    name: string;
    sets: WorkoutSet[];
}

export interface CompletedWorkout {
    id: string;
    name: string;
    date: string;
    duration: string; // Simplified for now
    volume: string;
    exercises: WorkoutExercise[];
    prCount: number;
}

export interface BodyMetric {
    id: string;
    date: string;
    weight: number;
}

export interface ProgressPhoto {
    id: string;
    date: string;
    uri: string;
}

export interface UserProfile {
    name: string;
    weeklyGoal: number;
    profilePhoto?: string;
}

interface WorkoutContextType {
    history: CompletedWorkout[];
    addWorkout: (workout: CompletedWorkout) => void;
    loadHistory: () => Promise<void>;
    bodyMetrics: BodyMetric[];
    addBodyMetric: (metric: BodyMetric) => void;
    updateBodyMetric: (metric: BodyMetric) => void;
    photos: ProgressPhoto[];
    addPhoto: (photo: ProgressPhoto) => void;
    deletePhoto: (id: string) => void;
    exercises: Exercise[];
    loadExercises: () => Promise<void>;
    userProfile: UserProfile;
    updateWeeklyGoal: (goal: number) => void;
    setUserName: (name: string) => void;
    setProfilePhoto: (uri: string) => void;
    getPreviousStats: (exerciseName: string) => Promise<{ weight: number, reps: number }[] | null>;
    loadMoreHistory: () => Promise<void>;
    hasMoreHistory: boolean;
    getWorkoutDates: () => Promise<string[]>;
    getWorkoutsByDate: (date: string) => Promise<CompletedWorkout[]>;
}

const WorkoutContext = createContext<WorkoutContextType | undefined>(undefined);

export function WorkoutProvider({ children }: { children: ReactNode }) {
    const [history, setHistory] = useState<CompletedWorkout[]>([]);
    const [bodyMetrics, setBodyMetrics] = useState<BodyMetric[]>([]);
    const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
    const [exercises, setExercises] = useState<Exercise[]>([]);
    const [userProfile, setUserProfile] = useState<UserProfile>({ name: 'Athlete', weeklyGoal: 3 });

    // Pagination State
    const [offset, setOffset] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);

    useEffect(() => {
        const setup = async () => {
            try {
                await initDB();
                await loadHistory(true); // Initial Load
                await loadPhotos();
                await loadMetrics();
                await loadExercises();
                await loadProfile();
            } catch (e) {
                console.error("Failed to initialize DB", e);
            }
        };
        setup();
    }, []);

    const loadProfile = async () => {
        try {
            const savedName = await AsyncStorage.getItem('user_name');
            const savedGoal = await AsyncStorage.getItem('weekly_goal');
            const savedPhoto = await AsyncStorage.getItem('user_photo');
            setUserProfile({
                name: savedName || 'Athlete',
                weeklyGoal: savedGoal ? parseInt(savedGoal) : 3,
                profilePhoto: savedPhoto || undefined
            });
        } catch (e) {
            console.error("Failed to load profile", e);
        }
    };

    const updateWeeklyGoal = async (goal: number) => {
        setUserProfile(prev => ({ ...prev, weeklyGoal: goal }));
        await AsyncStorage.setItem('weekly_goal', goal.toString());
    };

    const setUserName = async (name: string) => {
        setUserProfile(prev => ({ ...prev, name: name }));
        await AsyncStorage.setItem('user_name', name);
    };

    const setProfilePhoto = async (uri: string) => {
        // In a real app, we'd copy this to document directory using saveImagePermanently
        // For now, let's trust the URI or assume saveImagePermanently usage
        try {
            // Let's persist it properly
            const permanentUri = await saveImagePermanently(uri);
            setUserProfile(prev => ({ ...prev, profilePhoto: permanentUri }));
            await AsyncStorage.setItem('user_photo', permanentUri);
        } catch (e) {
            console.error("Failed to save profile photo", e);
        }
    };

    const loadHistory = async (reset = false) => {
        if (isLoadingHistory) return;

        try {
            setIsLoadingHistory(true);
            const currentOffset = reset ? 0 : offset;
            console.log(`[Context] Loading history (Reset: ${reset}, Offset: ${currentOffset})...`);

            const limit = 20; // Load 20 at a time
            const data = await getHistory(limit, currentOffset);

            console.log(`[Context] Loaded ${data.length} workouts`);

            if (reset) {
                setHistory(data);
                setOffset(data.length);
            } else {
                setHistory(prev => [...prev, ...data]);
                setOffset(prev => prev + data.length);
            }

            // If we got less than limit, we reached end
            setHasMore(data.length === limit);

        } catch (e) {
            console.error("Failed to load history", e);
        } finally {
            setIsLoadingHistory(false);
        }
    };

    const loadMoreHistory = async () => {
        if (hasMore && !isLoadingHistory) {
            await loadHistory(false);
        }
    };

    const loadPhotos = async () => {
        try {
            const data = await getProgressPhotos();
            setPhotos(data);
        } catch (e) {
            console.error("Failed to load photos", e);
        }
    }

    const loadMetrics = async () => {
        try {
            console.log('[Context] Loading metrics...');
            const data = await getBodyMetrics();
            setBodyMetrics(data);
        } catch (e) {
            console.error("Failed to load metrics", e);
        }
    }

    const loadExercises = async () => {
        try {
            console.log(`[Context] Loading exercises...`);
            const data = await getExercises();
            console.log(`[Context] Loaded ${data.length} exercises`);
            setExercises(data);
        } catch (e) {
            console.error("Failed to load exercises", e);
        }
    }

    const addWorkout = async (workout: CompletedWorkout) => {
        try {
            console.log('[Context] Adding workout:', workout.name);
            await insertWorkout(workout);
            // Refresh first page
            await loadHistory(true);
        } catch (e) {
            console.error("Failed to add workout", e);
        }
    };

    const addBodyMetricAction = async (metric: BodyMetric) => {
        try {
            // We ignore date/id from the UI object here as the simpler DB function handles date
            // Ideally we'd update the DB function to take date if we wanted manual entry backdating
            await addBodyMetric(metric.weight);
            await loadMetrics();
        } catch (e) {
            console.error("Failed to add metric", e);
        }
    };

    const addPhoto = async (photo: ProgressPhoto) => {
        try {
            const permanentUri = await saveImagePermanently(photo.uri);
            await saveProgressPhoto(permanentUri, 0); // Warning: Weight not propagated in this UI flow yet
            await loadPhotos();
        } catch (e) {
            console.error("Failed to add photo", e);
        }
    };

    const deletePhoto = async (id: string) => {
        try {
            // In real app, also delete file from FileSystem
            await deleteProgressPhoto(id);
            await loadPhotos();
        } catch (e) {
            console.error("Failed to delete photo", e);
        }
    };

    // --- Actions ---
    const getPreviousStats = async (exerciseName: string) => {
        return await getLastExercisePerformance(exerciseName);
    };

    return (
        <WorkoutContext.Provider value={{
            history,
            addWorkout,
            loadHistory: () => loadHistory(true),
            loadMoreHistory,
            hasMoreHistory: hasMore,
            bodyMetrics,
            addBodyMetric: addBodyMetricAction,
            updateBodyMetric: addBodyMetricAction,
            photos,
            addPhoto,
            deletePhoto,
            exercises,
            loadExercises,
            userProfile,
            updateWeeklyGoal,
            setUserName,
            setProfilePhoto,
            getPreviousStats,
            getWorkoutDates,
            getWorkoutsByDate
        }}>
            {children}
        </WorkoutContext.Provider>
    );
}

export function useWorkout() {
    const context = useContext(WorkoutContext);
    if (context === undefined) {
        throw new Error('useWorkout must be used within a WorkoutProvider');
    }
    return context;
}
