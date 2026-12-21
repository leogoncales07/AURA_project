import { View, Text, TouchableOpacity } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';

import { Feather } from '@expo/vector-icons';
import { useTheme } from '../constantes/Theme';

export function Landscape({ children, night = false }) {
  const { theme } = useTheme();
  const dark = night || theme === 'dark';
  return <View style={{ backgroundColor: dark ? '#203D39' : '#194D40', borderRadius:18, padding:19, overflow:'hidden', marginBottom:14 }}>
    <Svg pointerEvents="none" style={{ position:'absolute', right:0, top:0 }} width={104} height={95} viewBox="0 0 104 95">
      {night ? <>
        <Path d="M66 14 A24 24 0 1 0 89 47 A29 29 0 0 1 66 14" fill="#F2D898"/>
        <Circle cx="37" cy="27" r="1.7" fill="#F3EBD3"/><Circle cx="88" cy="22" r="2" fill="#F3EBD3"/>
        <Path d="M0 85 Q22 55 60 69 T112 62" fill="none" stroke="#90B6A6" strokeWidth="1.4"/>
        <Path d="M16 91 Q42 63 69 77 T114 71" fill="none" stroke="#90B6A6" strokeWidth="1.4"/>
      </> : <>
        <Path d="M112 12 Q60 28 32 91 M84 25 Q76 60 58 76" fill="none" stroke="#D3DFB9" strokeWidth="1.3"/>
        <Path d="M84 25 Q50 28 42 5 Q76 3 84 25 M59 46 Q26 50 18 31 Q42 26 59 46 M43 71 Q21 77 5 61 Q23 53 43 71" fill="#89AD8C"/>
        <Path d="M80 41 Q108 42 98 68 Q80 63 80 41 M69 61 Q90 67 83 90 Q63 78 69 61 M57 46 Q46 35 33 37" fill="#D9DCA7"/>
      </>}
    </Svg>
    {children}
  </View>;
}

export function ChoiceRow({ values, value, onChange, label, disabled, inverse = false }) {
  const { colors } = useTheme();
  return <View style={{ flexDirection:'row', gap:6, marginVertical:10 }}>
    {values.map(n => <TouchableOpacity key={n} accessibilityRole="button"
      accessibilityLabel={label + ' ' + n + '/10'} accessibilityState={{ selected:n === value }}
      disabled={disabled} onPress={() => onChange(n)}
      style={{ flex:1, minHeight:46, borderRadius:9, alignItems:'center', justifyContent:'center',
        backgroundColor:n === value ? '#EFDBA8' : inverse ? '#ffffff24' : colors.inputBg }}>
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
