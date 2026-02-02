import { Colors } from '@/constants/Colors';
import { BlurView } from 'expo-blur';
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';

interface WidgetCardProps {
    title: string;
    subtitle?: string;
    icon?: React.ReactNode;
    children?: React.ReactNode;
    style?: ViewStyle;
    onPress?: () => void;
}

export function WidgetCard({ title, subtitle, icon, children, style, onPress }: WidgetCardProps) {
    const Container = onPress ? TouchableOpacity : View;

    return (
        <Container style={[styles.container, style]} onPress={onPress} activeOpacity={0.8}>
            <BlurView intensity={30} tint="dark" style={styles.blur}>
                <View style={styles.header}>
                    <View>
                        <Text style={styles.title}>{title}</Text>
                        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
                    </View>
                    {icon && <View style={styles.iconContainer}>{icon}</View>}
                </View>
                <View style={styles.content}>
                    {children}
                </View>
            </BlurView>
        </Container>
    );
}

const styles = StyleSheet.create({
    container: {
        borderRadius: 24,
        overflow: 'hidden',
        backgroundColor: 'rgba(28, 28, 30, 0.4)', // Fallback / Base
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        marginBottom: 16,
    },
    blur: {
        padding: 20,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    iconContainer: {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        padding: 8,
        borderRadius: 12,
    },
    title: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.dark.text,
    },
    subtitle: {
        fontSize: 14,
        color: Colors.dark.textSecondary,
        marginTop: 2,
    },
    content: {
        marginTop: 8,
    },
});
