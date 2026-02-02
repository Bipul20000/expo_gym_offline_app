import { Colors } from '@/constants/Colors';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
    Dimensions,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    ViewToken,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const slides = [
    {
        id: '1',
        title: 'Track Your Lifts',
        text: 'Log your sets, reps, and weight with ease.',
    },
    {
        id: '2',
        title: 'Visualize Progress',
        text: 'See your strength grow with detailed charts.',
    },
    {
        id: '3',
        title: 'Stay Consistent',
        text: 'Hit your weekly goals and build the habit.',
    },
];

const { width } = Dimensions.get('window');

export default function OnboardingScreen() {
    const router = useRouter();
    const [currentIndex, setCurrentIndex] = useState(0);
    const flatListRef = useRef<FlatList>(null);

    const viewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
        if (viewableItems.length > 0 && viewableItems[0].index !== null) {
            setCurrentIndex(viewableItems[0].index);
        }
    }).current;

    const viewConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

    const handleFinish = async () => {
        try {
            await AsyncStorage.setItem('hasLaunched', 'true');
            router.replace('/(tabs)');
        } catch (error) {
            console.error('Error saving onboarding status:', error);
        }
    };

    const renderItem = ({ item }: { item: (typeof slides)[0] }) => {
        return (
            <View style={styles.slide}>
                <View style={styles.textContainer}>
                    <Text style={styles.title}>{item.title}</Text>
                    <Text style={styles.text}>{item.text}</Text>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <FlatList
                data={slides}
                renderItem={renderItem}
                horizontal
                showsHorizontalScrollIndicator={false}
                pagingEnabled
                bounces={false}
                keyExtractor={(item) => item.id}
                onViewableItemsChanged={viewableItemsChanged}
                viewabilityConfig={viewConfig}
                ref={flatListRef}
            />

            <View style={styles.footer}>
                {/* Paginator */}
                <View style={styles.paginatorContainer}>
                    {slides.map((_, i) => {
                        const isActive = i === currentIndex;
                        return (
                            <View
                                key={i.toString()}
                                style={[
                                    styles.dot,
                                    {
                                        backgroundColor: isActive
                                            ? Colors.dark.primary
                                            : Colors.dark.surfaceHighlight,
                                        width: isActive ? 20 : 10,
                                    },
                                ]}
                            />
                        );
                    })}
                </View>

                {/* Button */}
                {currentIndex === slides.length - 1 ? (
                    <TouchableOpacity style={styles.button} onPress={handleFinish}>
                        <Text style={styles.btnText}>Get Started</Text>
                    </TouchableOpacity>
                ) : (
                    <View style={{ height: 60 }} /> /* Placeholder to keep layout stable if button renders/unrenders, or we can just hide it */
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.dark.background,
    },
    slide: {
        width: width,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    textContainer: {
        alignItems: 'center',
    },
    title: {
        fontSize: 32,
        fontWeight: '900',
        color: Colors.dark.text,
        textAlign: 'center',
        marginBottom: 16,
    },
    text: {
        fontSize: 18,
        color: Colors.dark.textSecondary,
        textAlign: 'center',
        paddingHorizontal: 30,
    },
    footer: {
        height: 150,
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    paginatorContainer: {
        flexDirection: 'row',
        height: 64,
        justifyContent: 'center',
        alignItems: 'center',
    },
    dot: {
        height: 10,
        borderRadius: 5,
        marginHorizontal: 4,
    },
    button: {
        backgroundColor: Colors.dark.primary,
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    btnText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.dark.background,
    },
});
