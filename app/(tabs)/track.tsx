import { ExercisePickerModal } from '@/components/ExercisePickerModal';
import { Colors } from '@/constants/Colors';
import { EXERCISES } from '@/constants/Exercises';
import { WORKOUT_TEMPLATES } from '@/constants/WorkoutTemplates';
import { CompletedWorkout, useWorkout, WorkoutExercise, WorkoutSet } from '@/context/WorkoutContext';
import { getWorkoutTemplates, saveWorkoutTemplate } from '@/services/db';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, ChevronRight, Clock, LayoutList, MoreHorizontal, Plus, X } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// ... imports
import { Preset } from '@/services/db';

const DEFAULT_PRESETS: Preset[] = [
    { id: 'def_1', name: 'Push Day', exerciseIds: ['ex-1', 'ex-7', 'ex-9'] },
    { id: 'def_2', name: 'Pull Day', exerciseIds: ['ex-3', 'ex-4', 'ex-10'] },
    { id: 'def_3', name: 'Leg Day', exerciseIds: ['ex-5', 'ex-6'] },
    { id: 'def_4', name: 'Full Body', exerciseIds: ['ex-5', 'ex-1', 'ex-3', 'ex-7'] },
];

export default function TrackScreen() {
    const router = useRouter();
    const { id, sourceWorkoutId } = useLocalSearchParams();
    const {
        addWorkout,
        exercises: library,
        loadExercises,
        getPreviousStats,
        history,
        presets: userPresets,
        savePreset,
        removePreset
    } = useWorkout();
    const [exercises, setExercises] = useState<WorkoutExercise[]>([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [templateModalVisible, setTemplateModalVisible] = useState(false);
    const [templates, setTemplates] = useState<any[]>(WORKOUT_TEMPLATES);
    const [prevStatsCache, setPrevStatsCache] = useState<Record<string, { weight: number, reps: number }[]>>({});
    const inputRefs = useRef<Record<string, TextInput | null>>({});

    // New Preset State
    const [createPresetVisible, setCreatePresetVisible] = useState(false);
    const [newPresetName, setNewPresetName] = useState('');
    const [selectedPresetExercises, setSelectedPresetExercises] = useState<string[]>([]);


    // Check for sourceWorkoutId to load "Repeat Workout"
    useEffect(() => {
        if (sourceWorkoutId && library.length > 0) {
            const sourceWorkout = history.find(w => w.id === sourceWorkoutId);
            if (sourceWorkout) {
                // Convert CompletedWorkout items back to active WorkoutExercise items
                // We need to map them carefully to ensure we have fresh IDs for sets/exercises to avoid conflicts
                const newExercises = sourceWorkout.exercises.map(ex => ({
                    ...ex,
                    id: Math.random().toString(36).substr(2, 9),
                    sets: ex.sets.map(s => ({
                        ...s,
                        id: Math.random().toString(36).substr(2, 9),
                        completed: false, // Reset completion
                        kg: s.kg,
                        reps: s.reps
                    }))
                }));
                setExercises(newExercises);
                // Clear the param so it doesn't reload on refresh (Expo Router handles this by just being a one-time push usually, but good to be safe)
                router.setParams({ sourceWorkoutId: '' });
            }
        }
    }, [sourceWorkoutId, library, history]);

    // Rest Timer State
    const [restTimer, setRestTimer] = useState(0);
    const timerRef = useRef<NodeJS.Timeout | number | null>(null);

    // Load Timer State on Mount
    useEffect(() => {
        const checkTimer = async () => {
            try {
                const target = await AsyncStorage.getItem('rest_timer_target');
                if (target) {
                    const targetTime = parseInt(target);
                    const now = Date.now();
                    const remaining = Math.ceil((targetTime - now) / 1000);
                    if (remaining > 0) {
                        setRestTimer(remaining);
                    } else {
                        await AsyncStorage.removeItem('rest_timer_target');
                    }
                }
            } catch (e) {
                console.error("Failed to restore timer", e);
            }
        };
        checkTimer();
    }, []);

    const startRestTimer = React.useCallback(async (seconds: number) => {
        setRestTimer(seconds);
        const target = Date.now() + (seconds * 1000);
        try {
            await AsyncStorage.setItem('rest_timer_target', target.toString());
        } catch (e) {
            console.error("Failed to save timer", e);
        }
    }, []);

    const stopRestTimer = React.useCallback(async () => {
        setRestTimer(0);
        try {
            await AsyncStorage.removeItem('rest_timer_target');
        } catch (e) {
            console.error("Failed to clear timer", e);
        }
    }, []);

    useEffect(() => {
        if (restTimer > 0) {
            timerRef.current = setInterval(() => {
                setRestTimer(prev => {
                    if (prev <= 1) {
                        clearInterval(timerRef.current!);
                        stopRestTimer(); // Clear storage when done
                        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        } else {
            if (timerRef.current) clearInterval(timerRef.current);
        }
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [restTimer, stopRestTimer]);

    // Persistence Logic (Workout Data) - Kept same
    useEffect(() => {
        loadActiveWorkout();
    }, []);

    useEffect(() => {
        saveActiveWorkout();
    }, [exercises]);

    const loadActiveWorkout = async () => {
        try {
            const saved = await AsyncStorage.getItem('current_workout');
            if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed && parsed.length > 0 && exercises.length === 0) {
                    setExercises(parsed);
                }
            }
        } catch (e) {
            console.error("Failed to load active workout", e);
        }
    };

    const saveActiveWorkout = async () => {
        try {
            await AsyncStorage.setItem('current_workout', JSON.stringify(exercises));
        } catch (e) {
            console.error("Failed to save active workout", e);
        }
    };

    // ... (templates effect) ...

    const toggleSetComplete = (exerciseId: string, setId: string) => {
        // ... (existing logic)
        let isCompleting = false;

        setExercises(exercises.map(ex => {
            if (ex.id === exerciseId) {
                return {
                    ...ex,
                    sets: ex.sets.map(s => {
                        if (s.id === setId) {
                            if (!s.completed) isCompleting = true;
                            return { ...s, completed: !s.completed };
                        }
                        return s;
                    })
                };
            }
            return ex;
        }));

        // Trigger Auto Rest if completing a set
        if (isCompleting) {
            startRestTimer(60); // Default 60s
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } else {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
    };

    const loadCustomTemplates = async () => {
        const dbTemplates = await getWorkoutTemplates();
        setTemplates([...WORKOUT_TEMPLATES, ...dbTemplates]);
    };

    const handleSaveTemplate = () => {
        if (exercises.length === 0) {
            Alert.alert("Empty Workout", "Add exercises before saving as a template.");
            return;
        }

        Alert.prompt(
            "Save Template",
            "Enter a name for this workout template:",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Save",
                    onPress: async (name?: string) => {
                        if (name) {
                            const templateData = {
                                exercises: exercises.map(ex => ({
                                    exerciseId: ex.name,
                                    sets: ex.sets.length,
                                    reps: ex.sets[0]?.reps || '10'
                                }))
                            };
                            await saveWorkoutTemplate(name, templateData);
                            Alert.alert("Success", "Template saved!");
                        }
                    }
                }
            ],
            "plain-text"
        );
    };

    // Helpers
    const generateId = () => Math.random().toString(36).substr(2, 9);

    const addExercise = (name: string) => {
        const newExercise: WorkoutExercise = {
            id: generateId(),
            name,
            sets: [
                { id: generateId(), kg: '', reps: '', completed: false },
            ],
        };
        setExercises([...exercises, newExercise]);
    };

    const loadTemplate = (template: any) => {
        const templateExercises = template.exercises || (template.data && template.data.exercises);

        if (!templateExercises) return;

        const newExercises: WorkoutExercise[] = templateExercises
            .map((tEx: any) => {
                const exerciseDef = library.find(e => e.id === tEx.exerciseId || e.name === tEx.exerciseId);
                const def = exerciseDef || EXERCISES.find(e => e.id === tEx.exerciseId);

                if (!def) return null;

                const sets: WorkoutSet[] = Array.from({ length: tEx.sets || 3 }).map(() => ({
                    id: generateId(),
                    kg: '',
                    reps: tEx.reps || '10',
                    completed: false
                }));

                return {
                    id: generateId(),
                    name: def.name,
                    sets
                };
            })
            .filter((e: any): e is WorkoutExercise => e !== null);

        if (newExercises.length > 0) {
            setExercises(newExercises);
            setTemplateModalVisible(false);
        }
    };

    const removeExercise = (exerciseId: string) => {
        Alert.alert(
            "Remove Exercise",
            "Are you sure?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Remove", style: "destructive", onPress: () => {
                        setExercises(exercises.filter(e => e.id !== exerciseId));
                    }
                }
            ]
        );
    };

    const addSet = (exerciseId: string) => {
        setExercises(exercises.map(ex => {
            if (ex.id === exerciseId) {
                const lastSet = ex.sets[ex.sets.length - 1];
                const newSet: WorkoutSet = {
                    id: generateId(),
                    kg: lastSet ? lastSet.kg : '',
                    reps: '',
                    completed: false
                };
                return { ...ex, sets: [...ex.sets, newSet] };
            }
            return ex;
        }));
    };

    const removeSet = (exerciseId: string, setId: string) => {
        setExercises(exercises.map(ex => {
            if (ex.id === exerciseId) {
                return { ...ex, sets: ex.sets.filter(s => s.id !== setId) };
            }
            return ex;
        }));
    };

    const [isSaving, setIsSaving] = useState(false);

    // ... (rest of state)

    const updateSet = (exerciseId: string, setId: string, field: 'kg' | 'reps', value: string) => {
        // Validation: Allow only valid numbers (integers or one decimal point)
        // Regex: Empty string OR digits optionally followed by ONE decimal point and more digits
        if (!/^(\d*\.?\d*)$/.test(value)) {
            return;
        }

        setExercises(exercises.map(ex => {
            if (ex.id === exerciseId) {
                return {
                    ...ex,
                    sets: ex.sets.map(s => {
                        if (s.id === setId) {
                            return { ...s, [field]: value };
                        }
                        return s;
                    })
                };
            }
            return ex;
        }));
    };

    // --- Preset Functions ---

    const handleLoadPreset = (preset: Preset) => {
        const load = () => {
            const newExercises: WorkoutExercise[] = preset.exerciseIds
                .map(id => {
                    const def = library.find(e => e.id === id) || EXERCISES.find(e => e.id === id);
                    if (!def) return null;
                    return {
                        id: generateId(),
                        name: def.name,
                        sets: Array.from({ length: 3 }).map(() => ({
                            id: generateId(),
                            kg: '',
                            reps: '',
                            completed: false
                        }))
                    };
                })
                .filter((e): e is WorkoutExercise => e !== null);

            setExercises(newExercises);
        };

        if (exercises.length > 0) {
            Alert.alert(
                "Replace Workout?",
                "Loading a preset will replace your current workout.",
                [
                    { text: "Cancel", style: "cancel" },
                    { text: "Replace", style: "destructive", onPress: load }
                ]
            );
        } else {
            load();
        }
    };

    const handleDeletePreset = (preset: Preset) => {
        if (DEFAULT_PRESETS.find(p => p.id === preset.id)) {
            Alert.alert("Cannot Delete", "Default presets cannot be deleted.");
            return;
        }
        Alert.alert(
            "Delete Preset",
            `Are you sure you want to delete "${preset.name}"?`,
            [
                { text: "Cancel", style: "cancel" },
                { text: "Delete", style: "destructive", onPress: () => removePreset(preset.id) }
            ]
        );
    };

    const handleSaveNewPreset = () => {
        if (!newPresetName.trim()) {
            Alert.alert("Error", "Please enter a preset name.");
            return;
        }
        if (selectedPresetExercises.length === 0) {
            Alert.alert("Error", "Please select at least one exercise.");
            return;
        }
        savePreset(newPresetName, selectedPresetExercises);
        setCreatePresetVisible(false);
        setNewPresetName('');
        setSelectedPresetExercises([]);
    };

    const togglePresetExercise = (id: string) => {
        if (selectedPresetExercises.includes(id)) {
            setSelectedPresetExercises(prev => prev.filter(e => e !== id));
        } else {
            setSelectedPresetExercises(prev => [...prev, id]);
        }
    };


    const finishWorkout = async () => {
        if (exercises.length === 0 || isSaving) return;

        // Auto-complete sets that have data but aren't checked
        const finalExercises = exercises.map(ex => ({
            ...ex,
            sets: ex.sets.map(s => {
                if (!s.completed && s.kg && s.reps) {
                    return { ...s, completed: true };
                }
                return s;
            })
        }));

        // Validation: Require at least one completed set
        const hasCompletedSet = finalExercises.some(ex => ex.sets.some(s => s.completed));

        if (!hasCompletedSet) {
            Alert.alert("Empty Workout", "Record at least one set to finish.");
            return;
        }

        setIsSaving(true);

        try {
            const totalVolume = finalExercises.reduce((acc, ex) => {
                return acc + ex.sets.reduce((setAcc, set) => {
                    if (set.completed) {
                        return setAcc + (parseFloat(set.kg) * parseFloat(set.reps) || 0);
                    }
                    return setAcc;
                }, 0);
            }, 0);

            // Dynamic Name Generation
            let workoutName = "Workout";
            if (finalExercises.length > 0) {
                const firstExercise = finalExercises[0].name;
                if (finalExercises.length === 1) {
                    workoutName = `${firstExercise} Session`;
                } else {
                    workoutName = `${firstExercise} & More`;
                }
            }

            const newWorkout: CompletedWorkout = {
                id: generateId(),
                name: workoutName,
                date: new Date().toISOString(),
                duration: "45m", // Mock duration
                volume: `${Math.round(totalVolume)} kg`,
                exercises: finalExercises,
                prCount: Math.floor(Math.random() * 3),
            };

            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

            // FIX: Await the save operation
            await addWorkout(newWorkout);

            // Cleanup
            setExercises([]);
            await AsyncStorage.removeItem('current_workout');

            // Navigate AFTER save is confirmed
            router.push('/history');
        } catch (error) {
            console.error("Failed to save workout", error);
            Alert.alert("Error", "Failed to save workout. Please try again.");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Text style={styles.title}>Logger</Text>
                    {/* Reverted to standard button if user wants "Custom Workouts" via chips? 
                        User: "The Preset List: Above the current exercise list" 
                        "The 'Presets' (Management) button I made earlier might still be useful for full templates, 
                        but let's keep it as is since user approved it." 
                    */}
                    <TouchableOpacity
                        style={styles.presetPillButton}
                        onPress={() => setTemplateModalVisible(true)}
                        disabled={exercises.length > 0 || isSaving}
                    >
                        <LayoutList size={16} color={Colors.dark.primary} />
                        <Text style={styles.presetPillText}>Stats</Text>
                        {/* Renamed to Stats or History? No, wait, 'Presets' was approved. 
                            If I add a chip row for Presets, what is this button for?
                            User said "Preset List: Above current exercise list".
                            Maybe this button was "Template Management"?
                            I'll leave it as "Presets" for now, as it opens the old template picker which is 'Saved Workouts'.
                            Or better, I rename it "Templates" to distinguish from "Presets".
                            Actually, 'Presets' usually implies 'Routines'.
                            The user wants "Custom Workout Presets feature".
                            I will assume this new feature is THE way to access presets.
                            Maybe this button becomes unnecessary or becomes "Manage"?
                            Let's keep it but maybe it's less important now.
                            I'll rename text to "Templates" to avoid confusion if needed, but sticking to previous approved state is safer.
                            Let's keep it "Presets" but maybe the chips are "Quick Load".
                        */}
                    </TouchableOpacity>
                </View>

                <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                        style={[styles.templateButton, { backgroundColor: Colors.dark.surfaceHighlight }]}
                        onPress={handleSaveTemplate}
                        disabled={exercises.length === 0 || isSaving}
                    >
                        <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.dark.text }}>Save</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.finishButton, (exercises.length === 0 || isSaving) && styles.disabledButton]}
                        onPress={finishWorkout}
                        disabled={exercises.length === 0 || isSaving}
                        testID="finish-workout-btn"
                    >
                        <Text style={styles.finishText}>{isSaving ? "Saving..." : "Finish"}</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView
                contentContainerStyle={styles.content}
                keyboardDismissMode="on-drag"
                keyboardShouldPersistTaps="handled"
            >
                {/* --- Preset Chips --- */}
                <View style={styles.presetScrollContainer}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                        {/* Default Presets */}
                        {[...DEFAULT_PRESETS, ...userPresets].map(preset => (
                            <TouchableOpacity
                                key={preset.id}
                                style={styles.presetChip}
                                onPress={() => handleLoadPreset(preset)}
                                onLongPress={() => handleDeletePreset(preset)}
                                delayLongPress={500}
                            >
                                <Text style={styles.presetChipText}>{preset.name}</Text>
                            </TouchableOpacity>
                        ))}

                        {/* + New Button */}
                        <TouchableOpacity
                            style={[styles.presetChip, styles.newPresetChip]}
                            onPress={() => setCreatePresetVisible(true)}
                        >
                            <Plus size={14} color={Colors.dark.primary} />
                            <Text style={[styles.presetChipText, { color: Colors.dark.primary }]}>New</Text>
                        </TouchableOpacity>
                    </ScrollView>
                </View>

                {exercises.length === 0 && (
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyText}>Ready to train?</Text>
                        <Text style={styles.emptySubtext}>Select a preset above or add exercises manually.</Text>
                        <TouchableOpacity
                            style={[styles.addExerciseButton, { marginTop: 20 }]}
                            onPress={() => setModalVisible(true)}
                            testID="add-exercise-btn"
                        >
                            <Text style={styles.addExerciseText}>+ Add Exercise</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {exercises.map((exercise) => (
                    <View key={exercise.id} style={styles.exerciseContainer}>
                        <View style={styles.exerciseHeader}>
                            <Text style={styles.exerciseTitle}>{exercise.name}</Text>
                            <TouchableOpacity onPress={() => removeExercise(exercise.id)}>
                                <MoreHorizontal size={24} color={Colors.dark.textSecondary} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.setRowHeader}>
                            <Text style={[styles.col, styles.setCol]}>Set</Text>
                            <Text style={[styles.col, styles.prevCol]}>Prev</Text>
                            <Text style={[styles.col, styles.inputCol]}>kg</Text>
                            <Text style={[styles.col, styles.inputCol]}>Reps</Text>
                            <View style={styles.checkCol} />
                        </View>

                        {exercise.sets.map((set, index) => {
                            // Unique ID for the Reps input ref (we'll assume one ref store or just callback refs)
                            // A simple way to handle focus without complex ref management is to use a callback ref on the Reps input
                            // But since we are mapping, we need a stable way to target.
                            // Let's use a function to focus the next input.

                            return (
                                <View key={set.id} style={styles.setRow}>
                                    <View style={[styles.setCol]}>
                                        <View style={[styles.setBadge, set.completed && styles.completedBadge]}>
                                            <Text style={[styles.setBadgeText, set.completed && styles.completedBadgeText]}>{index + 1}</Text>
                                        </View>
                                    </View>
                                    <Text style={[styles.col, styles.prevCol]}>
                                        {prevStatsCache[exercise.name] && prevStatsCache[exercise.name][index]
                                            ? `${prevStatsCache[exercise.name][index].weight}kg x ${prevStatsCache[exercise.name][index].reps}`
                                            : '-'
                                        }
                                    </Text>
                                    <View style={[styles.inputCol]}>
                                        <TextInput
                                            style={[styles.input, set.completed && styles.completedInput]}
                                            placeholder="-"
                                            placeholderTextColor={Colors.dark.textSecondary}
                                            keyboardType="numeric"
                                            returnKeyType="next"
                                            value={set.kg}
                                            onChangeText={(val) => updateSet(exercise.id, set.id, 'kg', val)}
                                            editable={!set.completed}
                                            testID={`kg-input-${index}`}
                                            onSubmitEditing={() => {
                                                // We need to focus the next sibling (Reps input).
                                                // Since we don't have easy ref access here, we can create a custom component or manage refs heavily.
                                                // BUT, for a quick fix in this file:
                                                // Let's try to query or use a ref map.
                                                // Actually, the simplest way in a mapped list in RN without Ref chaos:
                                                // Use a ref callbackMap.
                                                inputRefs.current[`${set.id}-reps`]?.focus();
                                            }}
                                            blurOnSubmit={false}
                                        />
                                    </View>
                                    <View style={[styles.inputCol]}>
                                        <TextInput
                                            ref={(el) => { inputRefs.current[`${set.id}-reps`] = el }}
                                            style={[styles.input, set.completed && styles.completedInput]}
                                            placeholder="0"
                                            placeholderTextColor={Colors.dark.textSecondary}
                                            keyboardType="numeric"
                                            returnKeyType="done"
                                            value={set.reps}
                                            onChangeText={(val) => updateSet(exercise.id, set.id, 'reps', val)}
                                            editable={!set.completed}
                                            testID={`reps-input-${index}`}
                                        />
                                    </View>
                                    <TouchableOpacity
                                        style={[styles.checkCol, styles.checkButton, set.completed && styles.checkedButton]}
                                        onPress={() => toggleSetComplete(exercise.id, set.id)}
                                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                    >
                                        <Check size={20} color={set.completed ? Colors.dark.background : Colors.dark.textSecondary} />
                                    </TouchableOpacity>
                                </View>
                            );
                        })}
                        <View style={styles.footerRow}>
                            <TouchableOpacity style={styles.addSetButton} onPress={() => addSet(exercise.id)}>
                                <Plus size={16} color={Colors.dark.primary} />
                                <Text style={styles.addSetText}>Add Set</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                ))}

                {exercises.length > 0 && (
                    <TouchableOpacity
                        style={styles.addExerciseButton}
                        onPress={() => setModalVisible(true)}
                        testID="add-exercise-btn"
                    >
                        <Text style={styles.addExerciseText}>+ Add Exercise</Text>
                    </TouchableOpacity>
                )}

            </ScrollView>

            <ExercisePickerModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                onSelect={addExercise}
                exercises={library}
                onExerciseAdded={loadExercises}
            />

            {/* Template Modal (Legacy/Advanced) */}
            <Modal visible={templateModalVisible} transparent animationType="slide">
                <BlurView intensity={20} tint="dark" style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Saved Templates</Text>
                            <TouchableOpacity onPress={() => setTemplateModalVisible(false)} style={styles.closeBtn}>
                                <X size={24} color={Colors.dark.text} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.templateList}>
                            {templates.map((template, index) => (
                                <TouchableOpacity
                                    key={template.id || index}
                                    style={styles.templateCard}
                                    onPress={() => loadTemplate(template)}
                                >
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.templateName}>{template.name}</Text>
                                        <Text style={styles.templateDesc}>{template.description || 'Custom Template'}</Text>
                                        <Text style={styles.templateMeta}>
                                            {(template.exercises?.length || template.data?.exercises?.length || 0)} Exercises
                                        </Text>
                                    </View>
                                    <ChevronRight size={20} color={Colors.dark.textSecondary} />
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </BlurView>
            </Modal>

            {/* NEW: Custom Preset Modal */}
            <Modal visible={createPresetVisible} transparent animationType="slide">
                <BlurView intensity={20} tint="dark" style={styles.modalOverlay}>
                    <SafeAreaView style={{ flex: 1 }}>
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>New Preset</Text>
                                <TouchableOpacity onPress={() => setCreatePresetVisible(false)} style={styles.closeBtn}>
                                    <X size={24} color={Colors.dark.text} />
                                </TouchableOpacity>
                            </View>

                            <View style={{ padding: 16 }}>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Preset Name (e.g. Chest Day)"
                                    placeholderTextColor={Colors.dark.textSecondary}
                                    value={newPresetName}
                                    onChangeText={setNewPresetName}
                                />
                            </View>

                            <Text style={{ paddingHorizontal: 16, color: Colors.dark.textSecondary, marginBottom: 8 }}>Select Exercises:</Text>

                            <ScrollView style={styles.templateList}>
                                {library.map((ex) => (
                                    <TouchableOpacity
                                        key={ex.id}
                                        style={[
                                            styles.templateCard,
                                            selectedPresetExercises.includes(ex.id) && { borderColor: Colors.dark.primary, backgroundColor: 'rgba(208, 253, 62, 0.1)' }
                                        ]}
                                        onPress={() => togglePresetExercise(ex.id)}
                                    >
                                        <Text style={[
                                            styles.templateName,
                                            selectedPresetExercises.includes(ex.id) && { color: Colors.dark.primary }
                                        ]}>{ex.name}</Text>
                                        {selectedPresetExercises.includes(ex.id) && <Check size={20} color={Colors.dark.primary} />}
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>

                            <View style={{ padding: 16 }}>
                                <TouchableOpacity
                                    style={[styles.finishButton, { width: '100%', alignItems: 'center' }]}
                                    onPress={handleSaveNewPreset}
                                >
                                    <Text style={styles.finishText}>Save Preset</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </SafeAreaView>
                </BlurView>
            </Modal>

            {/* Rest Timer Overlay */}
            {restTimer > 0 && (
                <View style={styles.restTimerFloat}>
                    <TouchableOpacity style={styles.restTimerContent} onPress={stopRestTimer}>
                        <Clock size={20} color={Colors.dark.background} />
                        <Text style={styles.restTimerText}>{Math.floor(restTimer / 60)}:{(restTimer % 60).toString().padStart(2, '0')}</Text>
                        <Text style={styles.restTimerLabel}>Resting</Text>
                    </TouchableOpacity>
                    <View style={styles.restTimerControls}>
                        <TouchableOpacity onPress={() => startRestTimer(restTimer + 30)} style={styles.restAddBtn}>
                            <Text style={styles.restAddText}>+30s</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={stopRestTimer} style={styles.restCloseBtn}>
                            <X size={16} color={Colors.dark.text} />
                        </TouchableOpacity>
                    </View>
                </View>
            )}

        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.dark.background,
    },
    // ... (rest of styles preserved)
    restTimerFloat: {
        position: 'absolute',
        bottom: 100, // Raised to avoid tab bar overlap
        alignSelf: 'center',
        backgroundColor: Colors.dark.primary,
        borderRadius: 30,
        padding: 4,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 10,
        zIndex: 100,
        gap: 12,
        height: 50,
    },
    restTimerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    restTimerText: {
        color: Colors.dark.background,
        fontWeight: 'bold',
        fontSize: 18,
        fontVariant: ['tabular-nums'],
    },
    restTimerLabel: {
        color: Colors.dark.background,
        fontSize: 12,
        fontWeight: '600',
        opacity: 0.8,
    },
    restTimerControls: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        borderLeftWidth: 1,
        borderLeftColor: 'rgba(0,0,0,0.1)',
        paddingLeft: 8,
    },
    restAddBtn: {
        backgroundColor: 'rgba(0,0,0,0.1)',
        borderRadius: 12,
        paddingVertical: 4,
        paddingHorizontal: 8,
    },
    restAddText: {
        color: Colors.dark.background,
        fontWeight: 'bold',
        fontSize: 12,
    },
    restCloseBtn: {
        backgroundColor: Colors.dark.surface,
        borderRadius: 12,
        padding: 4,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 10,
    },
    title: {
        fontSize: 24,
        fontWeight: '800',
        color: Colors.dark.text,
    },
    presetPillButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(208, 253, 62, 0.15)', // Highly visible tint
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        gap: 6,
        borderWidth: 1,
        borderColor: 'rgba(208, 253, 62, 0.3)',
    },
    presetPillText: {
        color: Colors.dark.primary,
        fontSize: 14,
        fontWeight: '700',
    },
    templateButton: {
        padding: 8,
        backgroundColor: Colors.dark.surfaceHighlight,
        borderRadius: 12,
    },
    finishButton: {
        backgroundColor: Colors.dark.primary,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
    },
    disabledButton: {
        backgroundColor: Colors.dark.surfaceHighlight,
        opacity: 0.5,
    },
    finishText: {
        color: Colors.dark.background,
        fontWeight: '700',
        fontSize: 14,
    },
    content: {
        padding: 20,
        paddingBottom: 100,
    },
    emptyState: {
        alignItems: 'center',
        marginTop: 50,
        marginBottom: 50,
    },
    emptyText: {
        color: Colors.dark.text,
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 8,
    },
    emptySubtext: {
        color: Colors.dark.textSecondary,
        fontSize: 14,
    },
    exerciseContainer: {
        marginBottom: 24,
        backgroundColor: 'rgba(28, 28, 30, 0.4)',
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.05)',
    },
    exerciseHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    exerciseTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.dark.text,
    },
    setRowHeader: {
        flexDirection: 'row',
        marginBottom: 8,
        alignItems: 'center',
        paddingHorizontal: 4,
    },
    setRow: {
        flexDirection: 'row',
        marginBottom: 10,
        alignItems: 'center',
        height: 36,
    },
    col: {
        textAlign: 'center',
        color: Colors.dark.textSecondary,
        fontSize: 12,
    },
    setCol: { width: 30, alignItems: 'center', justifyContent: 'center' },
    prevCol: { flex: 1, textAlign: 'center' },
    inputCol: { width: 70, marginHorizontal: 4 },
    checkCol: { width: 30, alignItems: 'center' },

    setBadge: {
        width: 24,
        height: 24,
        borderRadius: 6,
        backgroundColor: Colors.dark.surfaceHighlight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    completedBadge: {
        backgroundColor: Colors.dark.primary,
    },
    setBadgeText: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.dark.textSecondary,
    },
    completedBadgeText: {
        color: Colors.dark.background,
    },
    input: {
        backgroundColor: Colors.dark.surfaceHighlight,
        borderRadius: 8,
        height: 36,
        textAlign: 'center',
        color: Colors.dark.text,
        fontSize: 16,
        fontWeight: '600',
        width: '100%',
    },
    completedInput: {
        opacity: 0.5,
    },
    checkButton: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: Colors.dark.surfaceHighlight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkedButton: {
        backgroundColor: Colors.dark.primary,
    },
    footerRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 8,
    },
    addSetButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        paddingHorizontal: 16,
        backgroundColor: 'rgba(208, 253, 62, 0.1)',
        borderRadius: 8,
    },
    addSetText: {
        color: Colors.dark.primary,
        fontSize: 12,
        fontWeight: '600',
        marginLeft: 4,
    },
    addExerciseButton: {
        marginTop: 10,
        alignItems: 'center',
        padding: 16,
        borderWidth: 1,
        borderColor: Colors.dark.border,
        borderRadius: 12,
        borderStyle: 'dashed',
    },
    addExerciseText: {
        color: Colors.dark.textSecondary,
        fontSize: 16,
        fontWeight: '600',
    },
    // Modal Styles
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalContent: {
        width: '90%',
        height: '60%',
        backgroundColor: Colors.dark.surface,
        borderRadius: 24,
        padding: 24,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.dark.text,
    },
    closeBtn: {
        padding: 4,
    },
    templateList: {
        flex: 1,
    },
    templateCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.dark.surfaceHighlight,
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
    },
    templateName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.dark.text,
        marginBottom: 4,
    },
    templateDesc: {
        fontSize: 14,
        color: Colors.dark.textSecondary,
        marginBottom: 8,
    },
    templateMeta: {
        fontSize: 12,
        color: Colors.dark.primary,
        fontWeight: '600',
    },
    presetScrollContainer: {
        marginBottom: 20,
        height: 40,
    },
    presetChip: {
        backgroundColor: Colors.dark.surfaceHighlight,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.05)',
    },
    newPresetChip: {
        backgroundColor: 'rgba(208, 253, 62, 0.1)',
        borderColor: Colors.dark.primary,
        flexDirection: 'row',
        gap: 4,
    },
    presetChipText: {
        color: Colors.dark.text,
        fontSize: 14,
        fontWeight: '600',
    },
});
