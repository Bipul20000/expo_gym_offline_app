import { Colors } from '@/constants/Colors';
import { addCustomExercise } from '@/services/db';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

interface AddExerciseModalProps {
    visible: boolean;
    onClose: () => void;
    onExerciseAdded: () => void;
}

export default function AddExerciseModal({ visible, onClose, onExerciseAdded }: AddExerciseModalProps) {
    const [name, setName] = useState('');
    const [muscleGroup, setMuscleGroup] = useState('');
    const [equipment, setEquipment] = useState('');

    const handleSave = async () => {
        if (!name) return;
        try {
            await addCustomExercise(name, muscleGroup || 'Other', equipment || 'None');
            setName('');
            setMuscleGroup('');
            setEquipment('');
            onExerciseAdded();
            onClose();
        } catch (e) {
            console.error("Failed to add exercise", e);
        }
    };

    return (
        <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.container}
            >
                <View style={styles.header}>
                    <Text style={styles.title}>New Exercise</Text>
                    <TouchableOpacity onPress={onClose}>
                        <Text style={styles.closeText}>Cancel</Text>
                    </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.form}>
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Name</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="e.g. Bulgarian Split Squat"
                            placeholderTextColor={Colors.dark.textSecondary}
                            value={name}
                            onChangeText={setName}
                            autoFocus
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Muscle Group</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="e.g. Legs, Chest"
                            placeholderTextColor={Colors.dark.textSecondary}
                            value={muscleGroup}
                            onChangeText={setMuscleGroup}
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Equipment</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="e.g. Dumbbell, Machine"
                            placeholderTextColor={Colors.dark.textSecondary}
                            value={equipment}
                            onChangeText={setEquipment}
                        />
                    </View>

                    <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                        <Text style={styles.saveText}>Create Exercise</Text>
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.dark.surface,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: Colors.dark.surfaceHighlight,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.dark.text,
    },
    closeText: {
        color: Colors.dark.primary,
        fontSize: 16,
    },
    form: {
        padding: 24,
        gap: 24,
    },
    inputGroup: {
        gap: 8,
    },
    label: {
        color: Colors.dark.textSecondary,
        fontSize: 14,
        fontWeight: '600',
    },
    input: {
        backgroundColor: Colors.dark.background,
        padding: 16,
        borderRadius: 12,
        color: Colors.dark.text,
        fontSize: 16,
    },
    saveBtn: {
        backgroundColor: Colors.dark.primary,
        padding: 18,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 24,
    },
    saveText: {
        color: Colors.dark.background,
        fontWeight: 'bold',
        fontSize: 16,
    }
});
