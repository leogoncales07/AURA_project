import { Feather } from '@expo/vector-icons';
import { dailyCopy } from '../../../frontend/src/lib/daily.mjs';
import { api } from '../../lib/api';
import {
    View, Text, ScrollView, TouchableOpacity, StyleSheet,
} from 'react-native';
import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useI18n } from '../../i18n';
import { useTheme, Fonts, Spacing, Radius } from '../../constantes/Theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MeditationPlayerModal from '../../componentes/MeditationPlayerModal';
import SettingsModal from '../../componentes/SettingsModal';
import { progressCopy } from '../../lib/progress-utils.mjs';

const SESSION_COLORS = { accentBlue:'#497977', accentPink:'#A46E46', accentMint:'#396C58' };

const PRACTICE_AUDIO = {
    box_breathing: require('../../recursos/audio/balance-gentle-rain-loop.wav'),
    '478_breathing': require('../../recursos/audio/sleep-brown-wind-loop.wav'),
    body_scan: require('../../recursos/audio/focus-waterfall-loop.wav'),
    '54321_grounding': require('../../recursos/audio/balance-gentle-rain-loop.wav'),
    military_method: require('../../recursos/audio/sleep-brown-wind-loop.wav'),
    stimulus_control: require('../../recursos/audio/sleep-brown-wind-loop.wav'),
};

const SESSIONS = [
    { title: 'sleepPrep', meta: 'sleepPrepMeta', color: SESSION_COLORS.accentBlue, audioUrl: PRACTICE_AUDIO.military_method },
    { title: 'deepFocus', meta: 'deepFocusMeta', color: SESSION_COLORS.accentPink, audioUrl: PRACTICE_AUDIO.body_scan },
];

