import { Colors } from '@/constants/Colors';
import { Audio } from 'expo-av';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { Pause, Play, RotateCcw } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

const CustomInputModal = ({ visible, onClose, onSetTime }: { visible: boolean, onClose: () => void, onSetTime: (seconds: number) => void }) => {
    const [minutes, setMinutes] = useState('');
    const [seconds, setSeconds] = useState('');

    const handleSet = () => {
        const m = parseInt(minutes) || 0;
        const s = parseInt(seconds) || 0;
        const total = m * 60 + s;
        if (total > 0) {
            onSetTime(total);
            setMinutes('');
            setSeconds('');
            onClose();
        } else {
            Alert.alert("Invalid Time", "Please enter a time greater than 0");
        }
    };

    return (
        <Modal visible={visible} transparent animationType="fade">
            <BlurView intensity={20} tint="dark" style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <Text style={styles.modalTitle}>Set Custom Time</Text>
                    <View style={styles.inputRow}>
                        <View style={styles.inputContainer}>
                            <TextInput
                                style={styles.modalInput}
                                keyboardType="number-pad"
                                placeholder="00"
                                placeholderTextColor={Colors.dark.textSecondary}
                                value={minutes}
                                onChangeText={setMinutes}
                                maxLength={2}
                            />
                            <Text style={styles.inputLabel}>Min</Text>
                        </View>
                        <Text style={styles.colon}>:</Text>
                        <View style={styles.inputContainer}>
                            <TextInput
                                style={styles.modalInput}
                                keyboardType="number-pad"
                                placeholder="00"
                                placeholderTextColor={Colors.dark.textSecondary}
                                value={seconds}
                                onChangeText={setSeconds}
                                maxLength={2}
                            />
                            <Text style={styles.inputLabel}>Sec</Text>
                        </View>
                    </View>
                    <View style={styles.modalButtons}>
                        <TouchableOpacity style={[styles.modalButton, styles.cancelButton]} onPress={onClose}>
                            <Text style={styles.modalButtonText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.modalButton, styles.setButton]} onPress={handleSet}>
                            <Text style={[styles.modalButtonText, { color: Colors.dark.background }]}>Set Timer</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </BlurView>
        </Modal>
    );
};


