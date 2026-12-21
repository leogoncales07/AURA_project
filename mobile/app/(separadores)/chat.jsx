import { Feather } from '@expo/vector-icons';
import { dailyCopy } from '../../../frontend/src/lib/daily.mjs';
import { useState, useEffect, useRef, useCallback } from 'react';
import {
    View, Text, TextInput, TouchableOpacity, FlatList,
    StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform,
    Dimensions, Pressable, Alert
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BlurView } from 'expo-blur';

import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing, interpolate } from 'react-native-reanimated';
import { api } from '../../lib/api';
import { useI18n } from '../../i18n';
import { COLORS, useTheme, Fonts, Spacing, Radius } from '../../constantes/Theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');
const SIDEBAR_WIDTH = width * 0.78;

export default function ChatScreen() {
    const { t, locale } = useI18n();
    const { theme, colors } = useTheme();
    const isDark = theme === 'dark';
    const insets = useSafeAreaInsets();
    
    // Core state
    const [userId, setUserId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [share, setShare] = useState(false);
    const [input, setInput] = useState('');
    const [failed, setFailed] = useState(false);
    const [opening, setOpening] = useState(false);
    const version = useRef(0);
    const [sending, setSending] = useState(false);
    
    // Multi-thread state
    const [threads, setThreads] = useState([]);
    const [historyError, setHistoryError] = useState('');
    const [messagesError, setMessagesError] = useState('');
    const [currentThreadId, setCurrentThreadId] = useState(null);
    useEffect(() => { setShare(false); }, [currentThreadId]);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    
    const listRef = useRef(null);

    // Sidebar animation
    const sidebarAnim = useSharedValue(0); // 0 = closed, 1 = open

    useEffect(() => {
        sidebarAnim.value = withTiming(sidebarOpen ? 1 : 0, { duration: 280, easing: Easing.bezier(0.25, 0.1, 0.25, 1) });
    }, [sidebarOpen, sidebarAnim]);

    const sidebarStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: interpolate(sidebarAnim.value, [0, 1], [SIDEBAR_WIDTH, 0]) }],
    }));

    const scrimStyle = useAnimatedStyle(() => ({
        opacity: sidebarAnim.value,
        pointerEvents: sidebarAnim.value > 0.01 ? 'auto' : 'none',
    }));

    const loadThreadMessages = useCallback(async (uid, threadId) => {
        const request = ++version.current;
        setOpening(true);
        setFailed(false);
        setInput('');
        setCurrentThreadId(threadId);
        setSidebarOpen(false);
        setMessagesError('');
        setMessages([]); // Clear visually while loading
        const { data, error } = await api.getConversationMessages(uid, threadId);
        if (request !== version.current) return;
        setOpening(false);
        if (error) { setMessagesError(error); return; }
        if (data?.messages) {
            const mapped = data.messages.map((c, i) => ({
                id: String(i),
                role: c.role,
                content: c.message,
            }));
            setMessages(mapped);
        }
    }, []);

    const loadThreads = useCallback(async (uid, initial = false) => {
        setHistoryError('');
        const { data, error } = await api.getConversations(uid, 50);
        if (error) { setHistoryError(error); return; }
        if (data?.conversations) {
            setThreads(data.conversations);
            // Auto load first thread if multiple exist
            if (data.conversations.length > 0 && initial && version.current === 0) {
                loadThreadMessages(uid, data.conversations[0].id);
            }
        }
    }, [loadThreadMessages]);

    useEffect(() => {
        AsyncStorage.getItem('aura_user').then((stored) => {
            if (stored) {
                const user = JSON.parse(stored);
                setUserId(user.id);
                loadThreads(user.id, true);
            }
        });
    }, [loadThreads]);

    const handleNewChat = () => {
        version.current++;
        setOpening(false);
        setFailed(false);
        setInput('');
        setShare(false);
        setCurrentThreadId(null);
        setMessages([]);
        setMessagesError('');
        setSidebarOpen(false);
    };

    const handleDeleteThread = async (threadId) => {
        const result = await api.deleteConversation(userId, threadId);
        if (result.error) { Alert.alert(t('common.error')); return; }
        setThreads(prev => prev.filter(t => t.id !== threadId));
        if (currentThreadId === threadId) {
            handleNewChat();
            setSidebarOpen(true); // Keep sidebar open since we deleted the active one
        }
    };

    const handleSend = async () => {
        const text = input.trim();
        if (!text || sending || opening || !userId || messagesError) return;
        version.current++;
        setFailed(false);

        const userMsg = { id: String(Date.now()), role: 'user', content: text };
        setMessages((prev) => [...prev, userMsg]);
        setInput('');
        setShare(false);
        setSending(true);

        try {
            const { data } = await api.chat(userId, text, currentThreadId, locale, share);
            if (!data?.response) throw Error();
            if (!currentThreadId && data.conversation_id) {
                setCurrentThreadId(data.conversation_id);
                loadThreads(userId);
            }
            setMessages(prev => [...prev, { id:userMsg.id + '-reply', role:'assistant', content:data.response }]);
        } catch {
            setMessages(prev => prev.filter(message => message.id !== userMsg.id));
            setInput(text);
            setFailed(true);
        } finally { setSending(false); }
    };

    const renderMessage = ({ item }) => (
        <View style={[styles.msgRow, item.role === 'user' ? styles.msgRowRight : styles.msgRowLeft]}>
            {item.role === 'assistant' && (
                <View style={styles.botAvatar}>
                    <Text style={styles.botAvatarText}>A</Text>
                </View>
            )}
            
            {item.role === 'user' ? (
                <View style={[styles.bubbleWrap, styles.bubbleWrapRight]}>
                    <View style={[styles.bubble, styles.bubbleUser,{ backgroundColor:'#245947' }]}>
                        <Text selectable style={[styles.bubbleTextUser,{color:'white'}]}>{item.content}</Text>
                    </View>
                </View>
            ) : (
                // Bot Bubble - Glass
                <View style={[styles.bubbleWrap, styles.bubbleWrapLeft]}>
                    <View style={[styles.bubble,styles.bubbleBot,{ backgroundColor:colors.card, borderColor:colors.border }]}>
                        <Text selectable style={[styles.bubbleTextBot,{ color:colors.textPrimary }]}>{item.content}</Text>
                    </View>
                </View>
            )}
        </View>
    );

    return (
        <View style={[styles.root, { backgroundColor: colors.bg }]}>
            <KeyboardAvoidingView
                style={styles.keyboardView}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                {/* Header */}
                <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.divider, paddingTop: insets.top + Spacing.sm }]}>
                    <View style={styles.headerLeft}>
                        <View style={[styles.botAvatar, { backgroundColor: colors.primaryDim, borderColor: colors.primary }]}>
                            <Text style={[styles.botAvatarText, { color: colors.primary }]}>A</Text>
                        </View>
                        <View>
                            <Text style={[styles.botName, { color: colors.textPrimary }]}>{t('chat.botName')}</Text>
                            <Text style={[styles.botStatus, { color: colors.accentMint }]}>● {t('chat.botStatus')}</Text>
                        </View>
                    </View>
                    <TouchableOpacity style={[styles.historyBtn, { backgroundColor: colors.inputBg, borderColor: colors.border }]} disabled={sending} accessibilityLabel={t("journal.history")} onPress={() => setSidebarOpen(!sidebarOpen)}>
                        <Feather name="menu" size={21} color={colors.textPrimary}/>
                    </TouchableOpacity>
                </View>

                <View style={[styles.aiDisclosure, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
                    <Text style={[styles.aiDisclosureTitle, { color: colors.textPrimary }]}>{t('chat.disclosureTitle')}</Text>
                    <Text style={[styles.aiDisclosureText, { color: colors.textSecondary }]}>{t('chat.disclosure')}</Text>
                </View>

                {/* Messages */}
                <FlatList
                    ref={listRef}
                    data={messages}
                    renderItem={renderMessage}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.messageList}
                    onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            {opening ? <ActivityIndicator color={colors.primary}/> : <Feather name="message-circle" size={32} color={colors.primary}/>}
                            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>{t('chat.botName')}</Text>
                            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{messagesError || historyError ? t('common.loadFailed') : t('chat.emptyState')}</Text>
                            {!!messagesError && <TouchableOpacity onPress={() => loadThreadMessages(userId, currentThreadId)} style={styles.retryButton}>
                                <Text style={{ color: colors.primary }}>{t('common.retry')}</Text>
                            </TouchableOpacity>}
                        </View>
                    }
                    ListFooterComponent={
                        sending ? (
                            <View style={styles.msgRowLeft}>
                                <View style={[styles.botAvatar, { backgroundColor: colors.primaryDim, borderColor: colors.primary }]}>
                                    <Text style={[styles.botAvatarText, { color: colors.primary }]}>A</Text>
                                </View>
                                <BlurView intensity={40} tint="dark" style={[styles.bubble, styles.bubbleBot, styles.typingBubble]}>
                                    <Text style={styles.typingDots}>• • •</Text>
                                </BlurView>
                            </View>
                        ) : null
                    }
                />

                <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{ checked: share }}
                    disabled={sending} onPress={() => setShare(value => !value)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 }}>
                    <Feather name={share ? 'check-square' : 'square'} size={19} color={colors.primary} />
                    <Text style={{ flex: 1, color: colors.textSecondary, fontSize: 12 }}>{dailyCopy(locale).share}</Text>
                </TouchableOpacity>
                {failed && <Text accessibilityRole="alert" style={{ color:colors.textPrimary,padding:12 }}>{t('journal.unsent')}</Text>}
                <View style={[styles.inputArea, { backgroundColor: colors.surface, borderTopColor: colors.divider, paddingBottom: insets.bottom + Spacing.sm }]}>
                    <TextInput
                        style={[styles.input, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
                        placeholder={t('chat.placeholder')}
                        placeholderTextColor={colors.textTertiary}
                        value={input}
                        onChangeText={setInput}
                        onSubmitEditing={handleSend}
                        returnKeyType="send"
                        editable={!sending}
                        multiline
                    />
                    <TouchableOpacity
                        style={[styles.sendBtnWrap, (!input.trim() || sending) && styles.sendBtnDisabled]}
                        onPress={handleSend}
                        disabled={!input.trim() || sending}
                    >
                        <View style={[styles.sendBtn, {backgroundColor:"#245947"}]}>
                            {sending ? (
                                <ActivityIndicator color="#fff" size="small" />
                            ) : (
                                <Text style={styles.sendBtnText}>↑</Text>
                            )}
                        </View>
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>

            {/* Scrim overlay — tap to close sidebar */}
            <Animated.View style={[styles.scrim, scrimStyle]}>
                <Pressable style={StyleSheet.absoluteFill} onPress={() => setSidebarOpen(false)} />
            </Animated.View>

            {/* Sliding Sidebar */}
            <Animated.View style={[styles.sidebar, { paddingTop: insets.top + Spacing.md, paddingBottom: insets.bottom + Spacing.md, backgroundColor: colors.surface, borderLeftColor: colors.border }, sidebarStyle]}>
                <View style={styles.sidebarInner}>
                    {/* Sidebar Header */}
                    <View style={styles.sidebarHeader}>
                        <Text style={[styles.sidebarTitle, { color: colors.textPrimary }]}>{t('journal.history')}</Text>
                        <TouchableOpacity onPress={() => setSidebarOpen(false)} style={[styles.closeBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)' }]}>
                            <Text style={[styles.closeBtnText, { color: colors.textPrimary }]}>✕</Text>
                        </TouchableOpacity>
                    </View>

                    {/* New Chat Button */}
                    <TouchableOpacity style={styles.newChatCard} onPress={handleNewChat}>

                        <Text style={[styles.newChatText,{color:colors.primary}]}>+ {t('journal.newChat')}</Text>
                    </TouchableOpacity>

                    {/* Thread List */}
                    {!!historyError && <View style={styles.historyError}>
                        <Text style={{ color: colors.textSecondary, textAlign: 'center' }}>{t('common.loadFailed')}</Text>
                        <TouchableOpacity onPress={() => loadThreads(userId)} style={styles.retryButton}>
                            <Text style={{ color: colors.primary }}>{t('common.retry')}</Text>
                        </TouchableOpacity>
                    </View>}
                    <FlatList
                        data={threads}
                        keyExtractor={(item) => String(item.id)}
                        renderItem={({ item }) => (
                            <View style={[styles.threadCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)' }, currentThreadId === item.id && styles.threadCardActive]}>
                                <TouchableOpacity 
                                    style={{ flex: 1, padding: Spacing.sm, paddingHorizontal: Spacing.md }}
                                    onPress={() => loadThreadMessages(userId, item.id)}
                                >
                                    <Text style={[styles.threadTitle, { color: colors.textSecondary }, currentThreadId === item.id && styles.threadTitleActive]} numberOfLines={1}>
                                        {item.title || t('journal.history')}
                                    </Text>
                                    <Text style={[styles.threadDate, { color: colors.textTertiary }]}>{new Date(item.updatedAt || item.updated_at).toLocaleDateString()}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity 
                                    style={{ padding: Spacing.sm, justifyContent: 'center' }}
                                    accessibilityLabel={t('journal.delete')}
                                    onPress={() => Alert.alert(t('journal.confirmDelete'), item.title, [
                                        { text:t('common.cancel'), style:'cancel' },
                                        { text:t('journal.delete'), style:'destructive', onPress:() => handleDeleteThread(item.id) },
                                    ])}
                                    activeOpacity={0.7}
                                >
                                    <Feather name="trash-2" size={18} color={colors.textSecondary}/>
                                </TouchableOpacity>
                            </View>
                        )}
                        contentContainerStyle={styles.threadList}
                        showsVerticalScrollIndicator={false}
                    />
                </View>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1 },
    keyboardView: { flex: 1 },

    ambientBlob: {
        position: 'absolute',
        width: width * 1.5,
        height: height * 0.5,
        borderRadius: 9999,
        transform: [{ scale: 1.5 }],
    },

    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        padding: Spacing.md,
        borderBottomWidth: 1,
        zIndex: 10,
    },
    headerLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    botName: { ...Fonts.serif, fontWeight: '500', fontSize: 18, letterSpacing: 0.5 },
    botStatus: { ...Fonts.semibold, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 },
    aiDisclosure: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderBottomWidth: 1 },
    aiDisclosureTitle: { ...Fonts.semibold, fontSize: 12, marginBottom: 2 },
    aiDisclosureText: { ...Fonts.regular, fontSize: 11, lineHeight: 16 },

    botAvatar: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: COLORS.primaryDim,
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: COLORS.primary,
    },
    botAvatarText: { ...Fonts.bold, color: COLORS.primary, fontSize: 18 },

    historyBtn: {
        width: 44, height: 44, borderRadius: 22,
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 1,
    },
    historyBtnIcon: { fontSize: 20 },

    messageList: { padding: Spacing.md, paddingBottom: Spacing.xl },

    emptyState: { alignItems: 'center', marginTop: height * 0.15 },
    emptyEmoji: { fontSize: 64, marginBottom: Spacing.md },
    emptyTitle: { ...Fonts.serif, fontSize: 28, marginBottom: Spacing.xs },
    emptyText: { ...Fonts.regular, fontSize: 15, textAlign: 'center' },
    historyError: { alignItems: 'center', padding: Spacing.md, gap: Spacing.sm },
    retryButton: { padding: Spacing.sm },

    msgRow: { flexDirection: 'row', marginBottom: Spacing.md, alignItems: 'flex-end', gap: Spacing.sm },
    msgRowLeft: { justifyContent: 'flex-start' },
    msgRowRight: { justifyContent: 'flex-end' },

    bubbleWrap: {
        maxWidth: '80%',
        borderRadius: Radius.xl,
        overflow: 'hidden',
    },
    bubbleWrapLeft: { borderBottomLeftRadius: 4 },
    bubbleWrapRight: { borderBottomRightRadius: 4 },

    bubble: { padding: Spacing.md },
    bubbleUser: {
        // LinearGradient applied automatically over this
    },
    bubbleBot: {
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderWidth: 1, borderColor: COLORS.border,
    },
    
    bubbleTextUser: { ...Fonts.regular, color: '#fff', fontSize: 16, lineHeight: 22 },
    bubbleTextBot: { ...Fonts.regular, color: COLORS.textPrimary, fontSize: 16, lineHeight: 24 },

    typingBubble: { paddingVertical: Spacing.sm, paddingHorizontal: Spacing.lg },
    typingDots: { ...Fonts.heavy, color: COLORS.textSecondary, letterSpacing: 4, fontSize: 18 },

    inputArea: {
        flexDirection: 'row', alignItems: 'flex-end',
        padding: Spacing.md,
        borderTopWidth: 1,
        gap: Spacing.sm,
    },
    input: {
        flex: 1,
        borderRadius: Radius.xl,
        paddingHorizontal: Spacing.md,
        paddingTop: Spacing.md,
        paddingBottom: Spacing.md,
        fontSize: 16,
        maxHeight: 120,
        ...Fonts.regular,
        borderWidth: 1,
    },
    sendBtnWrap: {
        width: 48, height: 48, borderRadius: 24, overflow: 'hidden'
    },
    sendBtn: {
        flex: 1, alignItems: 'center', justifyContent: 'center',
    },
    sendBtnDisabled: { opacity: 0.5 },
    sendBtnText: { ...Fonts.heavy, color: '#fff', fontSize: 24, marginBottom: 4 },

    /* Sidebar Styles */
    scrim: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.5)',
        zIndex: 90,
    },
    sidebar: {
        position: 'absolute',
        top: 0, bottom: 0, right: 0,
        width: SIDEBAR_WIDTH,
        zIndex: 100,
        overflow: 'hidden',
        borderLeftWidth: 1,
        borderLeftColor: 'rgba(255,255,255,0.08)',
    },
    sidebarInner: {
        flex: 1,
        padding: Spacing.md,
    },
    sidebarHeader: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: Spacing.lg,
    },
    sidebarTitle: { ...Fonts.bold, fontSize: 20, color: COLORS.textPrimary },
    closeBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 18 },
    closeBtnText: { color: COLORS.textPrimary, fontSize: 14, ...Fonts.bold },

    newChatCard: {
        padding: Spacing.md, borderRadius: Radius.md,
        borderWidth: 1, borderColor: COLORS.primary,
        alignItems: 'center', justifyContent: 'center',
        marginBottom: Spacing.md, overflow: 'hidden'
    },
    newChatText: { ...Fonts.semibold, color: COLORS.primary, fontSize: 14 },

    threadList: { paddingBottom: 80 },
    threadCard: {
        flexDirection: 'row', alignItems: 'center',
        borderRadius: Radius.md,
        backgroundColor: 'rgba(255,255,255,0.05)',
        marginBottom: Spacing.xs, borderWidth: 1, borderColor: 'transparent',
    },
    threadCardActive: {
        backgroundColor: 'rgba(16,185,129,0.1)',
        borderColor: 'rgba(16,185,129,0.3)',
    },
    threadTitle: { ...Fonts.medium, color: COLORS.textSecondary, fontSize: 14, marginBottom: 2 },
    threadTitleActive: { color: COLORS.primary, ...Fonts.bold },
    threadDate: { ...Fonts.regular, color: COLORS.textTertiary, fontSize: 11 },
});
