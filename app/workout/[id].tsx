import { Colors } from '@/constants/Colors';
import { useWorkout } from '@/context/WorkoutContext';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Calendar, Clock, Dumbbell } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function WorkoutDetailScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { history } = useWorkout();

    const workout = useMemo(() => {
        return history.find(w => w.id === id);
    }, [history, id]);

    if (!workout) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <ArrowLeft size={24} color={Colors.dark.text} />
                    </TouchableOpacity>
                </View>
                <View style={styles.center}>
                    <Text style={styles.errorText}>Workout not found</Text>
                    <TouchableOpacity onPress={() => router.back()} style={styles.btn}>
                        <Text style={styles.btnText}>Go Back</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <ArrowLeft size={24} color={Colors.dark.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{workout.name}</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                {/* Meta Data */}
                <View style={styles.metaRow}>
                    <View style={styles.metaItem}>
                        <Calendar size={16} color={Colors.dark.textSecondary} />
                        <Text style={styles.metaText}>{workout.date}</Text>
                    </View>
                    <View style={styles.metaItem}>
                        <Clock size={16} color={Colors.dark.textSecondary} />
                        <Text style={styles.metaText}>{workout.duration}</Text>
                    </View>
                    <View style={styles.metaItem}>
                        <Dumbbell size={16} color={Colors.dark.textSecondary} />
                        <Text style={styles.metaText}>{workout.volume}</Text>
                    </View>
                </View>

                {workout.exercises.map((exercise, i) => (
                    <View key={i} style={styles.exerciseCard}>
                        <Text style={styles.exerciseName}>{exercise.name}</Text>
                        <View style={styles.setHeader}>
                            <Text style={styles.colLabel}>Set</Text>
                            <Text style={styles.colLabel}>kg</Text>
                            <Text style={styles.colLabel}>Reps</Text>
                        </View>
                        {exercise.sets.map((set, j) => (
                            <View key={j} style={styles.setRow}>
                                <View style={styles.setNumData}>
                                    <Text style={styles.setNumText}>{j + 1}</Text>
                                </View>
                                <Text style={styles.setData}>{set.kg}</Text>
                                <Text style={styles.setData}>{set.reps}</Text>
                            </View>
                        ))}
                    </View>
                ))}

                {/* Footer Actions */}
                <View style={styles.footer}>
                    <TouchableOpacity
                        style={styles.repeatButton}
                        onPress={() => router.push(`/track?sourceWorkoutId=${workout.id}`)}
                    >
                        <Text style={styles.repeatButtonText}>Repeat Workout</Text>
                    </TouchableOpacity>
                    <Text style={styles.footerNote}>Recorded with Gym Vibe</Text>
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.dark.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 10,
        marginBottom: 10,
    },
    backButton: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.dark.text,
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    errorText: {
        color: Colors.dark.text,
        fontSize: 18,
        marginBottom: 20,
    },
    btn: {
        backgroundColor: Colors.dark.primary,
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 12,
    },
    btnText: {
        color: Colors.dark.background,
        fontWeight: 'bold',
    },
    content: {
        padding: 20,
        paddingBottom: 50,
    },
    metaRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        backgroundColor: Colors.dark.surface,
        padding: 16,
        borderRadius: 16,
        marginBottom: 24,
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    metaText: {
        color: Colors.dark.text,
        fontWeight: '600',
        fontSize: 14,
    },
    exerciseCard: {
        backgroundColor: 'rgba(28, 28, 30, 0.4)',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.05)',
    },
    exerciseName: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.dark.text,
        marginBottom: 12,
    },
    setHeader: {
        flexDirection: 'row',
        marginBottom: 8,
        paddingHorizontal: 10,
    },
    colLabel: {
        flex: 1,
        color: Colors.dark.textSecondary,
        fontSize: 12,
        fontWeight: '600',
        textAlign: 'center',
    },
    setRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        backgroundColor: Colors.dark.surfaceHighlight,
        borderRadius: 8,
        marginBottom: 6,
        paddingHorizontal: 10,
    },
    setNumData: {
        flex: 1,
        alignItems: 'center',
    },
    setNumText: {
        color: Colors.dark.textSecondary,
        fontSize: 12,
        fontWeight: 'bold',
    },
    setData: {
        flex: 1,
        color: Colors.dark.text,
        fontSize: 16,
        fontWeight: '600',
        textAlign: 'center',
    },
    footer: {
        marginTop: 20,
        alignItems: 'center',
    },
    footerNote: {
        color: Colors.dark.textSecondary,
        fontSize: 12,
        marginTop: 12,
    },
    repeatButton: {
        backgroundColor: Colors.dark.primary,
        paddingHorizontal: 32,
        paddingVertical: 16,
        borderRadius: 24,
        alignItems: 'center',
        shadowColor: Colors.dark.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    repeatButtonText: {
        color: Colors.dark.background,
        fontSize: 16,
        fontWeight: 'bold',
    }
});
