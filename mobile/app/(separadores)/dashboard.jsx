import { Feather } from '@expo/vector-icons';
import { useState, useRef, useCallback } from 'react';
import { dailyCopy } from '../../../frontend/src/lib/daily.mjs';
import { Landscape, ChoiceRow, DailyAction } from '../../componentes/Daily';
import { useFocusEffect } from '@react-navigation/native';
import {
    View, Text, ScrollView, TouchableOpacity,
    StyleSheet, RefreshControl
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { moodWeek, durationLabel } from '../../lib/journal.mjs';
import { api } from '../../lib/api';
import { useI18n } from '../../i18n';
import { useTheme, Fonts } from '../../constantes/Theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import SettingsModal from '../../componentes/SettingsModal';


export default function DashboardScreen() {
    const { t, locale } = useI18n();
    const { colors } = useTheme();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    
    const [user, setUser] = useState(null);
    const [stats, setStats] = useState({});
    const [latestLog, setLatestLog] = useState(null);
    const [recentLogs, setRecentLogs] = useState([]);
    
    // We use a small cache loading state initially
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [settingsVisible, setSettingsVisible] = useState(false);



    const copy = dailyCopy(locale);
    const generation = useRef(0);
    const [offline, setOffline] = useState(false);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState('');
    const [point, setPoint] = useState(null);

    const load = useCallback(async (refresh = false) => {
        const version = ++generation.current;
        setRefreshing(refresh);
        try {
            const owner = JSON.parse(await AsyncStorage.getItem('aura_user'));
            if (version !== generation.current) return;
            if (!owner?.id) { router.replace('/(autenticacao)/login'); return; }
            setUser(owner);
            const key = 'aura_cache_home_' + owner.id;
            const show = snapshot => {
                setStats(snapshot.stats || {});
                setRecentLogs(snapshot.logs || []);
                setLatestLog(snapshot.logs?.find(log => log.mood_score != null) || null);
                setPoint(null);
            };
            let cached = {};
            try { cached = JSON.parse(await AsyncStorage.getItem(key)) || {}; } catch { /* Refresh below */ }
            if (version !== generation.current) return;
            if (!refresh) {
                show(cached);
                setLoading(!cached.stats && !cached.logs);
            }
            const [profile, logs, stats] = await Promise.all([api.getUser(owner.id), api.getLogs(owner.id), api.getStats(owner.id)]);
            if (version !== generation.current) return;
            if (profile.data) setUser({ ...owner, ...(profile.data.data || profile.data.user || profile.data), id:owner.id });
            const snapshot = { ...cached };
            if (Array.isArray(logs.data?.logs)) snapshot.logs = logs.data.logs.map(({ mood_score, timestamp, created_at, log_date, sleep_hours }) =>
                ({ mood_score, timestamp, created_at, log_date, sleep_hours }));
            if (Number.isFinite(stats.data?.sessions)) {
                const { streak, sessions, latestLog } = stats.data;
                snapshot.stats = { streak, sessions, sleep: latestLog?.sleep_hours };
            }
            show(snapshot);
            setOffline(!Array.isArray(logs.data?.logs) || !Number.isFinite(stats.data?.sessions));
            if (snapshot.logs || snapshot.stats) await AsyncStorage.setItem(key, JSON.stringify(snapshot));
        } catch { if (version === generation.current) setOffline(true); }
        finally {
            if (version === generation.current) { setLoading(false); setRefreshing(false); }
        }
    }, [router]);
    useFocusEffect(useCallback(() => {
        setFeedback('');
        load();
        return () => { generation.current++; };
    }, [load]));
    const onRefresh = () => load(true);
    const saveMood = async score => {
        if (saving || !user?.id) return;
        setSaving(true);
        setFeedback('');
        const version = generation.current;
        try {
            const result = await api.logMood(user.id, score);
            if (version !== generation.current) return;
            if (result.error) throw Error();
            setFeedback(copy.saved);
            await load(true);
        } catch { setFeedback(copy.error); }
        finally { setSaving(false); }
    };

    const week = moodWeek(recentLogs);
    const today = week[6];
    const selected = week.find(day => day.key === point);
    const dateLocale = locale === 'pt' ? 'pt-PT' : locale;
    const dateText = today.date.toLocaleDateString(dateLocale, { weekday:'long', day:'numeric', month:'long' });
    const text = { color:colors.textPrimary };
    const muted = { color:colors.textSecondary, fontSize:14 };
    const actions = [
        ['meditations','wind',copy.pause],
        ['reports','bar-chart-2',copy.progress],
        ['assessment','clipboard',t('dashboard.weeklyAssessment')],
    ];
    return <View style={{ flex:1, backgroundColor:colors.bg }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal:19, paddingTop:insets.top + 16, paddingBottom:32 }}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}>
            <View style={[styles.row,{ marginBottom:22 }]}>
                <View style={{ flex:1 }}>
                    <Text style={[muted,{ marginBottom:5 }]}>{dateText}</Text>
                    <Text accessibilityRole="header" style={[styles.title,text]}>
                        {user?.name ? t('dashboard.greeting', { name:user.name.split(' ')[0] }) : 'AURA'}
                    </Text>
                </View>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={t('settings.title')}
                    onPress={() => setSettingsVisible(true)} style={[styles.avatar,{ backgroundColor:colors.primaryDim }]}>
                    <Feather name="settings" size={20} color={colors.textPrimary} />
                </TouchableOpacity>
            </View>
            <Landscape>
                <Text style={{ color:'#C7DCD1', fontSize:14 }}>{t('journal.today')}</Text>
                <Text style={[styles.title,{ color:'#FFFDF5', fontSize:27, maxWidth:'75%', marginTop:5, marginBottom:14 }]}>
                    {t('journal.check')}
                </Text>
                {[[1,2,3,4,5],[6,7,8,9,10]].map(values =>
                    <View key={values[0]} style={{ marginVertical:-6 }}>
                        <ChoiceRow inverse label={copy.mood} disabled={!user || saving || refreshing || loading}
                            values={values} value={today.value} onChange={saveMood} />
                    </View>)}
                <View style={[styles.row,{ marginTop:9 }]}>
                    <Text style={styles.scale}>1 · {t('journal.low')}</Text>
                    <Text style={styles.scale}>10 · {t('journal.high')}</Text>
                </View>
                {!!feedback && <Text accessibilityLiveRegion="polite" style={{ color:'white', marginTop:10 }}>{feedback}</Text>}
            </Landscape>
            {offline && <View style={{ gap:12, marginBottom:14 }}>
                <Text accessibilityRole="alert" style={muted}>{copy.offline}</Text>
                <DailyAction icon="refresh-cw" onPress={onRefresh}>{copy.retry}</DailyAction>
            </View>}
            <TouchableOpacity accessibilityRole="button" onPress={() => router.push('/(separadores)/sleep')}
                style={[styles.row,{ paddingVertical:16, borderBottomWidth:1, borderColor:colors.divider }]}>
                <Feather name="moon" size={20} color={colors.primary} />
                <View style={{ flex:1, gap:3 }}>
                    <Text style={[text,{fontSize:17,fontWeight:'600'}]}>{copy.sleep}</Text>
                    <Text style={muted}>{stats.sleep ? copy.latest : copy.log}</Text>
                </View>
                <Text style={[text,{ fontSize:18,fontWeight:'500' }]}>{durationLabel(stats.sleep)}</Text>
                <Feather name="chevron-right" size={18} color={colors.textSecondary}/>
            </TouchableOpacity>
            <View style={{ paddingVertical:20 }}>
                <View style={styles.row}>
                    <Text style={[styles.title,text,{ fontSize:24 }]}>{copy.mood}</Text>
                    <Text style={muted}>{copy.week}</Text>
                </View>
                <View style={{ flexDirection:'row', marginTop:14 }}>
                    {week.map(day => <TouchableOpacity key={day.key} accessibilityRole="button"
                        accessibilityLabel={day.date.toLocaleDateString(dateLocale) + ', ' + (day.value ?? copy.empty)}
                        accessibilityState={{ selected:day.key === point }} onPress={() => setPoint(day.key === point ? null : day.key)}
                        style={{ flex:1, alignItems:'center', gap:7 }}>
                        <Text style={{ color:colors.textPrimary, fontSize:13 }}>{day.value ?? '·'}</Text>
                        <View style={{ height:67, width:22, borderRadius:5, backgroundColor:colors.inputBg, justifyContent:'flex-end' }}>
                            <View style={{ height:(day.value || 0) * 10 + '%', borderRadius:5,
                                backgroundColor:day.key === point || (!point && day === today) ? colors.primary : '#88A99A' }}/>
                        </View>
                        <Text style={{ color:colors.textSecondary, fontSize:12 }}>{day.date.toLocaleDateString(dateLocale,{weekday:'short'}).replace('.','')}</Text>
                    </TouchableOpacity>)}
                </View>
                <Text accessibilityLiveRegion="polite" style={[muted,{ marginTop:16 }]}>
                    {selected ? selected.date.toLocaleDateString(dateLocale) + ' · ' + (selected.value ? selected.value + '/10' : copy.empty)
                        : loading ? '…' : latestLog ? copy.latest + ' · ' + latestLog.mood_score + '/10' : copy.empty}
                </Text>
            </View>
            <View style={[styles.row,{ backgroundColor:colors.primaryDim, padding:16, borderRadius:12, marginBottom:12 }]}>
                {[[t('dashboard.streak'),stats.streak,t('dashboard.days')],[t('dashboard.sessions'),stats.sessions,'']].map(([label,value,unit]) =>
                    <View key={label} style={{ flex:1, gap:5 }}>
                        <Text style={muted}>{label}</Text>
                        <Text style={[text,{fontSize:18,fontWeight:'600'}]}>{value == null ? '…' : value + ' ' + unit}</Text>
                    </View>)}
            </View>
            {actions.map(([screen,icon,label]) => <TouchableOpacity key={screen} accessibilityRole="button"
                onPress={() => router.push('/(separadores)/' + screen)}
                style={[styles.row,{ paddingVertical:17, borderBottomWidth:1, borderColor:colors.divider }]}>
                <Feather name={icon} size={19} color={colors.primary}/>
                <Text style={[text,{ flex:1,fontSize:16 }]}>{label}</Text>
                <Feather name="chevron-right" size={18} color={colors.textSecondary}/>
            </TouchableOpacity>)}
        </ScrollView>
        <SettingsModal visible={settingsVisible} onClose={() => setSettingsVisible(false)} />
    </View>;
}

const styles = StyleSheet.create({
    row:{ flexDirection:'row', alignItems:'center', justifyContent:'space-between', gap:12 },
    title:{ ...Fonts.serif, fontSize:33, letterSpacing:-0.6 },
    avatar:{ width:46,height:46,borderRadius:23,alignItems:'center',justifyContent:'center' },
    scale:{ color:'#E1EDDF', fontSize:13 },
});
