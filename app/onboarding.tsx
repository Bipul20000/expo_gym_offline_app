import { Colors } from '@/constants/Colors';
import { useWorkout } from '@/context/WorkoutContext';
import Slider from '@react-native-community/slider';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function OnboardingScreen() {
    const router = useRouter();
    const { updateWeeklyGoal, setUserName, updateBodyMetric } = useWorkout(); // We need to add these to Context

    const [step, setStep] = useState(1);
    const [name, setName] = useState('');
    const [weight, setWeight] = useState('');
    const [goal, setGoal] = useState(4);
    const [experience, setExperience] = useState('Intermediate');

    const handleNext = async () => {
        if (step === 1) {
            if (!name) return;
            // setUserName(name); // Context update
            setStep(2);
        } else if (step === 2) {
            // if (weight) updateBodyMetric({ id: 'init', date: new Date().toISOString(), weight: parseFloat(weight) });
            setStep(3);
        } else if (step === 3) {
            // updateWeeklyGoal(goal);
            // Finish
            router.replace('/(tabs)');
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${(step / 3) * 100}%` }]} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                {step === 1 && (
                    <View style={styles.stepContainer}>
                        <Text style={styles.title}>What&apos;s your name?</Text>
                        <Text style={styles.subtitle}>
                            Let&apos;s build the best version of yourself.
                            Calculated based on your body&apos;s specific needs.
                        </Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Your Name"
                            placeholderTextColor={Colors.dark.textSecondary}
                            value={name}
                            onChangeText={setName}
                            autoFocus
                        />
                    </View>
                )}

                {step === 2 && (
                    <View style={styles.stepContainer}>
                        <Text style={styles.title}>Current Weight</Text>
                        <Text style={styles.subtitle}>Used to track your progress over time.</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="kg"
                            placeholderTextColor={Colors.dark.textSecondary}
                            keyboardType="numeric"
                            value={weight}
                            onChangeText={setWeight}
                            autoFocus
                        />
                    </View>
                )}

                {step === 3 && (
                    <View style={styles.stepContainer}>
                        <Text style={styles.title}>Weekly Goal</Text>
                        <Text style={styles.subtitle}>How many workouts per week?</Text>

                        <Text style={styles.goalValue}>{goal} Days</Text>
                        <Slider
                            style={{ width: '100%', height: 40, marginTop: 20 }}
                            minimumValue={1}
                            maximumValue={7}
                            step={1}
                            value={goal}
                            onValueChange={setGoal}
                            minimumTrackTintColor={Colors.dark.primary}
                            maximumTrackTintColor={Colors.dark.surfaceHighlight}
                        />
                    </View>
                )}
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity style={styles.button} onPress={handleNext}>
                    <Text style={styles.btnText}>{step === 3 ? 'Get Started' : 'Next'}</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.dark.background,
        paddingTop: 60,
    },
    progressBar: {
        height: 4,
        backgroundColor: Colors.dark.surfaceHighlight,
        marginHorizontal: 0,
    },
    progressFill: {
        height: '100%',
        backgroundColor: Colors.dark.primary,
    },
    content: {
        padding: 24,
        flexGrow: 1,
    },
    stepContainer: {
        marginTop: 40,
    },
    title: {
        fontSize: 32,
        fontWeight: '900',
        color: Colors.dark.text,
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: Colors.dark.textSecondary,
        marginBottom: 32,
    },
    input: {
        backgroundColor: Colors.dark.surfaceHighlight,
        borderRadius: 16,
        padding: 20,
        fontSize: 20,
        color: Colors.dark.text,
    },
    goalValue: {
        fontSize: 48,
        fontWeight: 'bold',
        color: Colors.dark.primary,
        textAlign: 'center',
        marginVertical: 20,
    },
    footer: {
        padding: 24,
        paddingBottom: 40,
    },
    button: {
        backgroundColor: Colors.dark.primary,
        padding: 20,
        borderRadius: 16,
        alignItems: 'center',
    },
    btnText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.dark.background,
    }
});