export default function TimerScreen() {
    const [timeLeft, setTimeLeft] = useState(45); // Default 45s
    const [initialTime, setInitialTime] = useState(45);
    const [isActive, setIsActive] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);

    const intervalRef = useRef<number | null>(null);
    const soundRef = useRef<Audio.Sound | null>(null);

    const playSound = async () => {
        try {
            if (soundRef.current) {
                await soundRef.current.unloadAsync();
            }
            const { sound } = await Audio.Sound.createAsync(
                require('@/assets/sounds/timer-finished.mp3')
            );
            soundRef.current = sound;
            await soundRef.current.playAsync();
        } catch (error) {
            console.error('Error playing sound:', error);
        }
    };

    useEffect(() => {
        if (isActive && timeLeft > 0) {
            intervalRef.current = setInterval(() => {
                setTimeLeft((prev) => {
                    if (prev <= 1) {
                        setIsActive(false);
                        clearInterval(intervalRef.current!);
                        playSound();
                        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }

        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
            if (soundRef.current) {
                soundRef.current.unloadAsync();
            }
        };
    }, [isActive]); // Removed timeLeft from dependencies as it's handled in the callback

    const toggleTimer = () => {
        setIsActive(!isActive);
    };

    const resetTimer = () => {
        setIsActive(false);
        setTimeLeft(initialTime);
    };

    const adjustTime = (seconds: number) => {
        const newTime = Math.max(0, timeLeft + seconds);
        setTimeLeft(newTime);
        // If we adjusted while paused, also update initial if it's "fresh" (not running)? 
        // Simplified: Just adjust current left.
        // If we want to support "Add 30s to current timer", this works.
    };

    const setTemplate = (seconds: number) => {
        setIsActive(false);
        setInitialTime(seconds);
        setTimeLeft(seconds);
    };

    const formatTime = (time: number) => {
        const minutes = Math.floor(time / 60);
        const seconds = time % 60;
        return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    };

    // SVG Config
    const size = 300;
    const strokeWidth = 15;
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const progress = timeLeft / initialTime;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <Text style={styles.title}>Timer</Text>
                <TouchableOpacity style={styles.customButton} onPress={() => setModalVisible(true)}>
                    <Text style={styles.customButtonText}>Custom</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.timerContainer}>
                {/* SVG Circle Progress */}
                <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
                    <Svg width={size} height={size}>
                        <Circle
                            cx={size / 2} cy={size / 2} r={radius}
                            stroke={Colors.dark.surfaceHighlight}
                            strokeWidth={strokeWidth}
                            fill="none"
                        />
                        <Circle
                            cx={size / 2} cy={size / 2} r={radius}
                            stroke={Colors.dark.primary}
                            strokeWidth={strokeWidth}
                            fill="none"
                            strokeDasharray={`${circumference} ${circumference}`}
                            strokeDashoffset={circumference * (1 - progress)}
                            strokeLinecap="round"
                            rotation="-90"
                            origin={`${size / 2}, ${size / 2}`}
                        />
                    </Svg>
                    <View style={styles.timeDisplay}>
                        <Text style={styles.timeText}>{formatTime(timeLeft)}</Text>
                        <Text style={styles.statusText}>{isActive ? 'Running' : 'Paused'}</Text>
                    </View>
                </View>
            </View>

            <View style={styles.controls}>
                <TouchableOpacity style={[styles.controlButton, styles.secondaryControl]} onPress={resetTimer}>
                    <RotateCcw size={24} color={Colors.dark.text} />
                </TouchableOpacity>

                <TouchableOpacity style={[styles.controlButton, styles.primaryControl]} onPress={toggleTimer}>
                    {isActive ? (
                        <Pause size={32} color={Colors.dark.background} fill={Colors.dark.background} />
                    ) : (
                        <Play size={32} color={Colors.dark.background} fill={Colors.dark.background} style={{ marginLeft: 4 }} />
                    )}
                </TouchableOpacity>

                <TouchableOpacity style={[styles.controlButton, styles.secondaryControl]} onPress={() => adjustTime(30)}>
                    <Text style={{ color: Colors.dark.text, fontWeight: 'bold' }}>+30s</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.presets}>
                <Text style={styles.presetsTitle}>Templates</Text>
                <View style={styles.presetRow}>
                    <TouchableOpacity style={styles.presetChip} onPress={() => setTemplate(30)}><Text style={styles.presetText}>HIIT 30s</Text></TouchableOpacity>
                    <TouchableOpacity style={styles.presetChip} onPress={() => setTemplate(60)}><Text style={styles.presetText}>Rest 60s</Text></TouchableOpacity>
                    <TouchableOpacity style={styles.presetChip} onPress={() => setTemplate(90)}><Text style={styles.presetText}>Rest 90s</Text></TouchableOpacity>
                    <TouchableOpacity style={styles.presetChip} onPress={() => setTemplate(300)}><Text style={styles.presetText}>5 Min</Text></TouchableOpacity>
                </View>
            </View>

            <CustomInputModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                onSetTime={setTemplate}
            />

        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.dark.background,
        justifyContent: 'space-between',
        paddingBottom: 110,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 10,
    },
    title: {
        fontSize: 32,
        fontWeight: '800',
        color: Colors.dark.text,
    },
    customButton: {
        backgroundColor: Colors.dark.surfaceHighlight,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
    },
    customButtonText: {
        color: Colors.dark.text,
        fontWeight: '600',
    },
    timerContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        flex: 1,
    },
    timeDisplay: {
        position: 'absolute',
        alignItems: 'center',
    },
    timeText: {
        fontSize: 64,
        fontWeight: 'bold',
        color: Colors.dark.text,
        fontVariant: ['tabular-nums'],
    },
    statusText: {
        fontSize: 24,
        color: Colors.dark.textSecondary,
        fontWeight: '500',
    },
    controls: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 30,
        marginBottom: 40,
    },
    controlButton: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    primaryControl: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: Colors.dark.primary,
    },
    secondaryControl: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: Colors.dark.surfaceHighlight,
    },
    presets: {
        paddingHorizontal: 20,
    },
    presetsTitle: {
        color: Colors.dark.textSecondary,
        marginBottom: 12,
        fontSize: 14,
        textAlign: 'center',
    },
    presetRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 12,
        flexWrap: 'wrap',
    },
    presetChip: {
        backgroundColor: Colors.dark.surfaceHighlight,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
        marginBottom: 8,
    },
    presetText: {
        color: Colors.dark.text,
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
        width: '80%',
        backgroundColor: Colors.dark.surface,
        borderRadius: 24,
        padding: 24,
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.dark.text,
        marginBottom: 24,
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 32,
    },
    inputContainer: {
        alignItems: 'center',
    },
    modalInput: {
        backgroundColor: Colors.dark.surfaceHighlight,
        width: 80,
        height: 80,
        borderRadius: 16,
        textAlign: 'center',
        fontSize: 32,
        color: Colors.dark.text,
        fontWeight: 'bold',
    },
    inputLabel: {
        color: Colors.dark.textSecondary,
        marginTop: 8,
        fontSize: 14,
    },
    colon: {
        fontSize: 32,
        fontWeight: 'bold',
        color: Colors.dark.text,
        marginHorizontal: 16,
        marginBottom: 20,
    },
    modalButtons: {
        flexDirection: 'row',
        gap: 16,
        width: '100%',
    },
    modalButton: {
        flex: 1,
        paddingVertical: 16,
        borderRadius: 16,
        alignItems: 'center',
    },
    cancelButton: {
        backgroundColor: Colors.dark.surfaceHighlight,
    },
    setButton: {
        backgroundColor: Colors.dark.primary,
    },
    modalButtonText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.dark.text,
    }
});
