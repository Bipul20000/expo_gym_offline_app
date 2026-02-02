export interface Exercise {
    id: string;
    name: string;
    muscleGroup: string;
    equipment: string;
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
    benefits: string;
    description: string;
}

export const EXERCISES: Exercise[] = [
    {
        id: 'ex-1',
        name: 'Barbell Bench Press',
        muscleGroup: 'Chest',
        equipment: 'Barbell',
        difficulty: 'Intermediate',
        benefits: 'Builds overall upper body strength and mass, focusing on pectorals, deltoids, and triceps.',
        description: 'Lie on a flat bench. Grip the barbell slightly wider than shoulder-width. Lower the bar to your chest with control, then press it back up to the starting position.',
    },
    {
        id: 'ex-2',
        name: 'Incline Dumbbell Press',
        muscleGroup: 'Chest',
        equipment: 'Dumbbell',
        difficulty: 'Intermediate',
        benefits: 'Targets the upper pectorals and front deltoids more effectively than flat bench press.',
        description: 'Set an adjustable bench to a 30-45 degree incline. Press dumbbells upwards from shoulder level until arms are extended, then lower back down.',
    },
    {
        id: 'ex-3',
        name: 'Deadlift',
        muscleGroup: 'Back',
        equipment: 'Barbell',
        difficulty: 'Advanced',
        benefits: 'A compound movement that builds total body strength, hitting the posterior chain (hamstrings, glutes, back).',
        description: 'Stand with feet hip-width apart. Hinge at hips to grip the bar. Keep back flat, chest up, and drive through heels to stand up tall with the bar.',
    },
    {
        id: 'ex-4',
        name: 'Pull-Up',
        muscleGroup: 'Back',
        equipment: 'Bodyweight',
        difficulty: 'Intermediate',
        benefits: 'Excellent for building back width (lats) and bicep strength using body weight.',
        description: 'Hang from a pull-up bar with hands wider than shoulders. Pull your chest up to the bar, minimizing swinging, then lower yourself under control.',
    },
    {
        id: 'ex-5',
        name: 'Barbell Squat',
        muscleGroup: 'Legs',
        equipment: 'Barbell',
        difficulty: 'Advanced',
        benefits: 'The king of leg exercises. Builds massive strength in quads, hamstrings, and glutes while engaging the core.',
        description: 'Place barbell on upper back. Stand feet shoulder-width. Lower hips down and back as if sitting in a chair, keeping chest up, then drive back up.',
    },
    {
        id: 'ex-6',
        name: 'Leg Press',
        muscleGroup: 'Legs',
        equipment: 'Machine',
        difficulty: 'Beginner',
        benefits: 'Isolates the legs without loading the spine. Great for hypertrophy.',
        description: 'Sit in the machine and place feet on the platform. Lower the weight by bending knees towards chest, then push the platform away until legs are extended but not locked.',
    },
    {
        id: 'ex-7',
        name: 'Overhead Press',
        muscleGroup: 'Shoulders',
        equipment: 'Barbell',
        difficulty: 'Intermediate',
        benefits: 'Builds shoulder size and strength along with core stability.',
        description: 'Stand tall with bar at collarbone. Press the bar straight up overhead until arms are locked out, then lower back to start.',
    },
    {
        id: 'ex-8',
        name: 'Lateral Raise',
        muscleGroup: 'Shoulders',
        equipment: 'Dumbbell',
        difficulty: 'Beginner',
        benefits: 'Isolates the lateral head of the deltoids for wider shoulders.',
        description: 'Stand with dumbbells at sides. Raise arms out to the sides until parallel with the floor, keeping a slight bend in elbows.',
    },
    {
        id: 'ex-9',
        name: 'Tricep Pushdown',
        muscleGroup: 'Arms',
        equipment: 'Cable',
        difficulty: 'Beginner',
        benefits: 'Isolates the triceps for better arm definition.',
        description: 'Use a rope or bar attachment. Keep elbows pinned to your sides and push the weight down until arms are fully extended.',
    },
    {
        id: 'ex-10',
        name: 'Barbell Curl',
        muscleGroup: 'Arms',
        equipment: 'Barbell',
        difficulty: 'Beginner',
        benefits: 'Classic mass builder for the biceps.',
        description: 'Stand holding a barbell with underhand grip. Curl the weight up towards your shoulders while keeping elbows stationary.',
    }
];
