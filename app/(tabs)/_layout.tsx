import { BlurView } from 'expo-blur';
import { Tabs } from 'expo-router';
import { BookOpen, CalendarDays, Dumbbell, LayoutDashboard, Timer } from 'lucide-react-native';
import { StyleSheet } from 'react-native';
import { Colors } from '../../constants/Colors';

export default function TabLayout() {
    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarStyle: {
                    position: 'absolute',
                    borderTopWidth: 0,
                    elevation: 0,
                    backgroundColor: 'transparent',
                    height: 85,
                    paddingTop: 10,
                },
                tabBarActiveTintColor: Colors.dark.primary,
                tabBarInactiveTintColor: Colors.dark.tabIconDefault,
                tabBarShowLabel: true,
                tabBarLabelStyle: {
                    fontSize: 10,
                    fontWeight: '600',
                    marginBottom: 5,
                },
                tabBarBackground: () => (
                    <BlurView
                        tint="dark"
                        intensity={85}
                        style={StyleSheet.absoluteFill}
                    />
                ),
            }}>
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Dashboard',
                    tabBarIcon: ({ color, size }) => <LayoutDashboard size={24} color={color} />,
                }}
            />
            <Tabs.Screen
                name="track"
                options={{
                    title: 'Track',
                    tabBarIcon: ({ color, size }) => <Dumbbell size={24} color={color} />,
                }}
            />
            <Tabs.Screen
                name="history"
                options={{
                    title: 'History',
                    tabBarIcon: ({ color, size }) => <CalendarDays size={24} color={color} />,
                }}
            />
            <Tabs.Screen
                name="timer"
                options={{
                    title: 'Timer',
                    tabBarIcon: ({ color, size }) => <Timer size={24} color={color} />,
                }}
            />
            <Tabs.Screen
                name="library"
                options={{
                    title: 'Library',
                    tabBarIcon: ({ color, size }) => <BookOpen size={24} color={color} />,
                }}
            />
        </Tabs>
    );
}
