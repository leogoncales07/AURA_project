import { Stack } from 'expo-router';
import { COLORS } from '../../constantes/Theme';

export default function AuthLayout() {
    return (
        <Stack
            screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: COLORS.bg },
                animation: 'slide_from_right',
            }}
        />
    );
}
