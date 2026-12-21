import { useState, useCallback, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { View, Text, ScrollView, TouchableOpacity, Modal, TextInput, KeyboardAvoidingView, Platform, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { durationLabel, formatClockInput } from '../../lib/journal.mjs';
import { api } from '../../lib/api';
import { useI18n } from '../../i18n';
import { useTheme } from '../../constantes/Theme';
import SettingsModal from '../../componentes/SettingsModal';
import { Landscape, ChoiceRow, DailyAction } from '../../componentes/Daily';
import { dailyCopy } from '../../../frontend/src/lib/daily.mjs';
import { calculateSleepHours, sleepSummary } from '../../../frontend/src/lib/wellness-metrics.mjs';

export default function SleepTab() {
    const { locale, t } = useI18n();
    const copy = dailyCopy(locale);
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const [owner, setOwner] = useState(null);
    const [logs, setLogs] = useState([]);
    const [settings, setSettings] = useState(false);
    const [period, setPeriod] = useState('Day');
    const [expanded, setExpanded] = useState(false);
    const [selected, setSelected] = useState(null);
    const [open, setOpen] = useState(false);
    const [bed, setBed] = useState('23:30');
    const [wake, setWake] = useState('07:00');
    const [quality, setQuality] = useState(null);
    const [saving, setSaving] = useState(false);
    const [loading, setLoading] = useState(true);
    const [offline, setOffline] = useState(false);
    const [failed, setFailed] = useState(false);
    const generation = useRef(0);

    const load = useCallback(async () => {
        const version = ++generation.current;
        setLoading(true);
        try {
            const id = JSON.parse(await AsyncStorage.getItem('aura_user'))?.id;
            if (!id || version !== generation.current) return;
            setOwner(id);
            const key = 'aura_cache_sleep_' + id;
            let stored;
            try { stored = JSON.parse(await AsyncStorage.getItem(key)); } catch { /* Fetch fresh data */ }
            if (version !== generation.current) return;
            setLogs(Array.isArray(stored) ? stored : []);
            setOffline(false);
            const result = await api.getSleepLogs(id, 365);
            if (version !== generation.current) return;
            if (!Array.isArray(result.data?.logs)) throw Error();
            const rows = result.data.logs.map(({ id, hours, quality, bedTime, wakeTime, timestamp, created_at }) =>
                ({ id, hours: Number(hours), quality: quality == null ? null : Number(quality), bedTime, wakeTime, timestamp, created_at }));
            setLogs(rows);
            setOffline(false);
            await AsyncStorage.setItem(key, JSON.stringify(rows));
        } catch { if (version === generation.current) setOffline(true); }
        finally { if (version === generation.current) setLoading(false); }
    }, []);
    useFocusEffect(useCallback(() => {
        load();
        return () => { generation.current++; };
    }, [load]));

    const hours = calculateSleepHours(bed, wake);
    async function save() {
        if (!owner || saving || !hours) return;
        setSaving(true);
        setFailed(false);
        try {
            const result = await api.logSleep(owner, bed, wake, hours, quality == null ? undefined : quality * 10);
            if (!result.data?.log) throw Error();
            const row = result.data.log;
            const next = [{ id: row.id, hours, bedTime: bed, wakeTime: wake, quality: quality == null ? null : quality * 10,
                timestamp: row.timestamp || row.created_at }, ...logs.filter(item => item.id !== row.id)].slice(0,365);
            setLogs(next);
            setSelected(null);
            setQuality(null);
            setPeriod('Day');
            setOpen(false);
            await AsyncStorage.setItem('aura_cache_sleep_' + owner, JSON.stringify(next)).catch(() => setOffline(true));
        } catch { setFailed(true); }
        finally { setSaving(false); }
    }
    const { displayData, weeklyData, sleepScore } = sleepSummary(logs, period, new Date(), locale === 'pt' ? 'pt-PT' : locale);
    const detail = weeklyData.find(day => day.date === selected);
    const max = Math.max(10, ...weeklyData.map(day => day.duration || 0));
    const text = { color: colors.textPrimary, fontSize:16 };
    const muted = { color: colors.textSecondary, fontSize:14 };
    const row = { flexDirection:'row', alignItems:'center', justifyContent:'space-between', gap:6 };
    const card = { backgroundColor:colors.card, padding:18, borderRadius:22, gap:16, marginVertical:16 };
    return <View style={{ flex:1, backgroundColor:colors.bg }}>
        <ScrollView contentContainerStyle={{ padding:18, paddingTop:insets.top + 12, paddingBottom:40 }}
            refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}>
            <View style={[row, { marginBottom:18 }]}>
                <Text accessibilityRole="header" style={[text, { fontSize:33, fontFamily:'serif' }]}>{copy.sleep}</Text>
                <TouchableOpacity accessibilityLabel={t('settings.title')} accessibilityRole="button" onPress={() => setSettings(true)} style={{ padding:12 }}>
                    <Feather name="settings" size={21} color={colors.textPrimary} />
                </TouchableOpacity>
            </View>
            {offline && <View style={{ gap:10, marginBottom:14 }}>
                <Text accessibilityRole="alert" style={muted}>{copy.offline}</Text>
                <DailyAction icon="refresh-cw" onPress={load}>{copy.retry}</DailyAction>
            </View>}
            <View style={[row, { marginBottom:16 }]}>
                {['Day','Week','Month','Year'].map((key,i) => <TouchableOpacity key={key} accessibilityRole="button"
                    accessibilityState={{ selected:period === key }} onPress={() => setPeriod(key)}
                    style={{ flex:1, alignItems:'center', paddingVertical:14, borderRadius:16, backgroundColor:period === key ? colors.primaryDim : colors.card }}>
                    <Text style={muted}>{copy.periods.split(',')[i]}</Text>
                </TouchableOpacity>)}
            </View>
            <Landscape night>
                <Text style={{ color:'#d5eee9' }}>{displayData?.isAvg ? copy.avg : copy.sleep}</Text>
                <Text style={{ color:'white', fontSize:displayData ? 42 : 22, marginVertical:15 }}>
                    {displayData ? durationLabel(displayData.hours) : loading ? '…' : copy.empty}
                </Text>
                {displayData?.bedTime && <Text style={{ color:'white', marginBottom:18 }}>{displayData.bedTime} → {displayData.wakeTime}</Text>}
                <Text style={{ color:'#d5eee9', marginTop:14 }}>{copy.quality} · {sleepScore == null ? copy.empty : sleepScore / 10 + '/10'}</Text>
            </Landscape>
            <DailyAction disabled={loading || !owner} icon="plus" onPress={() => { setOpen(true); setFailed(false); }}>{copy.log}</DailyAction>
            <View style={card}>
                <Text style={[text, { fontWeight:'600' }]}>{copy.week}</Text>
                <View style={row}>
                    {weeklyData.map(day => <TouchableOpacity key={day.date} accessibilityRole="button"
                        accessibilityState={{ selected:day.date === selected }} onPress={() => setSelected(day.date)}
                        style={{ flex:1, alignItems:'center', gap:8 }}>
                        <Text style={[muted, { fontSize:11 }]}>{day.duration ?? '·'}</Text>
                        <View style={{ height:105, width:'70%', borderRadius:12, overflow:'hidden', justifyContent:'flex-end', backgroundColor:colors.inputBg }}>
                            <View style={{ height:(day.duration || 0) / max * 100 + '%', backgroundColor:day.date === selected ? colors.primary : '#88A99A' }} />
                        </View>
                        <Text style={[muted, { fontSize:11 }]}>{day.day}</Text>
                    </TouchableOpacity>)}
                </View>
                {detail && <Text accessibilityLiveRegion="polite" style={muted}>{detail.date} · {detail.duration ? durationLabel(detail.duration) : copy.empty} · {copy.quality} {detail.quality == null ? copy.empty : detail.quality / 10 + '/10'}</Text>}
            </View>
            {!!logs.length && <View style={{ marginBottom:18 }}>
                <Text style={[text,{ fontFamily:'serif', fontSize:24, marginVertical:10 }]}>{t('journal.nights')}</Text>
                {logs.slice(0,expanded ? 14 : 3).map((log,i) => <View key={log.id || i}
                    style={[row,{ paddingVertical:12, borderBottomWidth:1, borderColor:colors.divider }]}>
                    <View style={{ flex:1, gap:4 }}>
                        <Text style={text}>{new Date(log.timestamp || log.created_at).toLocaleDateString(locale,{ weekday:'short', day:'numeric', month:'short' })}</Text>
                        {log.bedTime && log.wakeTime && <Text style={muted}>{log.bedTime} → {log.wakeTime}</Text>}
                    </View>
                    <View style={{ alignItems:'flex-end', gap:4 }}>
                        <Text style={[text,{fontWeight:'600'}]}>{durationLabel(log.hours)}</Text>
                        {log.quality != null && <Text style={muted}>{copy.quality} · {log.quality / 10}/10</Text>}
                    </View>
                </View>)}
                {logs.length > 3 && <TouchableOpacity accessibilityRole="button" onPress={() => setExpanded(!expanded)} style={{ paddingVertical:15 }}>
                    <Text style={{ color:colors.primary }}>{t(expanded ? 'journal.less' : 'journal.more')}</Text>
                </TouchableOpacity>}
            </View>}
            <DailyAction icon="wind" onPress={() => router.push('/(separadores)/meditations')}>{copy.pause}</DailyAction>
        </ScrollView>
        <SettingsModal visible={settings} onClose={() => setSettings(false)} />
        <Modal visible={open} transparent animationType="slide" onRequestClose={() => !saving && setOpen(false)}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex:1, justifyContent:'flex-end', backgroundColor:'#07192c88' }}>
                <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow:0, backgroundColor:colors.card, borderTopLeftRadius:24, borderTopRightRadius:24 }}
                    contentContainerStyle={{ padding:22, paddingBottom:24 + insets.bottom, gap:12 }}>
                    <Text style={[text, { fontSize:24 }]}>{copy.log}</Text>
                    <View style={row}>{[[copy.bed,bed,setBed],[copy.wake,wake,setWake]].map(([label,value,update]) =>
                        <View key={label} style={{ flex:1, gap:8 }}>
                            <Text style={muted}>{label}</Text>
                            <TextInput accessibilityLabel={label} value={value} keyboardType="number-pad" selectTextOnFocus onChangeText={next => update(formatClockInput(next,value))} editable={!saving} maxLength={5}
                                style={[text,{ padding:14, borderRadius:14, backgroundColor:colors.inputBg }]} />
                        </View>)}</View>
                    <Text style={muted}>{hours ? durationLabel(hours) : copy.invalid}</Text>
                    <Text style={text}>{copy.quality} · {copy.optional}</Text>
                    <ChoiceRow values={[2,4,6,8,10]} label={copy.quality} disabled={saving} value={quality}
                        onChange={n => setQuality(n === quality ? null : n)} />
                    {failed && <Text accessibilityRole="alert" style={text}>{copy.error}</Text>}
                    <DailyAction disabled={!hours || saving} icon="check" onPress={save}>{saving ? '…' : copy.save}</DailyAction>
                    <TouchableOpacity disabled={saving} onPress={() => setOpen(false)} style={{ padding:15, alignItems:'center' }}><Text style={text}>{copy.cancel}</Text></TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
        </Modal>
    </View>;
}
