import { EXERCISES, Exercise } from '@/constants/Exercises';
import { BodyMetric, CompletedWorkout, ProgressPhoto } from '@/context/WorkoutContext';
import * as SQLite from 'expo-sqlite';

const dbPromise = SQLite.openDatabaseAsync('gym_vibe.db');

export const initDB = async () => {
    const db = await dbPromise;
    try {
        await db.execAsync('PRAGMA journal_mode = WAL');
        await db.execAsync('PRAGMA foreign_keys = ON');

        await db.execAsync(`
            CREATE TABLE IF NOT EXISTS workouts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                date TEXT NOT NULL,
                duration INTEGER,
                volume REAL,
                pr_count INTEGER DEFAULT 0
            );
        `);

        await db.execAsync(`
            CREATE TABLE IF NOT EXISTS workout_exercises (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                workout_id INTEGER,
                exercise_name TEXT NOT NULL,
                muscle_group TEXT,
                FOREIGN KEY (workout_id) REFERENCES workouts (id)
            );
        `);

        await db.execAsync(`
            CREATE TABLE IF NOT EXISTS sets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                exercise_id INTEGER,
                weight REAL,
                reps INTEGER,
                completed INTEGER,
                is_pr INTEGER DEFAULT 0,
                FOREIGN KEY (exercise_id) REFERENCES workout_exercises (id)
            );
        `);

        await db.execAsync(`
            CREATE TABLE IF NOT EXISTS progress_photos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                date TEXT NOT NULL,
                photo_uri TEXT NOT NULL,
                weight REAL
            );
        `);

        await db.execAsync(`
            CREATE TABLE IF NOT EXISTS presets (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                exercise_ids TEXT NOT NULL
            );
        `);

        // Upgrade: Expanded Schema
        await db.execAsync(`
            CREATE TABLE IF NOT EXISTS exercises (
                id TEXT PRIMARY KEY, 
                name TEXT NOT NULL,
                muscle_group TEXT,
                equipment TEXT,
                difficulty TEXT,
                benefits TEXT,
                description TEXT,
                is_custom INTEGER DEFAULT 0
            );
        `);

        // Migration: Add columns if they don't exist
        try {
            await db.execAsync('ALTER TABLE exercises ADD COLUMN difficulty TEXT');
        } catch (e) { }
        try {
            await db.execAsync('ALTER TABLE exercises ADD COLUMN benefits TEXT');
        } catch (e) { }
        try {
            await db.execAsync('ALTER TABLE exercises ADD COLUMN description TEXT');
        } catch (e) { }
        try {
            await db.execAsync('ALTER TABLE exercises ADD COLUMN is_custom INTEGER DEFAULT 0');
        } catch (e) { }

        await db.execAsync(`
            CREATE TABLE IF NOT EXISTS body_metrics (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                date TEXT NOT NULL,
                weight REAL
            );
        `);

        await db.execAsync(`
            CREATE TABLE IF NOT EXISTS workout_templates (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                data TEXT NOT NULL,
                created_at TEXT
            );
        `);

        console.log('[DB] Database tables initialized successfully');

        // Seeding / Updating Logic
        console.log('[DB] Updating exercises from Library...');
        await db.withTransactionAsync(async () => {
            for (const ex of EXERCISES) {
                // Upsert logic
                const exists = await db.getFirstAsync('SELECT id FROM exercises WHERE id = ?', [ex.id]);
                if (exists) {
                    await db.runAsync(
                        'UPDATE exercises SET name=?, muscle_group=?, equipment=?, difficulty=?, benefits=?, description=? WHERE id=?',
                        [ex.name, ex.muscleGroup, ex.equipment, ex.difficulty || 'Intermediate', ex.benefits || '', ex.description || '', ex.id]
                    );
                } else {
                    await db.runAsync(
                        'INSERT INTO exercises (id, name, muscle_group, equipment, difficulty, benefits, description) VALUES (?, ?, ?, ?, ?, ?, ?)',
                        [ex.id, ex.name, ex.muscleGroup, ex.equipment, ex.difficulty || 'Intermediate', ex.benefits || '', ex.description || '']
                    );
                }
            }
        });
        console.log(`[DB] Synced ${EXERCISES.length} exercises from Library`);

    } catch (error) {
        console.error('[DB] Error initializing database:', error);
    }
};

