import { Colors } from '@/constants/Colors';
import { useWorkout } from '@/context/WorkoutContext';
import { getAllData, resetData, restoreData } from '@/services/db';
import { BlurView } from 'expo-blur';
import * as DocumentPicker from 'expo-document-picker';
// @ts-ignore
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { ArrowLeft, Camera, Database, FileDown, FileUp, Trash2, User, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Alert, Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SettingsScreen() {
    const router = useRouter();
    const { userProfile, setUserName, updateWeeklyGoal, loadHistory, addPhoto, setProfilePhoto } = useWorkout();
    const [isLoading, setIsLoading] = useState(false);
    const [profileModalVisible, setProfileModalVisible] = useState(false);

    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 1,
        });

        if (!result.canceled) {
            setProfilePhoto(result.assets[0].uri);
        }
    };

    // 1. Export Data
    const handleExport = async () => {
        try {
            setIsLoading(true);
            const data = await getAllData();
            const fileName = `gym_vibe_backup_${new Date().toISOString().split('T')[0]}.json`;
            const filePath = `${FileSystem.documentDirectory}${fileName}`;

            await FileSystem.writeAsStringAsync(filePath, JSON.stringify(data, null, 2));

            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(filePath);
            } else {
                Alert.alert("Error", "Sharing is not available on this device");
            }
        } catch (e) {
            Alert.alert("Export Failed", "Could not export data.");
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    // 2. Import Data
    const handleImport = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: 'application/json',
                copyToCacheDirectory: true
            });

            if (result.canceled) return;

            Alert.alert(
                "Restore Backup",
                "This will OVERWRITE your current data. Are you sure?",
                [
                    { text: "Cancel", style: "cancel" },
                    {
                        text: "Restore",
                        style: "destructive",
                        onPress: async () => {
                            try {
                                setIsLoading(true);
                                const fileUri = result.assets[0].uri;
                                const fileContent = await FileSystem.readAsStringAsync(fileUri);
                                const jsonData = JSON.parse(fileContent);

                                await restoreData(jsonData);
                                await loadHistory(); // Reload context
                                Alert.alert("Success", "Data restored successfully!");
                            } catch (e) {
                                Alert.alert("Import Failed", "Invalid backup file.");
                                console.error(e);
                            } finally {
                                setIsLoading(false);
                            }
                        }
                    }
                ]
            );

        } catch (e) {
            console.error(e);
        }
    };

    // 3. Reset Data
    const handleReset = () => {
        Alert.alert(
            "Reset All Data",
            "This action cannot be undone. All workouts and history will be deleted.",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete Everything",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            setIsLoading(true);
                            await resetData();
                            await loadHistory();
                            Alert.alert("Reset Complete", "App is now fresh.");
                        } catch (e) {
                            console.error(e);
                        } finally {
                            setIsLoading(false);
                        }
                    }
                }
            ]
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <ArrowLeft size={24} color={Colors.dark.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Settings</Text>
                <View style={{ width: 24 }} />
            </View>

            <View style={styles.content}>

                {/* Profile Section */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <Text style={styles.sectionTitle}>Profile</Text>
                    <TouchableOpacity onPress={() => setProfileModalVisible(true)}>
                        <Text style={{ color: Colors.dark.primary, fontWeight: '600' }}>Edit</Text>
                    </TouchableOpacity>
                </View>
                <TouchableOpacity style={styles.card} onPress={() => setProfileModalVisible(true)}>
                    <View style={styles.row}>
                        <User size={20} color={Colors.dark.primary} />
                        <View style={styles.rowText}>
                            <Text style={styles.label}>Name</Text>
                            <Text style={styles.value}>{userProfile.name}</Text>
                        </View>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.row}>
                        <Database size={20} color={Colors.dark.secondary} />
                        <View style={styles.rowText}>
                            <Text style={styles.label}>Weekly Goal</Text>
                            <Text style={styles.value}>{userProfile.weeklyGoal} Workouts</Text>
                        </View>
                    </View>
                </TouchableOpacity>

                {/* Data Management */}
                <Text style={styles.sectionTitle}>Data Management</Text>
                <View style={styles.card}>
                    <TouchableOpacity style={styles.actionRow} onPress={handleExport} disabled={isLoading}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                            <FileUp size={20} color={Colors.dark.text} />
                            <Text style={styles.actionText}>Export Backup (JSON)</Text>
                        </View>
                    </TouchableOpacity>

                    <View style={styles.divider} />

                    <TouchableOpacity style={styles.actionRow} onPress={handleImport} disabled={isLoading}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                            <FileDown size={20} color={Colors.dark.text} />
                            <Text style={styles.actionText}>Import Backup</Text>
                        </View>
                    </TouchableOpacity>
                </View>

                {/* Danger Zone */}
                <Text style={[styles.sectionTitle, { color: '#FF453A', marginTop: 30 }]}>Danger Zone</Text>
                <View style={[styles.card, { borderColor: 'rgba(255, 69, 58, 0.2)', borderWidth: 1 }]}>
                    <TouchableOpacity style={styles.actionRow} onPress={handleReset} disabled={isLoading}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                            <Trash2 size={20} color="#FF453A" />
                            <Text style={[styles.actionText, { color: '#FF453A' }]}>Reset All Data</Text>
                        </View>
                    </TouchableOpacity>
                </View>

                <View style={styles.footer}>
                    <Text style={styles.version}>Gym Vibe v1.2.0</Text>
                    <Text style={styles.build}>Made By Bipul Kumar</Text>
                </View>

            </View>

            {/* Profile Edit Modal */}
            <Modal visible={profileModalVisible} animationType="slide" transparent>
                <BlurView intensity={20} tint="dark" style={styles.modalOverlay}>
                    <View style={styles.profileModalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Edit Profile</Text>
                            <TouchableOpacity onPress={() => setProfileModalVisible(false)} style={styles.closeBtn}>
                                <X size={24} color={Colors.dark.text} />
                            </TouchableOpacity>
                        </View>

                        <View style={{ gap: 20 }}>
                            <View style={{ alignItems: 'center', marginBottom: 10 }}>
                                <TouchableOpacity onPress={pickImage} style={styles.avatarEdit}>
                                    <View style={styles.avatarPlaceholder}>
                                        <Camera size={24} color={Colors.dark.textSecondary} />
                                    </View>
                                </TouchableOpacity>
                                <Text style={styles.avatarLabel}>Change Photo</Text>
                            </View>

                            <View>
                                <Text style={styles.inputLabel}>Name</Text>
                                <TextInput
                                    style={styles.profileInput}
                                    value={userProfile.name}
                                    onChangeText={setUserName}
                                    placeholder="Enter your name"
                                    placeholderTextColor={Colors.dark.textSecondary}
                                />
                            </View>

                            <View>
                                <Text style={styles.inputLabel}>Weekly Goal</Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15 }}>
                                    <TouchableOpacity
                                        style={styles.goalBtn}
                                        onPress={() => updateWeeklyGoal(Math.max(1, userProfile.weeklyGoal - 1))}
                                    >
                                        <Text style={styles.goalBtnText}>-</Text>
                                    </TouchableOpacity>
                                    <Text style={styles.goalValue}>{userProfile.weeklyGoal}</Text>
                                    <TouchableOpacity
                                        style={styles.goalBtn}
                                        onPress={() => updateWeeklyGoal(userProfile.weeklyGoal + 1)}
                                    >
                                        <Text style={styles.goalBtnText}>+</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>

                        <TouchableOpacity
                            style={styles.saveProfileBtn}
                            onPress={() => setProfileModalVisible(false)}
                        >
                            <Text style={styles.saveProfileText}>Done</Text>
                        </TouchableOpacity>
                    </View>
                </BlurView>
            </Modal>
        </SafeAreaView >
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
    backBtn: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.dark.text,
    },
    content: {
        padding: 20,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.dark.textSecondary,
        marginBottom: 10,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    card: {
        backgroundColor: Colors.dark.surface,
        borderRadius: 16,
        marginBottom: 24,
        overflow: 'hidden',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        gap: 16,
    },
    rowText: {
        flex: 1,
    },
    label: {
        fontSize: 14,
        color: Colors.dark.textSecondary,
    },
    value: {
        fontSize: 16,
        color: Colors.dark.text,
        fontWeight: '600',
    },
    divider: {
        height: 1,
        backgroundColor: Colors.dark.surfaceHighlight,
        marginLeft: 52,
    },
    // Modal Styles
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
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.dark.text,
    },
    closeBtn: {
        padding: 4,
    },
    avatarEdit: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: Colors.dark.surfaceHighlight,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
        borderWidth: 1,
        borderColor: Colors.dark.border,
    },
    avatarPlaceholder: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarLabel: {
        color: Colors.dark.primary,
        fontSize: 14,
        fontWeight: '600',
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
    // ... existed ...
    actionRow: {
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    actionText: {
        fontSize: 16,
        fontWeight: '500',
        color: Colors.dark.text,
    },
    footer: {
        alignItems: 'center',
        marginTop: 20,
    },
    version: {
        color: Colors.dark.textSecondary,
        fontSize: 14,
        fontWeight: '600',
    },
    build: {
        color: Colors.dark.textSecondary,
        fontSize: 12,
        marginTop: 4,
        opacity: 0.7,
    }
});
