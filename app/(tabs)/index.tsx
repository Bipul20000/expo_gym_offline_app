import { SimpleLineChart } from '@/components/SimpleLineChart';
import { WidgetCard } from '@/components/WidgetCard';
import { Colors } from '@/constants/Colors';
import { EXERCISES } from '@/constants/Exercises';
import { BodyMetric, useWorkout } from '@/context/WorkoutContext';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { Camera, Clock, Flame, Image as ImageIcon, LineChart, Play, Plus, TrendingUp, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Alert, Image, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function DashboardScreen() {
    const router = useRouter();
    const { history, bodyMetrics, addBodyMetric, photos, addPhoto, userProfile, updateWeeklyGoal, setUserName, deletePhoto } = useWorkout();
    const [progressModalVisible, setProgressModalVisible] = useState(false);
    const [newWeight, setNewWeight] = useState('');

    const handleDeletePhoto = (id: string) => {
        Alert.alert(
            "Delete Photo",
            "Are you sure you want to delete this photo?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: () => deletePhoto(id)
                }
            ]
        );
    };

    // 1. Greeting Logic
    const greeting = useMemo(() => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good Morning,';
        if (hour < 18) return 'Good Afternoon,';
        return 'Good Evening,';
    }, []);

    // 2. Weekly Goal Logic
    const weeklyGoal = userProfile.weeklyGoal || 3;
    const workoutsThisWeek = useMemo(() => {
        const now = new Date();
        const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay())); // Sunday
        startOfWeek.setHours(0, 0, 0, 0);
        return history.filter(w => new Date(w.date) >= startOfWeek).length;
    }, [history]);

    const progress = Math.min(workoutsThisWeek / weeklyGoal, 1);

    // ... Stats Logic ...
    const stats = useMemo(() => {
        const totalVolume = history.reduce((acc, curr) => acc + parseInt(curr.volume.replace(/,/g, '') || '0'), 0);
        const totalMinutes = history.reduce((acc, curr) => {
            const mins = parseInt(curr.duration) || 0;
            return acc + mins;
        }, 0);

        return {
            volume: (totalVolume / 1000).toFixed(1),
            hours: (totalMinutes / 60).toFixed(1)
        };
    }, [history]);

    // 3. Featured Exercise Logic
    const featuredExercise = useMemo(() => {
        const randomIndex = Math.floor(Math.random() * EXERCISES.length);
        return EXERCISES[randomIndex];
    }, []);

    // 4. Analytics Logic (1RM Estimates & Charts)
    const weightData = useMemo(() => {
        // Show last 7 entries only for readability
        const recentMetrics = bodyMetrics.slice(-7);
        return recentMetrics.map(m => m.weight);
    }, [bodyMetrics]);

    const weightLabels = useMemo(() => {
        const recentMetrics = bodyMetrics.slice(-7);
        return recentMetrics.map(m => {
            const date = new Date(m.date);
            if (isNaN(date.getTime())) return '-';
            return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        });
    }, [bodyMetrics]);

    const estimatedOneRepMax = useMemo(() => {
        // Mock calculation: finding max weight lifted for "Bench Press" from history
        // In real app, inspect history -> exercises -> sets
        return {
            bench: 85,
            squat: 110,
            deadlift: 140
        };
    }, [history]);

    // 5. Actions
    const handleAddWeight = () => {
        const weightVal = parseFloat(newWeight);
        if (weightVal && !isNaN(weightVal)) {
            const metric: BodyMetric = {
                id: Math.random().toString(), // Ignored by DB logic
                date: new Date().toISOString(), // Ignored by DB logic
                weight: weightVal
            };
            addBodyMetric(metric);
            setNewWeight('');
        }
    };

    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [4, 5],
            quality: 1,
        });

        if (!result.canceled) {
            addPhoto({
                id: Math.random().toString(),
                date: new Date().toLocaleDateString(),
                uri: result.assets[0].uri
            });
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

                {/* Header Section */}
                <View style={styles.header}>
                    <View>
                        <Text style={styles.greeting}>{greeting}</Text>
                        <Text style={styles.username}>{userProfile.name}</Text>
                    </View>
                    <TouchableOpacity onPress={() => router.push('/settings')}>
                        <Image
                            source={{ uri: userProfile.profilePhoto || 'https://i.pravatar.cc/150?u=a042581f4e29026024d' }}
                            style={styles.avatar}
                        />
                    </TouchableOpacity>
                </View>


                {/* Content: Zero State vs Dashboard */}
                {history.length === 0 ? (
                    <View style={styles.zeroStateContainer}>
                        <TouchableOpacity
                            style={styles.zeroStateCard}
                            onPress={() => router.push('/track')}
                            activeOpacity={0.9}
                        >
                            <View style={styles.zeroStateIconBg}>
                                <Play size={32} color={Colors.dark.background} fill={Colors.dark.background} />
                            </View>
                            <Text style={styles.zeroStateTitle}>Welcome to Gym Vibe!</Text>
                            <Text style={styles.zeroStateSubtitle}>
                                Start your journey to a stronger text. Tap here to log your first workout.
                            </Text>
                            <View style={styles.zeroStateButton}>
                                <Text style={styles.zeroStateButtonText}>Start First Workout</Text>
                            </View>
                        </TouchableOpacity>

                        {/* We can still show featured exercise below to encourage exploration */}
                        <WidgetCard
                            title="Featured Exercise"
                            icon={<Flame size={20} color={Colors.dark.secondary} />}
                            onPress={() => router.push('/library')}
                        >
                            <View style={styles.featuredContainer}>
                                <View style={styles.featuredText}>
                                    <Text style={styles.exerciseName}>{featuredExercise.name}</Text>
                                    <Text style={styles.exerciseMuscle}>{featuredExercise.muscleGroup} • {featuredExercise.difficulty}</Text>
                                </View>
                            </View>
                        </WidgetCard>
                    </View>
                ) : (
                    <>
                        {/* Main Widgets */}
                        <WidgetCard
                            title="Weekly Goal"
                            subtitle={`${workoutsThisWeek}/${weeklyGoal} Workouts Completed`}
                            icon={<TrendingUp size={20} color={Colors.dark.primary} />}
                        >
                            <View style={styles.progressBarContainer}>
                                <View style={[styles.progressBarFill, { width: `${progress * 100}%` }]} />
                            </View>
                        </WidgetCard>

                        <View style={styles.row}>
                            <WidgetCard
                                title="Volume"
                                subtitle="Lifted"
                                style={{ flex: 1, marginRight: 8 }}
                                icon={<Flame size={20} color="#FF9F0A" />}
                                onPress={() => router.push('/analytics')}
                            >
                                <Text style={styles.statValue}>{stats.volume}k <Text style={styles.statUnit}>kg</Text></Text>
                            </WidgetCard>
                            <WidgetCard
                                title="Time"
                                subtitle="Active"
                                style={{ flex: 1, marginLeft: 8 }}
                                icon={<Clock size={20} color="#0A84FF" />}
                            >
                                <Text style={styles.statValue}>{stats.hours} <Text style={styles.statUnit}>hrs</Text></Text>
                            </WidgetCard>
                        </View>

                        {/* Personal Progress Widget */}
                        <WidgetCard
                            title="My Progress"
                            subtitle="Track your journey"
                            icon={<LineChart size={20} color="#BF5AF2" />}
                            onPress={() => setProgressModalVisible(true)}
                        >
                            <View style={styles.progressPreview}>
                                <Text style={styles.progressText}>Current Weight: <Text style={{ color: Colors.dark.text, fontWeight: 'bold' }}>{bodyMetrics.length > 0 ? bodyMetrics[bodyMetrics.length - 1].weight : '--'} kg</Text></Text>
                                <View style={styles.photoPreviewRow}>
                                    {photos.slice(0, 3).map((p, i) => (
                                        <Image key={p.id} source={{ uri: p.uri }} style={[styles.miniPhoto, { marginLeft: i > 0 ? -10 : 0 }]} />
                                    ))}
                                    {photos.length === 0 && <Text style={styles.subtext}>No photos yet</Text>}
                                </View>
                            </View>
                        </WidgetCard>

                        <WidgetCard
                            title="Quick Start"
                            subtitle="Start your workout now"
                            onPress={() => router.push('/track')}
                            icon={<Play size={20} color={Colors.dark.primary} />}
                        >
                            <Text style={styles.subtext}>Suggested: {history.length > 0 ? 'Repeat Last Workout' : 'Full Body Workout'}</Text>
                        </WidgetCard>

                        <WidgetCard
                            title="Featured Exercise"
                            icon={<Flame size={20} color={Colors.dark.secondary} />}
                            onPress={() => router.push('/library')}
                        >
                            <View style={styles.featuredContainer}>
                                <View style={styles.featuredText}>
                                    <Text style={styles.exerciseName}>{featuredExercise.name}</Text>
                                    <Text style={styles.exerciseMuscle}>{featuredExercise.muscleGroup} • {featuredExercise.difficulty}</Text>
                                </View>
                            </View>
                        </WidgetCard>
                    </>
                )}



                {/* Recent Activity */}
                <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionTitle}>Recent</Text>
                    <TouchableOpacity onPress={() => router.push('/history')}>
                        <Text style={styles.seeAllText}>See All</Text>
                    </TouchableOpacity>
                </View>

                {history.length > 0 ? (
                    history.slice(0, 2).map(workout => (
                        <TouchableOpacity
                            key={workout.id}
                            style={styles.historyCard}
                            onPress={() => router.push(`/workout/${workout.id}`)}
                        >
                            <View style={styles.historyCardHeader}>
                                <Text style={styles.historyCardTitle}>{workout.name}</Text>
                                <Text style={styles.historyCardDate}>
                                    {new Date(workout.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                </Text>
                            </View>
                            <Text style={styles.historyCardMeta}>{workout.volume} • {workout.duration}</Text>
                        </TouchableOpacity>
                    ))
                ) : (
                    <View style={styles.emptyRecentBox}>
                        <Text style={styles.emptyRecentText}>No recent workouts</Text>
                    </View>
                )}

            </ScrollView>

            {/* Progress Modal */}
            <Modal visible={progressModalVisible} animationType="slide" presentationStyle="pageSheet">
                <View style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Personal Progress</Text>
                        <TouchableOpacity onPress={() => setProgressModalVisible(false)} style={styles.closeBtn}>
                            <X size={24} color={Colors.dark.text} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView contentContainerStyle={styles.modalBody}>
                        {/* 1. Body Weight Chart */}
                        <Text style={styles.sectionTitle}>Body Weight</Text>
                        <View style={styles.chartContainer}>
                            {weightData.length > 0 ? (
                                <SimpleLineChart data={weightData} labels={weightLabels} width={320} height={180} />
                            ) : (
                                <View style={{ height: 180, justifyContent: 'center', alignItems: 'center' }}>
                                    <Text style={{ color: Colors.dark.textSecondary }}>No weight data yet. Log your first entry!</Text>
                                </View>
                            )}
                        </View>

                        <View style={styles.inputRow}>
                            <TextInput
                                style={styles.weightInput}
                                placeholder="80.5"
                                placeholderTextColor={Colors.dark.textSecondary}
                                keyboardType="numeric"
                                value={newWeight}
                                onChangeText={setNewWeight}
                            />
                            <TouchableOpacity style={styles.addBtn} onPress={handleAddWeight}>
                                <Plus size={20} color={Colors.dark.background} />
                                <Text style={styles.addBtnText}>Log Weight</Text>
                            </TouchableOpacity>
                        </View>

                        {/* 2. Photos */}
                        <View style={styles.sectionHeaderRow}>
                            <View>
                                <Text style={styles.sectionTitle}>Progress Photos</Text>
                                <Text style={{ fontSize: 12, color: Colors.dark.textSecondary, marginBottom: 8 }}>Long press to delete</Text>
                            </View>
                            <TouchableOpacity onPress={pickImage}>
                                <Camera size={20} color={Colors.dark.primary} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photoScroll}>
                            {photos.length === 0 ? (
                                <View style={styles.emptyPhotoBox}>
                                    <ImageIcon size={32} color={Colors.dark.surfaceHighlight} />
                                    <Text style={styles.emptyPhotoText}>Tap camera to add</Text>
                                </View>
                            ) : (
                                photos.map(p => (
                                    <TouchableOpacity
                                        key={p.id}
                                        style={styles.photoCard}
                                        onLongPress={() => handleDeletePhoto(p.id)}
                                        delayLongPress={500}
                                    >
                                        <Image source={{ uri: p.uri }} style={styles.photo} />
                                        <Text style={styles.photoDate}>{p.date}</Text>
                                    </TouchableOpacity>
                                ))
                            )}
                        </ScrollView>

                        {/* 3. Advanced Analytics */}
                        <Text style={styles.sectionTitle}>Estimated 1RM</Text>
                        <View style={styles.statsGrid}>
                            <View style={styles.statBox}>
                                <Text style={styles.statBoxLabel}>Bench</Text>
                                <Text style={styles.statBoxValue}>{estimatedOneRepMax.bench}</Text>
                                <Text style={styles.statBoxUnit}>kg</Text>
                            </View>
                            <View style={styles.statBox}>
                                <Text style={styles.statBoxLabel}>Squat</Text>
                                <Text style={styles.statBoxValue}>{estimatedOneRepMax.squat}</Text>
                                <Text style={styles.statBoxUnit}>kg</Text>
                            </View>
                            <View style={styles.statBox}>
                                <Text style={styles.statBoxLabel}>Deadlift</Text>
                                <Text style={styles.statBoxValue}>{estimatedOneRepMax.deadlift}</Text>
                                <Text style={styles.statBoxUnit}>kg</Text>
                            </View>
                        </View>
                    </ScrollView>
                </View>
            </Modal>

        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.dark.background,
    },
    content: {
        padding: 20,
        paddingBottom: 100, // Space for tab bar
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    greeting: {
        fontSize: 16,
        color: Colors.dark.textSecondary,
        marginBottom: 4,
    },
    username: {
        fontSize: 32,
        fontWeight: '800',
        color: Colors.dark.text,
    },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Colors.dark.surfaceHighlight,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.dark.border,
    },
    avatarText: {
        color: Colors.dark.primary,
        fontSize: 20,
        fontWeight: 'bold',
    },
    row: {
        flexDirection: 'row',
        marginBottom: 0,
    },
    statValue: {
        fontSize: 28,
        fontWeight: 'bold',
        color: Colors.dark.text,
    },
    statUnit: {
        fontSize: 14,
        color: Colors.dark.textSecondary,
        fontWeight: 'normal',
    },
    subtext: {
        color: Colors.dark.textSecondary,
        fontSize: 15,
    },
    featuredContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    featuredText: {
        flex: 1,
    },
    exerciseName: {
        fontSize: 18,
        color: Colors.dark.text,
        fontWeight: '600',
        marginBottom: 4,
    },
    exerciseMuscle: {
        fontSize: 14,
        color: Colors.dark.textSecondary,
    },
    progressBarContainer: {
        height: 8,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 4,
        marginTop: 10,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: Colors.dark.primary,
        borderRadius: 4,
    },
    // New Styles for Progress Widget
    progressPreview: {
        marginTop: 8,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    progressText: {
        color: Colors.dark.textSecondary,
        fontSize: 14,
    },
    photoPreviewRow: {
        flexDirection: 'row',
    },
    miniPhoto: {
        width: 30,
        height: 30,
        borderRadius: 15,
        borderWidth: 1,
        borderColor: Colors.dark.surface,
        backgroundColor: Colors.dark.surfaceHighlight,
    },
    // Modal Styles
    modalContainer: {
        flex: 1,
        backgroundColor: Colors.dark.background,
        paddingTop: 20,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingBottom: 20,
        borderBottomWidth: 1,
        borderBottomColor: Colors.dark.surfaceHighlight,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.dark.text,
    },
    closeBtn: {
        padding: 4,
    },
    modalBody: {
        padding: 20,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.dark.text,
        marginBottom: 16,
        marginTop: 8,
    },
    chartContainer: {
        alignItems: 'center',
        marginVertical: 10,
        backgroundColor: Colors.dark.surface,
        borderRadius: 16,
        padding: 10,
    },
    inputRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 30,
    },
    weightInput: {
        flex: 1,
        backgroundColor: Colors.dark.surfaceHighlight,
        borderRadius: 12,
        paddingHorizontal: 16,
        color: Colors.dark.text,
        fontSize: 16,
        height: 50,
    },
    addBtn: {
        backgroundColor: Colors.dark.primary,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        borderRadius: 12,
        gap: 8,
    },
    addBtnText: {
        color: Colors.dark.background,
        fontWeight: 'bold',
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    photoScroll: {
        marginBottom: 30,
    },
    photoCard: {
        marginRight: 12,
        alignItems: 'center',
    },
    photo: {
        width: 100,
        height: 140,
        borderRadius: 12,
        backgroundColor: Colors.dark.surfaceHighlight,
        marginBottom: 4,
    },
    photoDate: {
        fontSize: 12,
        color: Colors.dark.textSecondary,
    },
    emptyPhotoBox: {
        width: 100,
        height: 140,
        borderRadius: 12,
        backgroundColor: Colors.dark.surfaceHighlight,
        alignItems: 'center',
        justifyContent: 'center',
        borderStyle: 'dashed',
        borderWidth: 1,
        borderColor: Colors.dark.textSecondary,
    },
    emptyPhotoText: {
        fontSize: 12,
        color: Colors.dark.textSecondary,
        marginTop: 8,
        textAlign: 'center',
        paddingHorizontal: 4,
    },
    statsGrid: {
        flexDirection: 'row',
        gap: 12,
    },
    statBox: {
        flex: 1,
        backgroundColor: Colors.dark.surface,
        padding: 16,
        borderRadius: 16,
        alignItems: 'center',
    },
    statBoxLabel: {
        color: Colors.dark.textSecondary,
        fontSize: 12,
        marginBottom: 4,
        textTransform: 'uppercase',
    },
    statBoxValue: {
        color: Colors.dark.text,
        fontSize: 24,
        fontWeight: '800',
    },
    statBoxUnit: {
        color: Colors.dark.primary,
        fontSize: 12,
        fontWeight: 'bold',
    },
    // Profile Modal Styles
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    profileModalContent: {
        width: '85%',
        backgroundColor: Colors.dark.surface,
        borderRadius: 24,
        padding: 24,
    },
    inputLabel: {
        fontSize: 14,
        color: Colors.dark.textSecondary,
        marginBottom: 8,
        fontWeight: '600',
    },
    profileInput: {
        backgroundColor: Colors.dark.surfaceHighlight,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        color: Colors.dark.text,
        fontSize: 16,
        width: '100%',
    },
    goalBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Colors.dark.surfaceHighlight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    goalBtnText: {
        fontSize: 24,
        color: Colors.dark.primary,
        fontWeight: 'bold',
    },
    goalValue: {
        fontSize: 32,
        fontWeight: 'bold',
        color: Colors.dark.text,
        minWidth: 40,
        textAlign: 'center',
    },
    saveProfileBtn: {
        backgroundColor: Colors.dark.primary,
        paddingVertical: 14,
        borderRadius: 16,
        alignItems: 'center',
        marginTop: 30,
    },
    saveProfileText: {
        color: Colors.dark.background,
        fontSize: 16,
        fontWeight: 'bold',
    },
    // Recent Activity Styles
    seeAllText: {
        color: Colors.dark.primary,
        fontSize: 14,
        fontWeight: '600',
    },
    historyCard: {
        backgroundColor: Colors.dark.surface,
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
    },
    historyCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    historyCardTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.dark.text,
    },
    historyCardDate: {
        fontSize: 12,
        color: Colors.dark.textSecondary,
    },
    historyCardMeta: {
        fontSize: 14,
        color: Colors.dark.textSecondary,
        fontWeight: '500',
    },
    emptyRecentBox: {
        alignItems: 'center',
        padding: 20,
        backgroundColor: 'rgba(255,255,255,0.02)',
        borderRadius: 12,
    },
    emptyRecentText: {
        color: Colors.dark.textSecondary,
        fontStyle: 'italic',
    },
    // Zero State Styles
    zeroStateContainer: {
        marginBottom: 24,
    },
    zeroStateCard: {
        backgroundColor: Colors.dark.primary,
        borderRadius: 24,
        padding: 24,
        alignItems: 'center',
        marginBottom: 24,
        shadowColor: Colors.dark.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    zeroStateIconBg: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: 'rgba(13, 13, 13, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    zeroStateTitle: {
        fontSize: 24,
        fontWeight: '900',
        color: Colors.dark.background,
        marginBottom: 8,
        textAlign: 'center',
    },
    zeroStateSubtitle: {
        fontSize: 16,
        color: Colors.dark.background,
        textAlign: 'center',
        marginBottom: 24,
        lineHeight: 22,
        opacity: 0.8,
    },
    zeroStateButton: {
        backgroundColor: Colors.dark.background,
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 12,
    },
    zeroStateButtonText: {
        color: Colors.dark.primary,
        fontSize: 16,
        fontWeight: 'bold',
    },
});
