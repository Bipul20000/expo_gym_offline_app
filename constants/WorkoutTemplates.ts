import { EXERCISES } from './Exercises';

export interface WorkoutTemplateExercise {
    exerciseId: string;
    sets: number;
    reps: string;
}

export interface WorkoutTemplate {
    id: string;
    name: string;
    description: string;
    exercises: WorkoutTemplateExercise[];
}

// Helper to find ID by name (in case IDs change, though hardcoding IDs is safer if they are stable)
const getExId = (name: string) => EXERCISES.find(e => e.name === name)?.id || '';

export const WORKOUT_TEMPLATES: WorkoutTemplate[] = [
    {
        id: 'tpl-1',
        name: 'Push Day',
        description: 'Chest, Shoulders, and Triceps focus',
        exercises: [
            { exerciseId: 'ex-1', sets: 4, reps: '8-12' }, // Bench Press
            { exerciseId: 'ex-7', sets: 3, reps: '10' },   // Overhead Press
            { exerciseId: 'ex-2', sets: 3, reps: '12' },   // Incline DB Press
            { exerciseId: 'ex-8', sets: 3, reps: '15' },   // Lateral Raise
            { exerciseId: 'ex-9', sets: 3, reps: '12' },   // Tricep Pushdown
        ]
    },
    {
        id: 'tpl-2',
        name: 'Pull Day',
        description: 'Back, Biceps, and Rear Delts',
        exercises: [
            { exerciseId: 'ex-3', sets: 4, reps: '5' },    // Deadlift
            { exerciseId: 'ex-4', sets: 4, reps: 'AMRAP' }, // Pull-Up
            { exerciseId: 'ex-10', sets: 3, reps: '12' },   // Barbell Curl
        ]
    },
    {
        id: 'tpl-3',
        name: 'Leg Day',
        description: 'Quads, Hamstrings, and Glutes',
        exercises: [
            { exerciseId: 'ex-5', sets: 4, reps: '8' },     // Squat
            { exerciseId: 'ex-6', sets: 3, reps: '12' },    // Leg Press
        ]
    },
    {
        id: 'tpl-4',
        name: 'Full Body',
        description: 'Hit everything in one session',
        exercises: [
            { exerciseId: 'ex-5', sets: 3, reps: '10' }, // Squat
            { exerciseId: 'ex-1', sets: 3, reps: '10' }, // Bench
            { exerciseId: 'ex-4', sets: 3, reps: '10' }, // Pull-Up
            { exerciseId: 'ex-7', sets: 3, reps: '12' }, // Overhead Press
        ]
    }
];
