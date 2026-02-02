import { Colors } from '@/constants/Colors';
import { CompletedWorkout, useWorkout } from '@/context/WorkoutContext';
import { useRouter } from 'expo-router';
import { ArrowUpRight, Calendar as CalendarIcon, Clock, Dumbbell, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Calendar, DateData } from 'react-native-calendars';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HistoryScreen() {
    const router = useRouter();
    const { history, loadHistory, loadMoreHistory, hasMoreHistory, getWorkoutDates, getWorkoutsByDate, removeWorkout } = useWorkout();
    const [refreshing, setRefreshing] = useState(false);

    // Calendar State
    const [showCalendar, setShowCalendar] = useState(false);
    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const [markedDates, setMarkedDates] = useState<any>({});
    const [filteredWorkouts, setFilteredWorkouts] = useState<CompletedWorkout[] | null>(null);
    const [isLoadingFilter, setIsLoadingFilter] = useState(false);

    // Initial Load checks
    useEffect(() => {
        loadHistory();
        loadCalendarDots();
    }, []);

    const loadCalendarDots = useCallback(async () => {
        const dates = await getWorkoutDates();
        const marks: any = {};
        dates.forEach(date => {
            marks[date] = { marked: true, dotColor: Colors.dark.primary };
        });
        setMarkedDates(marks);
    }, [getWorkoutDates]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        if (selectedDate) {
            // If filtering, we refresh everything to ensure consistency
            await loadHistory();
            await loadCalendarDots();
        } else {
            await loadHistory();
            await loadCalendarDots();
        }
        setRefreshing(false);
    }, [selectedDate, loadHistory, loadCalendarDots]);

    const handleLoadMore = () => {
        if (!selectedDate && !filteredWorkouts) {
            loadMoreHistory();
        }
    };

    const handleDayPress = async (day: DateData) => {
        setSelectedDate(day.dateString);
        setIsLoadingFilter(true);
        try {
            const data = await getWorkoutsByDate(day.dateString);
            setFilteredWorkouts(data);

            // Update marks to show selection
            const newMarks = { ...markedDates };
            newMarks[day.dateString] = {
                ...(newMarks[day.dateString] || {}),
                selected: true,
                selectedColor: Colors.dark.primary
            };
            // Ideally we should reset previous selection visually in markedDates too if needed, 
            // but Calendar usually handles single-day selection visual if we don't override strongly.
            // For now, let's just mark the clicked day.
            // To clear previous selection color, we'd need to track 'lastSelected' or iterate.
            // Let's rely on default 'selected' prop behavior for now if possible, or just strict override.
        } catch (e) {
            console.error(e);
        } finally {
            setIsLoadingFilter(false);
        }
    };

    const clearFilter = () => {
        setSelectedDate(null);
        setFilteredWorkouts(null);
        setShowCalendar(false);
        loadCalendarDots();
    };

    const displayedData = selectedDate ? (filteredWorkouts || []) : history;

    const renderItem = ({ item }: { item: CompletedWorkout }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() => router.push(`/workout/${item.id}`)}
            onLongPress={() => {
                Alert.alert(
                    "Delete Workout?",
                    "This cannot be undone.",
                    [
                        { text: "Cancel", style: "cancel" },
                        {
                            text: "Delete",
                            style: "destructive",
                            onPress: () => removeWorkout(item.id)
                        }
                    ]
                );
            }}
        >
            <View style={styles.cardHeader}>
                <View>
                    <Text style={styles.workoutName}>{item.name}</Text>
                    <Text style={styles.workoutDate}>
                        {new Date(item.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                    </Text>
                </View>
                <ArrowUpRight size={20} color={Colors.dark.textSecondary} />
            </View>

            <View style={styles.statsRow}>
                <View style={styles.stat}>
                    <Dumbbell size={14} color={Colors.dark.primary} />
                    <Text style={styles.statText}>{item.volume}</Text>
                </View>
                <View style={styles.stat}>
                    <Clock size={14} color={Colors.dark.secondary} />
                    <Text style={styles.statText}>{item.duration}</Text>
                </View>
                {item.prCount > 0 && (
                    <View style={[styles.stat, styles.prBadge]}>
                        <Text style={styles.prText}>{item.prCount} PRs</Text>
                    </View>
                )}
            </View>
        </TouchableOpacity>
    );

    const ListHeader = () => (
        <View style={styles.headerContainer}>
            <View style={styles.headerRow}>
                <Text style={styles.headerTitle}>History</Text>
                <TouchableOpacity
                    style={[styles.filterBtn, showCalendar && styles.filterBtnActive]}
                    onPress={() => setShowCalendar(!showCalendar)}
                >
                    <CalendarIcon size={20} color={showCalendar ? Colors.dark.background : Colors.dark.text} />
                </TouchableOpacity>
            </View>
            <Text style={styles.subtitle}>Tip: Long press to delete a workout</Text>

            {selectedDate && (
                <View style={styles.activeFilterRow}>
                    <Text style={styles.filterText}>Showing: {selectedDate}</Text>
                    <TouchableOpacity onPress={clearFilter} style={styles.clearBtn}>
                        <X size={16} color={Colors.dark.text} />
                        <Text style={styles.clearText}>Clear</Text>
                    </TouchableOpacity>
                </View>
            )}

            {showCalendar && (
                <View style={styles.calendarWrapper}>
                    <Calendar
                        onDayPress={handleDayPress}
                        markedDates={{
                            ...markedDates,
                            [selectedDate || '']: { ...markedDates[selectedDate || ''], selected: true, selectedColor: Colors.dark.primary }
                        }}
                        theme={{
                            backgroundColor: Colors.dark.surface,
                            calendarBackground: Colors.dark.surface,
                            textSectionTitleColor: Colors.dark.textSecondary,
                            selectedDayBackgroundColor: Colors.dark.primary,
                            selectedDayTextColor: Colors.dark.background,
                            todayTextColor: Colors.dark.primary,
                            dayTextColor: Colors.dark.text,
                            textDisabledColor: '#444',
                            dotColor: Colors.dark.primary,
                            selectedDotColor: Colors.dark.background,
                            arrowColor: Colors.dark.primary,
                            monthTextColor: Colors.dark.text,
                            indicatorColor: Colors.dark.primary,
                        }}
                        style={styles.calendar}
                    />
                </View>
            )}

            {/* Stats Summary */}
            {!selectedDate && (
                <View style={styles.summaryRow}>
                    <Text style={styles.summaryText}>Total Workouts</Text>
                    <Text style={styles.summaryValue}>{history.length}</Text>
                </View>
            )}
        </View>
    );

    const Footer = () => {
        if (isLoadingFilter) return <ActivityIndicator color={Colors.dark.primary} style={{ padding: 20 }} />;
        if (!selectedDate && hasMoreHistory) {
            return (
                <View style={{ padding: 20 }}>
                    <ActivityIndicator color={Colors.dark.textSecondary} />
                </View>
            );
        }
        return <View style={{ height: 20 }} />;
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <FlatList
                data={displayedData}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                ListHeaderComponent={ListHeader}
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyText}>No workouts found.</Text>
                    </View>
                }
                ListFooterComponent={Footer}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.5}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={Colors.dark.primary}
                        colors={[Colors.dark.primary]}
                    />
                }
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.dark.background,
    },
    content: {
        paddingBottom: 20,
    },
    headerContainer: {
        padding: 20,
        paddingBottom: 10,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    headerTitle: {
        fontSize: 32,
        fontWeight: 'bold',
        color: Colors.dark.text,
    },
    subtitle: {
        fontSize: 14,
        color: Colors.dark.textSecondary,
        marginBottom: 16,
        marginTop: -8,
    },
    filterBtn: {
        padding: 10,
        backgroundColor: Colors.dark.surfaceHighlight,
        borderRadius: 12,
    },
    filterBtnActive: {
        backgroundColor: Colors.dark.primary,
    },
    calendarWrapper: {
        marginBottom: 20,
        borderRadius: 16,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: Colors.dark.surfaceHighlight,
    },
    calendar: {
        borderRadius: 16,
    },
    activeFilterRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'rgba(208, 253, 62, 0.1)',
        padding: 12,
        borderRadius: 12,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(208, 253, 62, 0.2)',
    },
    filterText: {
        color: Colors.dark.primary,
        fontWeight: '600',
    },
    clearBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        padding: 4,
    },
    clearText: {
        color: Colors.dark.text,
        fontSize: 12,
        fontWeight: '600',
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
        paddingHorizontal: 4,
    },
    summaryText: {
        color: Colors.dark.textSecondary,
        fontSize: 14,
    },
    summaryValue: {
        color: Colors.dark.text,
        fontSize: 18,
        fontWeight: 'bold',
    },
    card: {
        backgroundColor: Colors.dark.surface,
        marginHorizontal: 20,
        marginBottom: 12,
        borderRadius: 16,
        padding: 16,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    workoutName: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.dark.text,
        marginBottom: 4,
    },
    workoutDate: {
        fontSize: 14,
        color: Colors.dark.textSecondary,
    },
    statsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    stat: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    statText: {
        color: Colors.dark.textSecondary,
        fontSize: 14,
        fontWeight: '500',
    },
    prBadge: {
        backgroundColor: 'rgba(255, 214, 10, 0.1)',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 8,
    },
    prText: {
        color: '#FFD60A',
        fontSize: 12,
        fontWeight: '700',
    },
    emptyState: {
        padding: 40,
        alignItems: 'center',
    },
    emptyText: {
        color: Colors.dark.textSecondary,
        fontStyle: 'italic',
    }
});