export const insertWorkout = async (workout: CompletedWorkout) => {
    const db = await dbPromise;

    const volumeVal = parseFloat(workout.volume.replace(/,/g, '').replace(' kg', '')) || 0;
    const durationInt = parseInt(workout.duration) || 0;

    try {
        await db.withTransactionAsync(async () => {
            const result = await db.runAsync(
                'INSERT INTO workouts (name, date, duration, volume, pr_count) VALUES (?, ?, ?, ?, ?)',
                [workout.name, workout.date, durationInt, volumeVal, workout.prCount]
            );
            console.log(`[DB] Inserted workout ${workout.name} with ID: ${result.lastInsertRowId}`);
            const workoutId = result.lastInsertRowId;

            for (const exercise of workout.exercises) {
                const exResult = await db.runAsync(
                    'INSERT INTO workout_exercises (workout_id, exercise_name) VALUES (?, ?)',
                    [workoutId, exercise.name]
                );
                const exerciseId = exResult.lastInsertRowId;

                for (const set of exercise.sets) {
                    await db.runAsync(
                        'INSERT INTO sets (exercise_id, weight, reps, completed, is_pr) VALUES (?, ?, ?, ?, ?)',
                        [
                            exerciseId,
                            parseFloat(set.kg) || 0,
                            parseInt(set.reps) || 0,
                            set.completed ? 1 : 0,
                            0
                        ]
                    );
                }
            }
        });
        console.log('[DB] Transaction committed successfully');
    } catch (error) {
        console.error('[DB] Error inserting workout:', error);
        throw error;
    }
};

export const deleteWorkout = async (id: string) => {
    const db = await dbPromise;
    try {
        await db.withTransactionAsync(async () => {
            await db.runAsync(
                'DELETE FROM sets WHERE exercise_id IN (SELECT id FROM workout_exercises WHERE workout_id = ?)',
                [id]
            );
            await db.runAsync(
                'DELETE FROM workout_exercises WHERE workout_id = ?',
                [id]
            );
            await db.runAsync(
                'DELETE FROM workouts WHERE id = ?',
                [id]
            );
        });
        console.log(`[DB] Deleted workout ${id}`);
    } catch (error) {
        console.error('[DB] Error deleting workout:', error);
        throw error;
    }
};

export const getWorkouts = async (limit: number = 50, offset: number = 0): Promise<CompletedWorkout[]> => {
    const db = await dbPromise;
    console.log(`[DB] Fetching workouts with limit ${limit} offset ${offset}...`);
    try {
        const workoutIdsResult = await db.getAllAsync<{ id: number }>(`
            SELECT id FROM workouts ORDER BY id DESC LIMIT ? OFFSET ?
        `, [limit, offset]);

        const workoutIds = workoutIdsResult.map(w => w.id);

        if (workoutIds.length === 0) return [];

        const placeholders = workoutIds.map(() => '?').join(',');

        const rows = await db.getAllAsync(`
        SELECT
        w.id as w_id, w.name as w_name, w.date as w_date, w.duration as w_duration, w.volume as w_volume, w.pr_count as w_pr_count,
            we.id as we_id, we.exercise_name as we_name,
            s.id as s_id, s.weight as s_weight, s.reps as s_reps, s.completed as s_completed
            FROM workouts w
            LEFT JOIN workout_exercises we ON w.id = we.workout_id
            LEFT JOIN sets s ON we.id = s.exercise_id
            WHERE w.id IN (${placeholders})
            ORDER BY w.id DESC, we.id ASC, s.id ASC
            `, workoutIds);

        console.log(`[DB] Fetched ${rows.length} rows for ${workoutIds.length} workouts`);

        const workoutsMap = new Map<number, CompletedWorkout>();

        for (const row of rows as any[]) {
            if (!workoutsMap.has(row.w_id)) {
                workoutsMap.set(row.w_id, {
                    id: row.w_id.toString(),
                    name: row.w_name,
                    date: row.w_date,
                    duration: row.w_duration ? (typeof row.w_duration === 'number' ? `${row.w_duration} m` : row.w_duration) : '0m',
                    volume: row.w_volume ? `${row.w_volume} kg` : '0 kg',
                    prCount: row.w_pr_count,
                    exercises: []
                });
            }

            const workout = workoutsMap.get(row.w_id)!;

            if (row.we_id) {
                let exercise = workout.exercises.find(e => e.id === row.we_id.toString());
                if (!exercise) {
                    exercise = {
                        id: row.we_id.toString(),
                        name: row.we_name,
                        sets: []
                    };
                    workout.exercises.push(exercise);
                }

                if (row.s_id) {
                    exercise.sets.push({
                        id: row.s_id.toString(),
                        kg: row.s_weight.toString(),
                        reps: row.s_reps.toString(),
                        completed: row.s_completed === 1
                    });
                }
            }
        }

        return Array.from(workoutsMap.values());
    } catch (error) {
        console.error('Error fetching workouts:', error);
        return [];
    }
};

