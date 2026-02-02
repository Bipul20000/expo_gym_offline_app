import { SimpleLineChart } from '@/components/SimpleLineChart';
import { Colors } from '@/constants/Colors';
import { useWorkout } from '@/context/WorkoutContext';
import { useRouter } from 'expo-router';
import { ArrowLeft, TrendingUp } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AnalyticsScreen() {
    const router = useRouter();
    const { history } = useWorkout();
    const [selectedMetric, setSelectedMetric] = useState<'volume' | 'frequency'>('volume');

    // 1. Calculate Weekly Volume
    const weeklyStats = useMemo(() => {
        if (history.length === 0) return { labels: [], data: [] };

        // Sort by Date
        const sortedHistory = [...history].sort((a, b) => {
            const dateA = new Date(a.date).getTime() || 0;
            const dateB = new Date(b.date).getTime() || 0;
            return dateA - dateB;
        });

        // Take last 7 workouts
        const recentWorkouts = sortedHistory.slice(-7);

        return {
            labels: recentWorkouts.map(w => {
                const d = new Date(w.date);
                if (isNaN(d.getTime())) {
                    // Fallback for old data or bad format
                    return "?";
                }
                return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
            }),
            data: recentWorkouts.map(w => parseInt(w.volume.replace(/\D/g, '')) || 0)
        };
    }, [history]);

    // 2. Identify Strongest Lifts (Mock for now, easy to implement real if we scan exercises)
    // Real implementation: Scan all history exercises, find max(kg) for name='Bench Press' etc.
    const maxLifts = useMemo(() => {
        const bests: Record<string, number> = {};

        history.forEach(workout => {
            workout.exercises.forEach(ex => {
                const maxSet = ex.sets.reduce((max, set) => Math.max(max, parseFloat(set.kg) || 0), 0);
                if (!bests[ex.name] || maxSet > bests[ex.name]) {
                    bests[ex.name] = maxSet;
                }
            });
        });

        // Sort by weight desc, take top 3
        return Object.entries(bests)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 5);
    }, [history]);

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <ArrowLeft size={24} color={Colors.dark.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Analytics</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>

                {/* Main Chart Section */}
                <View style={styles.chartCard}>
                    <View style={styles.chartHeader}>
                        <Text style={styles.chartTitle}>Workout Volume</Text>
                        <TrendingUp size={20} color={Colors.dark.primary} />
                    </View>
                    <Text style={styles.chartSubtitle}>Volume per session (kg)</Text>

                    <View style={styles.chartContainer}>
                        {weeklyStats.data.length > 1 ? (
                            <SimpleLineChart
                                data={weeklyStats.data}
                                labels={weeklyStats.labels}
                                width={Dimensions.get('window').width - 60}
                                height={200}
                            />
                        ) : (
                            <View style={styles.emptyChart}>
                                <Text style={styles.emptyText}>Need more data to chart.</Text>
                            </View>
                        )}
                    </View>
                </View>

                {/* PRs Section */}
                <Text style={styles.sectionTitle}>Calculated 1RMs</Text>
                <View style={styles.prGrid}>
                    {maxLifts.length > 0 ? maxLifts.map(([name, weight]) => (
                        <View key={name} style={styles.prCard}>
                            <Text style={styles.prName} numberOfLines={1}>{name}</Text>
                            <Text style={styles.prWeight}>{weight} <Text style={styles.unit}>kg</Text></Text>
                        </View>
                    )) : (
                        <View style={styles.emptyBox}>
                            <Text style={styles.emptyText}>Log workouts to see PRs</Text>
                        </View>
                    )}
                </View>

                {/* Insight Card */}
                <View style={styles.insightCard}>
                    <Text style={styles.insightTitle}>💡 Insight</Text>
                    <Text style={styles.insightText}>
                        You&apos;re in the top 10% of users... just kidding. But keep pushing!
                        Consistency is key.
                    </Text>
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
    content: {
        padding: 20,
        paddingBottom: 50,
    },
    chartCard: {
        backgroundColor: Colors.dark.surface,
        borderRadius: 20,
        padding: 20,
        marginBottom: 30,
    },
    chartHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    chartTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.dark.text,
    },
    chartSubtitle: {
        fontSize: 14,
        color: Colors.dark.textSecondary,
        marginBottom: 20,
    },
    chartContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 150,
    },
    emptyChart: {
        height: 150,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyText: {
        color: Colors.dark.textSecondary,
        fontStyle: 'italic',
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.dark.text,
        marginBottom: 16,
    },
    prGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 30,
    },
    prCard: {
        flexGrow: 1,
        minWidth: '45%',
        backgroundColor: Colors.dark.surfaceHighlight,
        padding: 16,
        borderRadius: 16,
    },
    prName: {
        fontSize: 14,
        color: Colors.dark.textSecondary,
        marginBottom: 8,
    },
    prWeight: {
        fontSize: 24,
        fontWeight: '800',
        color: Colors.dark.primary,
    },
    unit: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.dark.textSecondary,
    },
    emptyBox: {
        width: '100%',
        padding: 20,
        alignItems: 'center',
        backgroundColor: Colors.dark.surface,
        borderRadius: 12,
    },
    insightCard: {
        backgroundColor: 'rgba(208, 253, 62, 0.1)',
        padding: 20,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(208, 253, 62, 0.2)',
    },
    insightTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.dark.primary,
        marginBottom: 8,
    },
    insightText: {
        fontSize: 14,
        color: Colors.dark.text,
        lineHeight: 20,
    }
});
