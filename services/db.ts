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

        // Upgrade: Expanded Schema
        await db.execAsync(`
            CREATE TABLE IF NOT EXISTS exercises (
                id TEXT PRIMARY KEY, 
                name TEXT NOT NULL,
                muscle_group TEXT,
                equipment TEXT,
                difficulty TEXT,
                benefits TEXT,
                description TEXT
            );
        `);

        // Migration: Add columns if they don't exist (simulated migration for dev)
        try {
            await db.execAsync('ALTER TABLE exercises ADD COLUMN difficulty TEXT');
            await db.execAsync('ALTER TABLE exercises ADD COLUMN benefits TEXT');
            await db.execAsync('ALTER TABLE exercises ADD COLUMN description TEXT');
        } catch (e) {
            // Columns likely exist, ignore
        }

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
                // Upsert logic (Insert or Replace) or Update
                // Since user might have ancient data, let's try to update existing ones or insert new ones.
                // For simplicity in this dev phase, filter to update standard ones.

                // Check if exists
                const exists = await db.getFirstAsync('SELECT id FROM exercises WHERE id = ?', [ex.id]);
                if (exists) {
                    await db.runAsync(
                        'UPDATE exercises SET name=?, muscle_group=?, equipment=?, difficulty=?, benefits=?, description=? WHERE id=?',
                        [ex.name, ex.muscleGroup, ex.equipment, ex.difficulty, ex.benefits, ex.description, ex.id]
                    );
                } else {
                    await db.runAsync(
                        'INSERT INTO exercises (id, name, muscle_group, equipment, difficulty, benefits, description) VALUES (?, ?, ?, ?, ?, ?, ?)',
                        [ex.id, ex.name, ex.muscleGroup, ex.equipment, ex.difficulty, ex.benefits, ex.description]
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

    // Parse volume string "4,200 kg" -> 4200
    const volumeVal = parseFloat(workout.volume.replace(/,/g, '').replace(' kg', '')) || 0;
    // Parse duration "1h 15m" or "45m" is complex, for now we might store raw string or assume minute integer if changed elsewhere.
    const durationInt = parseInt(workout.duration) || 0;

    try {
        await db.withTransactionAsync(async () => {
            // 1. Insert Workout
            const result = await db.runAsync(
                'INSERT INTO workouts (name, date, duration, volume, pr_count) VALUES (?, ?, ?, ?, ?)',
                [workout.name, workout.date, durationInt, volumeVal, workout.prCount]
            );
            console.log(`[DB] Inserted workout ${workout.name} with ID: ${result.lastInsertRowId}`);
            const workoutId = result.lastInsertRowId;

            // 2. Insert Exercises
            for (const exercise of workout.exercises) {
                const exResult = await db.runAsync(
                    'INSERT INTO workout_exercises (workout_id, exercise_name) VALUES (?, ?)',
                    [workoutId, exercise.name]
                );
                const exerciseId = exResult.lastInsertRowId;

                // 3. Insert Sets
                for (const set of exercise.sets) {
                    await db.runAsync(
                        'INSERT INTO sets (exercise_id, weight, reps, completed, is_pr) VALUES (?, ?, ?, ?, ?)',
                        [
                            exerciseId,
                            parseFloat(set.kg) || 0,
                            parseInt(set.reps) || 0,
                            set.completed ? 1 : 0,
                            0 // is_pr logic not fully built yet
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

export const getWorkouts = async (limit: number = 50, offset: number = 0): Promise<CompletedWorkout[]> => {
    const db = await dbPromise;
    console.log(`[DB] Fetching workouts with limit ${limit} offset ${offset}...`);
    try {
        // Optimization: Get Workout IDs first with LIMIT/OFFSET
        // Then get details only for those workouts.
        // This avoids joining ALL workouts ever in the initial query which is what caused the bottleneck.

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

        // Grouping logic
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
        // Get all unique dates. 
        // Since we store ISO YYYY-MM-DDTHH:mm:ss.sssZ, we need to be careful.
        // If we switch to strictly YYYY-MM-DD for the 'date' column it's easier.
        // Currently track.tsx saves `new Date().toISOString()`.

        // We will just fetch all dates and process in JS for now to extract YYYY-MM-DD keys.
        // For distinct query in SQLite: substr(date, 1, 10).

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
    // dateString expected: YYYY-MM-DD
    const db = await dbPromise;
    try {
        // Fetches workouts where the date starts with the given string
        const rows = await db.getAllAsync<{ id: number }>(`
            SELECT id FROM workouts WHERE date LIKE ? ORDER BY id DESC
        `, [`${dateString}%`]);

        const ids = rows.map(r => r.id);
        if (ids.length === 0) return [];

        // Re-use the batch fetcher logic (we can't easily export internal logic, so we copy minimal needed or refactor)
        // For simplicity, let's just use getWorkouts logic but we need to ID filter.
        // Refactoring getWorkouts to accept ID list would be best, but let's do a quick focused fetch here.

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

        // ... (Same grouping logic as getWorkouts - we should DRY this eventually)
        // Copy-pasting the grouping logic for safety in this task constraint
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
        // Map DB rows to Exercise interface
        return rows.map((r: any) => ({
            id: r.id,
            name: r.name,
            muscleGroup: r.muscle_group,
            equipment: r.equipment,
            difficulty: r.difficulty || 'Intermediate',
            benefits: r.benefits || '',
            description: r.description || ''
        }));
    } catch (error) {
        console.error('[DB] Error fetching exercises:', error);
        return [];
    }
};

export const addCustomExercise = async (name: string, muscleGroup: string, equipment: string) => {
    const db = await dbPromise;
    const id = `custom_${Date.now()}`;
    try {
        await db.runAsync(
            'INSERT INTO exercises (id, name, muscle_group, equipment) VALUES (?, ?, ?, ?)',
            [id, name, muscleGroup, equipment]
        );
        console.log(`[DB] Added custom exercise: ${name}`);
        return { id, name, muscleGroup, equipment };
    } catch (error) {
        console.error('[DB] Error adding custom exercise:', error);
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
    const date = new Date().toISOString(); // User requested ISO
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
        // Find the last workout that contained this exercise
        const result = await db.getFirstAsync<{ workout_id: number }>(`
            SELECT we.workout_id 
            FROM workout_exercises we
            JOIN workouts w ON we.workout_id = w.id
            WHERE we.exercise_name = ?
            ORDER BY w.id DESC
            LIMIT 1
        `, [exerciseName]);

        if (!result) return null;

        // Get sets for that exercise in that workout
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

// --- Data Management (Export/Import) ---

export const getAllData = async () => {
    const db = await dbPromise;
    try {
        const history = await getHistory();
        const exercises = await getExercises();
        const templates = await getWorkoutTemplates();
        const metrics = await getBodyMetrics();
        const photos = await getProgressPhotos();

        // We only export 'custom' exercises usually, but for a full backup, we might filter ID.
        // For simplicity, we just export everything and when importing, we can ignore duplicates or basic seed data.
        // Actually, let's export Custom exercises only (IDs starting with 'custom_').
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

    // Validate basic structure
    if (!jsonData.history || !jsonData.backupVersion) {
        throw new Error("Invalid backup file format");
    }

    try {
        await db.withTransactionAsync(async () => {
            // 1. Clear existing data (optional, but cleaner for full restore)
            await db.execAsync('DELETE FROM workouts');
            await db.execAsync('DELETE FROM workout_exercises');
            await db.execAsync('DELETE FROM sets');
            await db.execAsync('DELETE FROM body_metrics');
            await db.execAsync('DELETE FROM workout_templates');
            await db.execAsync('DELETE FROM progress_photos');
            await db.execAsync("DELETE FROM exercises WHERE id LIKE 'custom_%'");

            // 2. Insert Custom Exercises
            if (jsonData.customExercises) {
                for (const ex of jsonData.customExercises) {
                    await db.runAsync(
                        'INSERT INTO exercises (id, name, muscle_group, equipment) VALUES (?, ?, ?, ?)',
                        [ex.id, ex.name, ex.muscleGroup, ex.equipment]
                    );
                }
            }

            // 3. Insert Workouts (and their sub-tables)
            for (const w of jsonData.history) {
                // We reuse insertWorkout logic
                await insertWorkout(w);
            }

            // 4. Insert Metrics
            if (jsonData.metrics) {
                for (const m of jsonData.metrics) {
                    await db.runAsync(
                        'INSERT INTO body_metrics (date, weight) VALUES (?, ?)',
                        [m.date, m.weight]
                    );
                }
            }

            // 5. Insert Templates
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
            await db.execAsync('DELETE FROM workouts');
            await db.execAsync('DELETE FROM workout_exercises');
            await db.execAsync('DELETE FROM sets');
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