export default function MeditationsScreen() {
    const { t, locale } = useI18n();
    const copy = progressCopy(locale);
    const { colors, theme } = useTheme();
    const insets = useSafeAreaInsets();
    const isDark = theme === 'dark';
    const [sessions, setSessions] = useState(SESSIONS);
    const [activeSession, setActiveSession] = useState(null);
    const [user, setUser] = useState(null);
    const [settingsVisible, setSettingsVisible] = useState(false);
    const [favorites, setFavorites] = useState([]);
    const [favoriteError, setFavoriteError] = useState(false);
    const [busy, setBusy] = useState(true);
    const practiceId = s => s.title === 'sleepPrep' ? 'military_method' : s.title === 'deepFocus' ? 'body_scan' : s.title;
    useEffect(() => {
        if (!user?.id) return;
        let active = true;
        AsyncStorage.getItem('aura_favorites_' + user.id).then(value => {
            const ids = JSON.parse(value);
            if (active && Array.isArray(ids)) setFavorites(ids);
        }).catch(() => setFavoriteError(true)).finally(() => { if (active) setBusy(false); });
        return () => { active = false; };
    }, [user?.id]);
    async function toggle(id) {
        if (busy || !user?.id) return;
        const next = favorites.includes(id) ? favorites.filter(item => item !== id) : [...favorites,id];
        setBusy(true);
        try {
            await AsyncStorage.setItem('aura_favorites_' + user.id, JSON.stringify(next));
            setFavorites(next);
            setFavoriteError(false);
        } catch { setFavoriteError(true); }
        finally { setBusy(false); }
    }
    const [sound, setSound] = useState('original');
    function startPractice(session) {
        const choices = { original:session.audioUrl, rain:PRACTICE_AUDIO.box_breathing,
            water:PRACTICE_AUDIO.body_scan, wind:PRACTICE_AUDIO.military_method, silence:null };
        setActiveSession({ ...session, audioUrl:choices[sound] });
    }
    const [durationMinutes, setDurationMinutes] = useState(3);

    useEffect(() => {
        api.getLibraryContent().then(result => {
            const library = result.data?.content || result.data;
            if (!library) return;
            const rows = Object.entries({ ...library.meditations, ...library.sleep_methods });
            if (rows.length) setSessions(rows.map(([id, entry]) => ({ title: id, titleText: entry.name, metaText: entry.description, color: SESSION_COLORS.accentMint, durationMin: 5, audioUrl: PRACTICE_AUDIO[id] || null })));
        });
        AsyncStorage.getItem('aura_user').then((stored) => {
            if (stored) setUser(JSON.parse(stored));
        });
    }, []);

    return (
        <ScrollView
            style={[styles.container, { backgroundColor: colors.bg }]}
            contentContainerStyle={[styles.content, { paddingTop: insets.top + Spacing.md }]}
        >
            <View style={styles.headerRow}>
                <Text style={[styles.pageTitle, { color: colors.textPrimary, marginBottom: 0 }]}>{t('meditations.title')}</Text>
                <TouchableOpacity
                    style={[styles.avatarBtn, { borderColor: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(16,185,129,0.35)' }]}
                    onPress={() => setSettingsVisible(true)}
                    activeOpacity={0.8}
                >
                    <Feather name="settings" size={19} color={colors.textPrimary}/>
                </TouchableOpacity>
            </View>
            <Text style={[styles.sectionLabel, { color: colors.textTertiary }]}>{copy.duration}</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 20 }}>
                {[1, 3, 5, 10].map(minutes => <TouchableOpacity key={minutes} accessibilityRole="button" accessibilityState={{ selected: minutes === durationMinutes }} onPress={() => setDurationMinutes(minutes)} style={{ paddingVertical: 13, flex: 1, alignItems: 'center', borderRadius: 12, backgroundColor: minutes === durationMinutes ? colors.primaryDim : colors.inputBg }}><Text style={{ color: minutes === durationMinutes ? colors.primary : colors.textSecondary }}>{minutes} min</Text></TouchableOpacity>)}
            </View>
            <Text style={[styles.sectionLabel,{color:colors.textTertiary}]}>{t('journal.sound')}</Text>
            <View style={{ flexDirection:'row', flexWrap:'wrap', gap:7, marginBottom:18 }}>
                {['original','rain','water','wind','silence'].map((id,i) => <TouchableOpacity key={id}
                    accessibilityRole="button" accessibilityState={{ selected:sound === id }} onPress={() => setSound(id)}
                    style={{ flexDirection:'row', gap:7, alignItems:'center', paddingHorizontal:12, minHeight:44,
                        backgroundColor:sound === id ? colors.primaryDim : colors.card, borderRadius:10, borderWidth:1,
                        borderColor:sound === id ? colors.primary : colors.border }}>
                    <Feather name={['music','cloud-rain','droplet','wind','volume-x'][i]} size={15} color={colors.textPrimary}/>
                    <Text style={{ color:colors.textPrimary }}>{t('journal.' + id)}</Text>
                </TouchableOpacity>)}
            </View>
            <Text style={[styles.safetyNote, { color: colors.textSecondary, backgroundColor: colors.inputBg, borderColor: colors.border }]}>
                {t('meditations.safety')}
            </Text>

            {/* Featured card */}
            <View style={[styles.featuredCard, { backgroundColor: SESSION_COLORS.accentMint + '15', borderColor: SESSION_COLORS.accentMint + '30' }]}>
                <View style={styles.featuredContent}>
                    <Text style={[styles.featuredLabel, { color: colors.primary }]}>{t('meditations.recommended')}</Text>
                    <Text style={[styles.featuredTitle, { color: colors.textPrimary }]}>{t('meditations.featuredTitle')}</Text>
                    <Text style={[styles.featuredDesc, { color: colors.textSecondary }]}>{t('meditations.featuredDesc')}</Text>
                    <TouchableOpacity
                        style={[styles.startBtn, { backgroundColor: SESSION_COLORS.accentMint }]}
                        activeOpacity={0.8}
                        onPress={() => startPractice({
                            title: t('meditations.featuredTitle'),
                            practice_id: 'box_breathing',
                            meta: t('meditations.featuredDesc'),
                            durationMin: durationMinutes,
                            color: SESSION_COLORS.accentMint,
                            audioUrl: PRACTICE_AUDIO.box_breathing
                        })}
                    >
                        <Text style={styles.startBtnText}>{t('meditations.start')}</Text>
                    </TouchableOpacity>
                </View>
                <Feather name="wind" size={39} color={colors.primary}/>
            </View>

            {/* Sessions */}
            <Text style={[styles.sectionLabel, { color: colors.textTertiary }]}>{t('meditations.explore')}</Text>

            {favoriteError && <Text accessibilityRole="alert" style={{ color:colors.textPrimary }}>{dailyCopy(locale).error}</Text>}
            {[...sessions].sort((a,b) => Number(favorites.includes(practiceId(b))) - Number(favorites.includes(practiceId(a)))).map((s) => (
                <View key={s.title} style={{ flexDirection:'row', alignItems:'center' }}>
                <TouchableOpacity
                    style={[styles.sessionCard, { flex:1 }, { backgroundColor: colors.card, borderColor: colors.border }]}
                    activeOpacity={0.8}
                    onPress={() => startPractice({
                        title: (s.titleText || t(`meditations.${s.title}`)),
                        practice_id: practiceId(s),
                        meta: (s.metaText || durationMinutes + ' min'),
                        durationMin: durationMinutes,
                        color: s.color,
                        audioUrl: s.audioUrl
                    })}
                >
                    <View style={[styles.sessionIcon, { backgroundColor: s.color + '20' }]}>
                        <Feather name={practiceId(s).includes('breathing') ? 'wind' : ['military_method','stimulus_control'].includes(practiceId(s)) ? 'moon' : 'headphones'} size={22} color={colors.primary}/>
                    </View>
                    <View style={styles.sessionText}>
                        <Text style={[styles.sessionTitle, { color: colors.textPrimary }]}>{(s.titleText || t(`meditations.${s.title}`))}</Text>
                        <Text style={[styles.sessionMeta, { color: colors.textSecondary }]}>{(s.metaText || durationMinutes + ' min')}</Text>
                    </View>
                    <View style={[styles.playBtn, { backgroundColor: colors.primaryDim }]}>
                        <Feather name="play" size={16} color={colors.primary}/>
                    </View>
                </TouchableOpacity>
                <TouchableOpacity disabled={busy} accessibilityRole="button"
                    accessibilityLabel={dailyCopy(locale).favorite + ' · ' + (s.titleText || t('meditations.' + s.title))}
                    accessibilityState={{ selected:favorites.includes(practiceId(s)) }}
                    style={{ padding:12 }} onPress={() => toggle(practiceId(s))}>
                    <Feather name="star" size={23} color={favorites.includes(practiceId(s)) ? colors.primary : colors.textTertiary} />
                </TouchableOpacity>
                </View>
            ))}

            {/* Breathing exercise */}
            <Text style={[styles.sectionLabel, { marginTop: Spacing.lg, color: colors.textTertiary }]}>{copy.practice}</Text>
            <TouchableOpacity accessibilityRole="button" onPress={() => startPractice({ practice_id: '478_breathing', title: '4 · 7 · 8', meta: copy.practice, durationMin: durationMinutes, color: colors.primary, audioUrl: PRACTICE_AUDIO['478_breathing'] })} style={[styles.sessionCard, { backgroundColor: colors.card, borderColor: colors.border }]}><Text style={{ color: colors.primary, fontSize: 18 }}>4 · 7 · 8</Text><Text style={{ color: colors.textSecondary }}>{copy.practice}</Text></TouchableOpacity>

            {activeSession && <MeditationPlayerModal
                visible={!!activeSession}
                session={activeSession}
                userId={user?.id}
                onClose={() => setActiveSession(null)}
            />}
            <SettingsModal visible={settingsVisible} onClose={() => setSettingsVisible(false)} />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    content: { padding: Spacing.md, paddingBottom: 32 },
    pageTitle: { ...Fonts.serif, fontSize: 33, marginBottom: Spacing.lg },
    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.lg },
    avatarBtn: { width: 40, height: 40, borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
    avatarText: { fontWeight: '700', color: '#fff', fontSize: 16 },
    sectionLabel: { ...Fonts.semibold, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, marginBottom: Spacing.sm },

    featuredCard: {
        borderRadius: Radius.xl, padding: Spacing.lg,
        flexDirection: 'row', alignItems: 'center',
        borderWidth: 1,
        marginBottom: Spacing.lg, overflow: 'hidden',
    },
    featuredContent: { flex: 1 },
    featuredLabel: { ...Fonts.semibold, fontSize: 10, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 6 },
    featuredTitle: { ...Fonts.bold, fontSize: 20, marginBottom: 6 },
    featuredDesc: { ...Fonts.regular, fontSize: 13, lineHeight: 20, marginBottom: Spacing.md },
    featuredEmoji: { fontSize: 64, marginLeft: Spacing.sm },
    safetyNote: { ...Fonts.regular, fontSize: 12, lineHeight: 18, padding: Spacing.sm, borderRadius: Radius.md, borderWidth: 1, marginBottom: Spacing.lg },
    startBtn: {
        borderRadius: Radius.full,
        paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, alignSelf: 'flex-start',
    },
    startBtnText: { ...Fonts.semibold, color: '#fff', fontSize: 13 },

    sessionCard: {
        borderRadius: Radius.lg,
        padding: Spacing.md, flexDirection: 'row', alignItems: 'center',
        marginBottom: Spacing.sm, borderWidth: 1, gap: Spacing.md,
    },
    sessionIcon: { width: 50, height: 50, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
    sessionEmoji: { fontSize: 26 },
    sessionText: { flex: 1 },
    sessionTitle: { ...Fonts.semibold, fontSize: 15 },
    sessionMeta: { ...Fonts.regular, fontSize: 12, marginTop: 2 },
    playBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    playBtnText: { fontSize: 14 },

    breatheCard: {
        borderRadius: Radius.lg,
        padding: Spacing.md, flexDirection: 'row', alignItems: 'center',
        borderWidth: 1, gap: Spacing.md,
    },
    breatheCircle: {
        width: 56, height: 56, borderRadius: 28,
        borderWidth: 2,
        alignItems: 'center', justifyContent: 'center',
    },
    breatheEmoji: { fontSize: 24 },
    breatheText: { flex: 1 },
    breatheTitle: { ...Fonts.semibold, fontSize: 15 },
    breatheDesc: { ...Fonts.regular, fontSize: 12, marginTop: 4 },
});