export const getHistory = async (limit?: number, offset?: number) => {
    return getWorkouts(limit, offset);
};

export const getWorkoutDates = async (): Promise<string[]> => {
    const db = await dbPromise;
    try {
        const rows = await db.getAllAsync<{ date: string }>(`
            SELECT DISTINCT substr(date, 1, 10) as date FROM workouts
        `);
        return rows.map(r => r.date);
    } catch (error) {
        console.error('Error fetching workout dates:', error);
        return [];
    }
};

export const getWorkoutsByDate = async (dateString: string): Promise<CompletedWorkout[]> => {
    const db = await dbPromise;
    try {
        const rows = await db.getAllAsync<{ id: number }>(`
            SELECT id FROM workouts WHERE date LIKE ? ORDER BY id DESC
        `, [`${dateString}%`]);

        const ids = rows.map(r => r.id);
        if (ids.length === 0) return [];

        const placeholders = ids.map(() => '?').join(',');
        const details = await db.getAllAsync(`
            SELECT
            w.id as w_id, w.name as w_name, w.date as w_date, w.duration as w_duration, w.volume as w_volume, w.pr_count as w_pr_count,
            we.id as we_id, we.exercise_name as we_name,
            s.id as s_id, s.weight as s_weight, s.reps as s_reps, s.completed as s_completed
            FROM workouts w
            LEFT JOIN workout_exercises we ON w.id = we.workout_id
            LEFT JOIN sets s ON we.id = s.exercise_id
            WHERE w.id IN (${placeholders})
            ORDER BY w.id DESC, we.id ASC, s.id ASC
        `, ids);

        const workoutsMap = new Map<number, CompletedWorkout>();

        for (const row of details as any[]) {
            if (!workoutsMap.has(row.w_id)) {
                workoutsMap.set(row.w_id, {
                    id: row.w_id.toString(),
                    name: row.w_name,
                    date: row.w_date,
                    duration: row.w_duration ? (typeof row.w_duration === 'number' ? `${row.w_duration} m` : row.w_duration) : '0m',
                    volume: row.w_volume ? `${row.w_volume} kg` : '0 kg',
                    prCount: row.w_pr_count,
                    exercises: []
                });
            }
            const workout = workoutsMap.get(row.w_id)!;
            if (row.we_id) {
                let exercise = workout.exercises.find(e => e.id === row.we_id.toString());
                if (!exercise) {
                    exercise = { id: row.we_id.toString(), name: row.we_name, sets: [] };
                    workout.exercises.push(exercise);
                }
                if (row.s_id) {
                    exercise.sets.push({
                        id: row.s_id.toString(),
                        kg: row.s_weight.toString(),
                        reps: row.s_reps.toString(),
                        completed: row.s_completed === 1
                    });
                }
            }
        }
        return Array.from(workoutsMap.values());

    } catch (error) {
        console.error('Error fetching workouts by date:', error);
        return [];
    }
};

export const saveProgressPhoto = async (uri: string, weight: number): Promise<void> => {
    const db = await dbPromise;
    const date = new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    try {
        await db.runAsync(
            'INSERT INTO progress_photos (date, photo_uri, weight) VALUES (?, ?, ?)',
            [date, uri, weight]
        );
        console.log('Progress photo saved');
    } catch (error) {
        console.error('Error saving progress photo:', error);
    }
};

export const getProgressPhotos = async (): Promise<ProgressPhoto[]> => {
    const db = await dbPromise;
    try {
        const rows = await db.getAllAsync('SELECT * FROM progress_photos ORDER BY id DESC');
        return rows.map((r: any) => ({
            id: r.id.toString(),
            date: r.date,
            uri: r.photo_uri,
            weight: r.weight,
        }));
    } catch (error) {
        console.error('Error fetching photos:', error);
        return [];
    }
};

export const deleteProgressPhoto = async (id: string): Promise<void> => {
    const db = await dbPromise;
    try {
        await db.runAsync('DELETE FROM progress_photos WHERE id = ?', [id]);
        console.log(`[DB] Deleted photo ${id}`);
    } catch (error) {
        console.error('Error deleting photo:', error);
        throw error;
    }
};

