import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../constantes/Theme';
import { useI18n } from '../../i18n';
import { Feather } from '@expo/vector-icons';
import { useEffect } from 'react';
import { api } from '../../lib/api';
import { restoreDailyReminder, cancelDailyMoodReminder } from '../../lib/notifications';

const TAB_ICONS = {
    dashboard:   'grid',
    chat:        'message-square',
    assessment:  'clipboard',
    meditations: 'feather',
    reports:     'bar-chart-2',
    sleep:       'moon',
};

function TabIcon({ name, focused, colors }) {
    const iconName = TAB_ICONS[name];
    if (!iconName) return null;
    return (
        <Feather
            name={iconName}
            size={21}
            color={focused ? colors.primary : colors.textTertiary}
        />
    );
}

export default function TabsLayout() {
    const insets = useSafeAreaInsets();
    const { colors, theme, setTheme } = useTheme();
    const { t, setLocale } = useI18n();
    useEffect(() => {
        api.getUserSettings().then(async result => {
            if (!result.data?.data) return;
            const p = result.data.data;
            if (p.theme && p.theme !== 'system') setTheme(p.theme);
            if (p.language) setLocale(p.language);
            if (p.push_enabled) await restoreDailyReminder(p.daily_reminder_time || '21:00', p.language || 'pt');
            else await cancelDailyMoodReminder();
        }).catch(() => {});
    }, [setLocale, setTheme]);
    const isDark = theme === 'dark';

    return (
        <Tabs
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarHideOnKeyboard: true,
                tabBarActiveBackgroundColor: colors.primaryDim,
                tabBarStyle: [styles.tabBar, {
                    height: 62 + Math.max(insets.bottom, 6),
                    paddingBottom: Math.max(insets.bottom, 6),
                    backgroundColor: colors.tabBar,
                    borderTopColor: colors.tabBorder,
                    shadowColor: isDark ? '#000' : 'rgba(0,0,0,0.08)',
                }],
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: colors.textTertiary,
                tabBarLabelStyle: styles.tabLabel,
                tabBarItemStyle: styles.tabItem,
                tabBarBackground: () => (
                    <View style={[styles.tabBarBg, { backgroundColor: colors.tabBar }]} />
                ),
            })}
        >
            <Tabs.Screen
                name="dashboard"
                options={{
                    title: t('tabs.dashboard'),
                    tabBarIcon: ({ focused }) => (
                        <TabIcon name="dashboard" focused={focused} colors={colors} />
                    ),
                }}
            />
            <Tabs.Screen
                name="chat"
                options={{
                    title: t('tabs.chat'),
                    tabBarIcon: ({ focused }) => (
                        <TabIcon name="chat" focused={focused} colors={colors} />
                    ),
                }}
            />
            <Tabs.Screen
                name="assessment"
                options={{
                    title: t('tabs.assessment'),
                    tabBarIcon: ({ focused }) => (
                        <TabIcon name="assessment" focused={focused} colors={colors} />
                    ),
                }}
            />
            <Tabs.Screen
                name="meditations"
                options={{
                    title: t('tabs.meditations'),
                    tabBarIcon: ({ focused }) => (
                        <TabIcon name="meditations" focused={focused} colors={colors} />
                    ),
                }}
            />
            <Tabs.Screen
                name="reports"
                options={{
                    title: t('tabs.reports'),
                    tabBarIcon: ({ focused }) => (
                        <TabIcon name="reports" focused={focused} colors={colors} />
                    ),
                }}
            />
            <Tabs.Screen
                name="sleep"
                options={{
                    title: t('tabs.sleep'),
                    tabBarIcon: ({ focused }) => (
                        <TabIcon name="sleep" focused={focused} colors={colors} />
                    ),
                }}
            />
        </Tabs>
    );
}

const styles = StyleSheet.create({
    tabBar: {
        borderTopWidth: 0.5,
        paddingTop: 8,
        elevation: 20,
        shadowOpacity: 0.25,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: -4 },
    },
    tabBarBg: { flex: 1 },
    tabLabel: { fontSize: 10, fontWeight: '600', letterSpacing: 0.3 },
    tabItem: { paddingTop: 4, borderRadius: 16 },
});
