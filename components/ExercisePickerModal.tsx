import { Colors } from '@/constants/Colors';
import { Exercise } from '@/constants/Exercises';
import { BlurView } from 'expo-blur';
import { X } from 'lucide-react-native';
import { FlatList, Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import AddExerciseModal from './AddExerciseModal';

interface ExercisePickerModalProps {
    visible: boolean;
    onClose: () => void;
    onSelect: (exerciseName: string) => void;
    exercises: Exercise[];
    onExerciseAdded?: () => void;
}

export function ExercisePickerModal({ visible, onClose, onSelect, exercises, onExerciseAdded }: ExercisePickerModalProps) {
    const [isAddModalVisible, setIsAddModalVisible] = useState(false);
    // Search State
    const [searchQuery, setSearchQuery] = useState('');

    // Filtered Exercises
    const filteredExercises = exercises.filter(ex =>
        ex.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ex.muscleGroup.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <Modal visible={visible} transparent animationType="slide">
            <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill}>
                <View style={styles.modalContainer}>
                    <View style={styles.content}>
                        <View style={styles.header}>
                            <Text style={styles.title}>Select Exercise</Text>
                            <View style={{ flexDirection: 'row', gap: 16 }}>
                                <TouchableOpacity onPress={() => setIsAddModalVisible(true)} style={styles.iconBtn}>
                                    <Plus size={24} color={Colors.dark.primary} />
                                </TouchableOpacity>
                                <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
                                    <X size={24} color={Colors.dark.text} />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Search Bar */}
                        <View style={styles.searchContainer}>
                            <TextInput
                                style={styles.searchInput}
                                placeholder="Search..."
                                placeholderTextColor={Colors.dark.textSecondary}
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                                autoCorrect={false}
                            />
                        </View>

                        <FlatList
                            data={filteredExercises}
                            keyExtractor={(item) => item.id}
                            keyboardShouldPersistTaps="handled"
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={styles.item}
                                    onPress={() => {
                                        onSelect(item.name);
                                        setSearchQuery(''); // Reset search
                                        onClose();
                                    }}
                                >
                                    <View>
                                        <Text style={styles.itemText}>{item.name}</Text>
                                        <Text style={styles.itemSubtext}>{item.muscleGroup}</Text>
                                    </View>
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </View>
            </BlurView>

            <AddExerciseModal
                visible={isAddModalVisible}
                onClose={() => setIsAddModalVisible(false)}
                onExerciseAdded={() => onExerciseAdded && onExerciseAdded()}
            />
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    content: {
        backgroundColor: Colors.dark.surface,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 20,
        height: '80%', // Increased height
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.5,
        shadowRadius: 10,
        elevation: 5,
    },
    searchContainer: {
        marginBottom: 10,
        backgroundColor: Colors.dark.surfaceHighlight,
        borderRadius: 12,
        paddingHorizontal: 12,
        height: 44,
        justifyContent: 'center',
    },
    searchInput: {
        color: Colors.dark.text,
        fontSize: 16,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: Colors.dark.text,
    },
    closeBtn: {
        padding: 4,
    },
    item: {
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: Colors.dark.border,
    },
    itemText: {
        fontSize: 16,
        color: Colors.dark.text,
        fontWeight: '500',
    },
    itemSubtext: {
        fontSize: 12,
        color: Colors.dark.textSecondary,
        marginTop: 2,
    },
    iconBtn: {
        padding: 4,
    },
});