// --- Upgrade: New CRUD Functions ---

export const getExercises = async (): Promise<Exercise[]> => {
    const db = await dbPromise;
    try {
        const rows = await db.getAllAsync('SELECT * FROM exercises ORDER BY name ASC');
        return rows.map((r: any) => ({
            id: r.id,
            name: r.name,
            muscleGroup: r.muscle_group,
            equipment: r.equipment,
            difficulty: r.difficulty || 'Intermediate',
            benefits: r.benefits || '',
            description: r.description || '',
            isCustom: r.is_custom === 1
        }));
    } catch (error) {
        console.error('[DB] Error fetching exercises:', error);
        return [];
    }
};

export const addCustomExercise = async (name: string, muscleGroup: string, equipment: string, benefits: string, instructions: string) => {
    const db = await dbPromise;
    const id = `custom_${Date.now()}`;
    try {
        await db.runAsync(
            'INSERT INTO exercises (id, name, muscle_group, equipment, benefits, description, is_custom) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [id, name, muscleGroup, equipment, benefits, instructions, 1]
        );
        console.log(`[DB] Added custom exercise: ${name}`);
        return { id, name, muscleGroup, equipment, benefits, description: instructions, isCustom: true };
    } catch (error) {
        console.error('[DB] Error adding custom exercise:', error);
        throw error;
    }
};

export const deleteExercise = async (id: string) => {
    const db = await dbPromise;
    try {
        // Check if custom
        const exercise = await db.getFirstAsync<{ is_custom: number }>('SELECT is_custom FROM exercises WHERE id = ?', [id]);

        if (!exercise || exercise.is_custom !== 1) {
            throw new Error("Cannot delete built-in exercises.");
        }

        await db.runAsync('DELETE FROM exercises WHERE id = ?', [id]);
        console.log(`[DB] Deleted exercise: ${id}`);
    } catch (error) {
        console.error('[DB] Error deleting exercise:', error);
        throw error;
    }
};

export const saveWorkoutTemplate = async (name: string, data: any) => {
    const db = await dbPromise;
    const json = JSON.stringify(data);
    const date = new Date().toISOString();
    try {
        await db.runAsync(
            'INSERT INTO workout_templates (name, data, created_at) VALUES (?, ?, ?)',
            [name, json, date]
        );
        console.log(`[DB] Saved template: ${name}`);
    } catch (error) {
        console.error('[DB] Error saving template:', error);
        throw error;
    }
};

export const getWorkoutTemplates = async () => {
    const db = await dbPromise;
    try {
        const rows = await db.getAllAsync('SELECT * FROM workout_templates ORDER BY created_at DESC');
        return rows.map((r: any) => ({
            id: r.id,
            name: r.name,
            data: JSON.parse(r.data)
        }));
    } catch (error) {
        console.error('[DB] Error fetching templates:', error);
        return [];
    }
};

export const addBodyMetric = async (weight: number) => {
    const db = await dbPromise;
    const date = new Date().toISOString();
    try {
        await db.runAsync(
            'INSERT INTO body_metrics (date, weight) VALUES (?, ?)',
            [date, weight]
        );
        console.log(`[DB] Added body metric: ${weight}kg`);
    } catch (error) {
        console.error('[DB] Error adding body metric:', error);
    }
};

export const getBodyMetrics = async (): Promise<BodyMetric[]> => {
    const db = await dbPromise;
    try {
        const rows = await db.getAllAsync('SELECT * FROM body_metrics ORDER BY date ASC');
        return rows.map((r: any) => ({
            id: r.id.toString(),
            date: r.date,
            weight: r.weight
        }));
    } catch (error) {
        console.error('[DB] Error fetching body metrics:', error);
        return [];
    }
};

export const getLastExercisePerformance = async (exerciseName: string) => {
    const db = await dbPromise;
    try {
        const result = await db.getFirstAsync<{ workout_id: number }>(`
            SELECT we.workout_id 
            FROM workout_exercises we
            JOIN workouts w ON we.workout_id = w.id
            WHERE we.exercise_name = ?
            ORDER BY w.id DESC
            LIMIT 1
        `, [exerciseName]);

        if (!result) return null;

        const sets = await db.getAllAsync<{ weight: number, reps: number }>(`
            SELECT s.weight, s.reps 
            FROM sets s
            JOIN workout_exercises we ON s.exercise_id = we.id
            WHERE we.workout_id = ? AND we.exercise_name = ?
            ORDER BY s.id ASC
        `, [result.workout_id, exerciseName]);

        return sets;
    } catch (error) {
        console.error('[DB] Error fetching last performance:', error);
        return null;
    }
};

