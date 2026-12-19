import { View, Text, TouchableOpacity } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../constantes/Theme';

export function Landscape({ children, night = false }) {
  const { theme } = useTheme();
  const dark = night || theme === 'dark';
  return <LinearGradient colors={dark ? ['#12233f','#234756'] : ['#104840','#297365']}
    style={{ borderRadius: 26, padding: 21, overflow: 'hidden', marginBottom: 18 }}>
    <Svg pointerEvents="none" style={{ position:'absolute', right:0, top:0 }} width="155" height="130" viewBox="0 0 155 130">
      {[54,39,24].map((r,i) => <Circle key={r} cx="106" cy="43" r={r} fill={dark ? '#d9eeff' : '#ffe6ad'} opacity={[.06,.12,.92][i]} />)}
      {dark && <Circle cx="116" cy="35" r="21" fill="#243e56" />}
      <Path d="M0 106 Q50 88 69 70 T155 66 V130 H0Z" fill="#66b6ae" opacity=".34" />
      <Path d="M0 125 Q52 80 94 93 T155 77 V130 H0Z" fill="#86cfb6" opacity=".44" />
      <Path d="M0 114 Q53 126 86 108 T155 105 V130 H0Z" fill="#153f48" opacity=".65" />
    </Svg>
    {children}
  </LinearGradient>;
}

export function ChoiceRow({ values, value, onChange, label, disabled, inverse = false }) {
  const { colors } = useTheme();
  return <View style={{ flexDirection:'row', gap:6, marginVertical:10 }}>
    {values.map(n => <TouchableOpacity key={n} accessibilityRole="button"
      accessibilityLabel={label + ' ' + n + '/10'} accessibilityState={{ selected:n === value }}
      disabled={disabled} onPress={() => onChange(n)}
      style={{ flex:1, minHeight:46, borderRadius:15, alignItems:'center', justifyContent:'center',
        backgroundColor:n === value ? '#b9f4d8' : inverse ? '#ffffff24' : colors.inputBg }}>
      <Text style={{ fontSize:18, fontWeight:'600', color:n === value ? '#103c32' : inverse ? '#fff' : colors.textPrimary }}>{n}</Text>
    </TouchableOpacity>)}
  </View>;
}

export function DailyAction({ onPress, children, icon = 'arrow-right', disabled }) {
  const { colors } = useTheme();
  return <TouchableOpacity accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={{ flexDirection:'row', gap:10, padding:15, minHeight:50, alignItems:'center', borderRadius:16, backgroundColor:colors.primaryDim, opacity: disabled ? .5 : 1 }}>
    <Text style={{ flex:1, color:colors.textPrimary, fontSize:16, fontWeight:'600' }}>{children}</Text>
    <Feather name={icon} size={19} color={colors.textPrimary} />
  </TouchableOpacity>;
}
