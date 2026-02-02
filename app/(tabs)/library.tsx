import { Colors } from '@/constants/Colors';
import { Exercise } from '@/constants/Exercises';
import { useWorkout } from '@/context/WorkoutContext';
import { BlurView } from 'expo-blur';
import { Award, Filter, Info, Plus, Search, Trash2, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Alert, FlatList, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const CATEGORIES = ['All', 'Chest', 'Back', 'Legs', 'Arms', 'Shoulders'];

export default function LibraryScreen() {
    const { exercises, addExercise, removeExercise } = useWorkout();
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);

    // New Exercise State
    const [addModalVisible, setAddModalVisible] = useState(false);
    const [newName, setNewName] = useState('');
    const [newMuscle, setNewMuscle] = useState('Chest');
    const [newEquipment, setNewEquipment] = useState('Barbell');
    const [newBenefits, setNewBenefits] = useState('');
    const [newInstructions, setNewInstructions] = useState('');

    const handleAddExercise = async () => {
        if (!newName.trim()) {
            Alert.alert("Required", "Please enter an exercise name.");
            return;
        }
        try {
            await addExercise(newName, newMuscle, newEquipment, newBenefits, newInstructions);
            Alert.alert("Success", "Exercise added to library.");
            setAddModalVisible(false);
            // Reset form
            setNewName('');
            setNewBenefits('');
            setNewInstructions('');
        } catch (e) {
            Alert.alert("Error", "Failed to add exercise.");
        }
    };

    const handleDeleteExercise = (exercise: Exercise) => {
        Alert.alert(
            "Delete Exercise",
            "Are you sure you want to delete this custom exercise?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        await removeExercise(exercise.id);
                        setSelectedExercise(null);
                    }
                }
            ]
        );
    };

    const filteredExercises = useMemo(() => {
        return exercises.filter(ex => {
            const matchesSearch = ex.name.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesCategory = selectedCategory === 'All' || ex.muscleGroup === selectedCategory;
            return matchesSearch && matchesCategory;
        });
    }, [searchQuery, selectedCategory, exercises]);

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <Text style={styles.title}>Library</Text>
                <TouchableOpacity style={styles.addBtn} onPress={() => setAddModalVisible(true)}>
                    <Plus size={24} color={Colors.dark.primary} />
                </TouchableOpacity>
            </View>

            <View style={styles.searchContainer}>
                <View style={styles.searchBar}>
                    <Search size={20} color={Colors.dark.textSecondary} style={{ marginRight: 8 }} />
                    <TextInput
                        placeholder="Search exercises..."
                        placeholderTextColor={Colors.dark.textSecondary}
                        style={styles.input}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                </View>
                {/* Future: Advanced Filter Modal */}
                <TouchableOpacity style={styles.filterBtn}>
                    <Filter size={20} color={Colors.dark.text} />
                </TouchableOpacity>
            </View>

            <View style={{ height: 50 }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryContainer}>
                    {CATEGORIES.map((cat, index) => (
                        <TouchableOpacity
                            key={cat}
                            style={[styles.chip, selectedCategory === cat && styles.activeChip]}
                            onPress={() => setSelectedCategory(cat)}
                        >
                            <Text style={[styles.chipText, selectedCategory === cat && styles.activeChipText]}>{cat}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            <FlatList
                data={filteredExercises}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.list}
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyText}>No exercises found.</Text>
                    </View>
                }
                renderItem={({ item }) => (
                    <TouchableOpacity style={styles.exerciseCard} onPress={() => setSelectedExercise(item)}>
                        <View style={styles.exerciseImagePlaceholder}>
                            <Text style={styles.placeholderText}>{item.name.charAt(0)}</Text>
                        </View>
                        <View style={styles.cardContent}>
                            <Text style={styles.cardTitle}>{item.name}</Text>
                            <Text style={styles.cardSubtitle}>{item.muscleGroup} • {item.difficulty}</Text>
                        </View>
                    </TouchableOpacity>
                )}
            />

            {/* Details Modal */}
            <Modal visible={!!selectedExercise} transparent animationType="slide">
                <BlurView intensity={30} tint="dark" style={styles.modalOverlay}>
                    {selectedExercise && (
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>{selectedExercise.name}</Text>
                                <View style={{ flexDirection: 'row', gap: 10 }}>
                                    {selectedExercise.isCustom && (
                                        <TouchableOpacity onPress={() => handleDeleteExercise(selectedExercise)} style={[styles.closeBtn, { backgroundColor: 'rgba(255, 59, 48, 0.1)' }]}>
                                            <Trash2 size={24} color="#FF3B30" />
                                        </TouchableOpacity>
                                    )}
                                    <TouchableOpacity onPress={() => setSelectedExercise(null)} style={styles.closeBtn}>
                                        <X size={24} color={Colors.dark.text} />
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <ScrollView style={styles.modalBody}>
                                <View style={styles.tagRow}>
                                    <View style={styles.tag}>
                                        <Text style={styles.tagText}>{selectedExercise.muscleGroup}</Text>
                                    </View>
                                    <View style={styles.tag}>
                                        <Text style={styles.tagText}>{selectedExercise.equipment}</Text>
                                    </View>
                                    <View style={[styles.tag, styles.difficultyTag]}>
                                        <Text style={[styles.tagText, { color: Colors.dark.background }]}>{selectedExercise.difficulty}</Text>
                                    </View>
                                </View>

                                <View style={styles.section}>
                                    <View style={styles.sectionHeader}>
                                        <Award size={18} color={Colors.dark.primary} />
                                        <Text style={styles.sectionTitle}>Benefits</Text>
                                    </View>
                                    <Text style={styles.sectionText}>{selectedExercise.benefits}</Text>
                                </View>

                                <View style={styles.section}>
                                    <View style={styles.sectionHeader}>
                                        <Info size={18} color={Colors.dark.primary} />
                                        <Text style={styles.sectionTitle}>Instructions</Text>
                                    </View>
                                    <Text style={styles.sectionText}>{selectedExercise.description}</Text>
                                </View>
                            </ScrollView>

                            <TouchableOpacity
                                style={styles.primaryBtn}
                                onPress={() => setSelectedExercise(null)}
                            >
                                <Text style={styles.primaryBtnText}>Close</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </BlurView>
            </Modal>
            {/* Add Exercise Modal */}
            <Modal visible={addModalVisible} animationType="slide" presentationStyle="pageSheet">
                <View style={[styles.modalContent, { height: '100%', paddingTop: 50, borderTopLeftRadius: 0, borderTopRightRadius: 0 }]}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>New Exercise</Text>
                        <TouchableOpacity onPress={() => setAddModalVisible(false)} style={styles.closeBtn}>
                            <X size={24} color={Colors.dark.text} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.modalBody} contentContainerStyle={{ paddingBottom: 50 }}>
                        <Text style={styles.label}>Name *</Text>
                        <TextInput
                            style={styles.inputField}
                            placeholder="e.g. Bulgarian Split Squat"
                            placeholderTextColor={Colors.dark.textSecondary}
                            value={newName}
                            onChangeText={setNewName}
                        />

                        <Text style={styles.label}>Muscle Group</Text>
                        <View style={styles.chipRow}>
                            {['Chest', 'Back', 'Legs', 'Arms', 'Shoulders', 'Core'].map(m => (
                                <TouchableOpacity
                                    key={m}
                                    style={[styles.chip, newMuscle === m && styles.activeChip]}
                                    onPress={() => setNewMuscle(m)}
                                >
                                    <Text style={[styles.chipText, newMuscle === m && styles.activeChipText]}>{m}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <Text style={styles.label}>Equipment</Text>
                        <View style={styles.chipRow}>
                            {['Barbell', 'Dumbbell', 'Machine', 'Bodyweight', 'Cable'].map(e => (
                                <TouchableOpacity
                                    key={e}
                                    style={[styles.chip, newEquipment === e && styles.activeChip]}
                                    onPress={() => setNewEquipment(e)}
                                >
                                    <Text style={[styles.chipText, newEquipment === e && styles.activeChipText]}>{e}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <Text style={styles.label}>Benefits (Optional)</Text>
                        <TextInput
                            style={[styles.inputField, styles.textArea]}
                            placeholder="Targets quads and glutes..."
                            placeholderTextColor={Colors.dark.textSecondary}
                            value={newBenefits}
                            onChangeText={setNewBenefits}
                            multiline
                        />

                        <Text style={styles.label}>Instructions (Optional)</Text>
                        <TextInput
                            style={[styles.inputField, styles.textArea]}
                            placeholder="Stand with one foot behind you..."
                            placeholderTextColor={Colors.dark.textSecondary}
                            value={newInstructions}
                            onChangeText={setNewInstructions}
                            multiline
                        />

                        <TouchableOpacity style={styles.primaryBtn} onPress={handleAddExercise}>
                            <Text style={styles.primaryBtnText}>Save Exercise</Text>
                        </TouchableOpacity>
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
    header: {
        paddingHorizontal: 20,
        paddingTop: 10,
        marginBottom: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    addBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(208, 253, 62, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        fontSize: 32,
        fontWeight: '800',
        color: Colors.dark.text,
    },
    searchContainer: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        marginBottom: 16,
        gap: 10,
    },
    searchBar: {
        flex: 1,
        flexDirection: 'row',
        backgroundColor: Colors.dark.surfaceHighlight,
        borderRadius: 12,
        paddingHorizontal: 12,
        alignItems: 'center',
        height: 44,
    },
    input: {
        flex: 1,
        color: Colors.dark.text,
        fontSize: 16,
    },
    filterBtn: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: Colors.dark.surfaceHighlight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    categoryContainer: {
        paddingHorizontal: 20,
        gap: 8,
    },
    chip: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: Colors.dark.surfaceHighlight,
        height: 36,
        justifyContent: 'center',
    },
    activeChip: {
        backgroundColor: Colors.dark.primary,
    },
    chipText: {
        color: Colors.dark.textSecondary,
        fontWeight: '600',
        fontSize: 14,
    },
    activeChipText: {
        color: Colors.dark.background,
    },
    list: {
        padding: 20,
        paddingBottom: 100,
    },
    exerciseCard: {
        flexDirection: 'row',
        backgroundColor: Colors.dark.surface,
        borderRadius: 16,
        padding: 12,
        marginBottom: 12,
        alignItems: 'center',
    },
    exerciseImagePlaceholder: {
        width: 50,
        height: 50,
        borderRadius: 10,
        backgroundColor: Colors.dark.surfaceHighlight,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
    },
    placeholderText: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.dark.textSecondary,
    },
    cardContent: {
        flex: 1,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.dark.text,
        marginBottom: 4,
    },
    cardSubtitle: {
        fontSize: 14,
        color: Colors.dark.textSecondary,
    },
    emptyState: {
        alignItems: 'center',
        marginTop: 40,
    },
    emptyText: {
        color: Colors.dark.textSecondary,
        fontSize: 16,
    },
    // Modal
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.dark.surface,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        height: '80%',
        padding: 24,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    modalTitle: {
        fontSize: 24,
        fontWeight: '800',
        color: Colors.dark.text,
        flex: 1,
    },
    closeBtn: {
        padding: 8,
        backgroundColor: Colors.dark.surfaceHighlight,
        borderRadius: 20,
    },
    modalBody: {
        flex: 1,
    },
    tagRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 24,
    },
    tag: {
        backgroundColor: Colors.dark.surfaceHighlight,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
    },
    difficultyTag: {
        backgroundColor: Colors.dark.primary,
    },
    tagText: {
        color: Colors.dark.text,
        fontSize: 12,
        fontWeight: '600',
    },
    section: {
        marginBottom: 24,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
        gap: 8,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.dark.text,
    },
    sectionText: {
        color: Colors.dark.textSecondary,
        fontSize: 15,
        lineHeight: 22,
    },
    primaryBtn: {
        backgroundColor: Colors.dark.primary,
        paddingVertical: 16,
        borderRadius: 16,
        alignItems: 'center',
        marginTop: 16,
    },
    primaryBtnText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.dark.background,
    },
    // Form Styles
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.dark.text,
        marginBottom: 8,
        marginTop: 16,
    },
    inputField: {
        backgroundColor: Colors.dark.surfaceHighlight,
        borderRadius: 12,
        padding: 12,
        color: Colors.dark.text,
        fontSize: 16,
    },
    textArea: {
        height: 100,
        textAlignVertical: 'top',
    },
    chipRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    }
});