// --- Presets CRUD ---
export interface Preset {
    id: string;
    name: string;
    exerciseIds: string[];
}

export const addPreset = async (name: string, exerciseIds: string[]) => {
    const db = await dbPromise;
    const id = Math.random().toString(36).substr(2, 9);
    try {
        await db.runAsync(
            'INSERT INTO presets (id, name, exercise_ids) VALUES (?, ?, ?)',
            [id, name, JSON.stringify(exerciseIds)]
        );
        console.log(`[DB] Added preset: ${name}`);
        return { id, name, exerciseIds };
    } catch (error) {
        console.error('[DB] Error adding preset:', error);
        throw error;
    }
};

export const getPresets = async (): Promise<Preset[]> => {
    const db = await dbPromise;
    try {
        const rows = await db.getAllAsync('SELECT * FROM presets');
        return rows.map((r: any) => ({
            id: r.id,
            name: r.name,
            exerciseIds: JSON.parse(r.exercise_ids)
        }));
    } catch (error) {
        console.error('[DB] Error fetching presets:', error);
        return [];
    }
};

export const deletePreset = async (id: string) => {
    const db = await dbPromise;
    try {
        await db.runAsync('DELETE FROM presets WHERE id = ?', [id]);
        console.log(`[DB] Deleted preset: ${id}`);
    } catch (error) {
        console.error('[DB] Error deleting preset:', error);
        throw error;
    }
};

// --- Data Management (Export/Import) ---

export const getAllData = async () => {
    const db = await dbPromise;
    try {
        const history = await getHistory();
        const exercises = await getExercises();
        const templates = await getWorkoutTemplates();
        const metrics = await getBodyMetrics();
        const photos = await getProgressPhotos();

        const customExercises = exercises.filter(e => e.id.startsWith('custom_'));

        return {
            backupVersion: 1,
            timestamp: new Date().toISOString(),
            history,
            customExercises,
            templates,
            metrics,
            photos
        };
    } catch (e) {
        console.error("Export failed", e);
        throw e;
    }
};

export const restoreData = async (jsonData: any) => {
    const db = await dbPromise;
    console.log('[DB] Starting restore...');

    if (!jsonData.history || !jsonData.backupVersion) {
        throw new Error("Invalid backup file format");
    }

    try {
        await db.withTransactionAsync(async () => {
            await db.execAsync('DELETE FROM sets');
            await db.execAsync('DELETE FROM workout_exercises');
            await db.execAsync('DELETE FROM workouts');
            await db.execAsync('DELETE FROM body_metrics');
            await db.execAsync('DELETE FROM workout_templates');
            await db.execAsync('DELETE FROM progress_photos');
            await db.execAsync("DELETE FROM exercises WHERE id LIKE 'custom_%'");

            if (jsonData.customExercises) {
                for (const ex of jsonData.customExercises) {
                    await db.runAsync(
                        'INSERT INTO exercises (id, name, muscle_group, equipment) VALUES (?, ?, ?, ?)',
                        [ex.id, ex.name, ex.muscleGroup, ex.equipment]
                    );
                }
            }

            for (const w of jsonData.history) {
                await insertWorkout(w);
            }

            if (jsonData.metrics) {
                for (const m of jsonData.metrics) {
                    await db.runAsync(
                        'INSERT INTO body_metrics (date, weight) VALUES (?, ?)',
                        [m.date, m.weight]
                    );
                }
            }

            if (jsonData.templates) {
                for (const t of jsonData.templates) {
                    await saveWorkoutTemplate(t.name, t.data);
                }
            }
        });
        console.log('[DB] Restore complete');
    } catch (e) {
        console.error("Restore failed", e);
        throw e;
    }
};

export const resetData = async () => {
    const db = await dbPromise;
    try {
        await db.withTransactionAsync(async () => {
            await db.execAsync('DELETE FROM sets');
            await db.execAsync('DELETE FROM workout_exercises');
            await db.execAsync('DELETE FROM workouts');
            await db.execAsync('DELETE FROM body_metrics');
            await db.execAsync('DELETE FROM workout_templates');
            await db.execAsync('DELETE FROM progress_photos');
            await db.execAsync("DELETE FROM exercises WHERE id LIKE 'custom_%'");
        });
    } catch (e) {
        console.error("Reset failed", e);
        throw e;
    }
};
