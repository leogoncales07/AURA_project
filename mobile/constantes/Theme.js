// ─── Theme System ────────────────────────────────────────────────────────────
// Light tokens are mapped 1-to-1 from frontend/src/app/globals.css :root
// Dark  tokens are mapped 1-to-1 from frontend/src/app/globals.css [data-theme="dark"]

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const Colors = {
    light: {
        // Backgrounds — page is light gray, cards float as pure white
        bg:         '#F7F6F0',
        surface:    '#ffffff',
        surfaceAlt: '#f0f0f5',
        card:       '#ffffff',

        // Text
        textPrimary:   '#1C302B',
        textSecondary: '#40554E',
        textTertiary:  '#586861',
        textGhost:     '#aeaeb2',

        // Borders — visible enough to separate cards from bg
        border:  'rgba(0, 0, 0, 0.13)',
        divider: 'rgba(0, 0, 0, 0.09)',

        // Brand
        primary:    '#246049',
        primaryDim: '#E3EBE2',
        secondary:  '#427465',

        // Accents
        accentMint:  '#428269',
        accentBlue:  '#548591',
        accentPink:  '#BD6049',
        accentAmber: '#FFB340',

        // Tab bar
        tabBar:    '#ffffff',
        tabBorder: 'rgba(0, 0, 0, 0.12)',

        // Input / pill
        inputBg: '#EBEDE6',
    },

    dark: {
        // Backgrounds
        bg:         '#101C19',
        surface:    '#192A25',
        surfaceAlt: '#14241F',
        card:       '#1B2C27',

        // Text
        textPrimary:   '#f8fafc',
        textSecondary: 'rgba(248, 250, 252, 0.92)',
        textTertiary:  '#ACBEB5',
        textGhost:     'rgba(248, 250, 252, 0.55)',

        // Borders
        border:  'rgba(255, 255, 255, 0.18)',
        divider: 'rgba(255, 255, 255, 0.12)',

        // Brand
        primary:    '#97D5B6',
        primaryDim: '#253F36',
        secondary:  '#427465',

        // Accents
        accentMint:  '#428269',
        accentBlue:  '#548591',
        accentPink:  '#BD6049',
        accentAmber: '#FFB340',

        // Tab bar
        tabBar:    '#101C19',
        tabBorder: 'rgba(255,255,255,0.18)',

        // Input / pill
        inputBg: 'rgba(255, 255, 255, 0.05)',
    },
};

// Legacy export — defaults to dark (keeps existing screens unchanged until
// they opt into useTheme)
export const COLORS = Colors.dark;

// ─── Fonts ───────────────────────────────────────────────────────────────────
export const Fonts = {
    regular:  { fontFamily: 'System', fontWeight: '400' },
    medium:   { fontFamily: 'System', fontWeight: '500' },
    semibold: { fontFamily: 'System', fontWeight: '600' },
    bold:     { fontFamily: 'System', fontWeight: '700' },
    heavy:    { fontFamily: 'System', fontWeight: '800' },
    serif:    { fontFamily: 'serif', fontWeight: '400' },
};

// ─── Spacing / Radius ────────────────────────────────────────────────────────
export const Spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 };
export const Radius  = { sm: 8, md: 12, lg: 20, xl: 28, full: 9999 };

// ─── ThemeContext ─────────────────────────────────────────────────────────────
const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
    const [theme, setThemeState] = useState('dark');

    useEffect(() => {
        AsyncStorage.getItem('aura_theme').then((saved) => {
            if (saved === 'light' || saved === 'dark') {
                setThemeState(saved);
            }
        });
    }, []);

    const setTheme = useCallback((next) => {
        if (next !== 'light' && next !== 'dark') return;
        setThemeState(next);
        AsyncStorage.setItem('aura_theme', next);
    }, []);

    const toggleTheme = useCallback(() => {
        setThemeState((prev) => {
            const next = prev === 'dark' ? 'light' : 'dark';
            AsyncStorage.setItem('aura_theme', next);
            return next;
        });
    }, []);

    const colors = Colors[theme];

    return (
        <ThemeContext.Provider value={{ theme, setTheme, toggleTheme, colors }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const ctx = useContext(ThemeContext);
    if (!ctx) return { theme: 'dark', colors: Colors.dark, toggleTheme: () => {}, setTheme: () => {} };
    return ctx;
}
