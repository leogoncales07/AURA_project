import { activityWindows, dailyCopy } from '../../../frontend/src/lib/daily.mjs';
import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import Svg, { Polyline, Circle, Line } from 'react-native-svg';
import { useTheme } from '../../constantes/Theme';
import { weeklyReportStats, dateLocale, formatDay } from '../../lib/progress-utils.mjs';
import { Card, Heading, Muted, EntryRow, Action } from './ui';
export default function Overview({ entries, copy, locale, today, onOpen, onJourney }) {
  const { colors } = useTheme();
  const daily = dailyCopy(locale);
  const windows = activityWindows(entries, today);
  const week = weeklyReportStats(entries.filter(entry => entry.kind === 'mood').map(entry => entry.record), new Date(today + 'T12:00:00'));
  const month = entries.filter(entry => entry.day.startsWith(today.slice(0, 7)));
  const sleep = new Map([...month].reverse().filter(entry => entry.kind === 'sleep').map(entry => [entry.day, Number(entry.record.hours)]));
  const avgSleep = sleep.size ? ([...sleep.values()].reduce((sum, value) => sum + value, 0) / sleep.size).toFixed(1) + ' h' : '—';
  const [test, setTest] = useState('WHO-5');
  const series = entries.filter(entry => entry.kind === 'assessment' && (entry.record.questionnaire === 'PSS' ? 'PSS-10' : entry.record.questionnaire) === test).slice(0, 8).reverse();
  const max = { 'WHO-5': 100, 'PHQ-9': 27, 'GAD-7': 21, 'PSS-10': 40 }[test];
  const start = new Date(today + 'T12:00:00'); start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  return <View><Card><Heading>{daily.previous}</Heading>
    {windows.map(({days,current,previous}) => <View key={days} style={{ marginTop:14, gap:6 }}>
      <Muted>{days === 7 ? daily.week : daily.month}</Muted>
      <Text style={{ color:colors.textPrimary, fontSize:20 }}>{previous} → {current}  ({current > previous ? '+' : ''}{current - previous})</Text>
    </View>)}</Card><Card><Muted>{copy.week}</Muted><Text style={{ color: colors.textPrimary, fontSize: 46, marginVertical: 16 }}>{week.avgMood == null ? '—' : `${week.avgMood}%`}</Text><View style={{ flexDirection: 'row', gap: 10, height: 140 }}>{week.chartData.map((value, index) => { const date = new Date(start); date.setDate(start.getDate() + index); return <View key={index} style={{ flex: 1, alignItems: 'center', gap: 6 }}><View style={{ flex: 1, width: '100%', backgroundColor: colors.inputBg, justifyContent: 'flex-end', borderRadius: 5, overflow: 'hidden' }}><View style={{ height: `${value || 0}%`, backgroundColor: colors.primary }} /></View><Text style={{ color: colors.textSecondary, fontSize: 9 }}>{value == null ? '—' : `${value}%`}</Text><Text style={{ color: colors.textSecondary, fontSize: 9 }}>{date.toLocaleDateString(dateLocale(locale), { weekday: 'short' })}</Text></View>; })}</View></Card>
    <Muted style={{ marginBottom: 12 }}>{copy.month}</Muted><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>{[[copy.activeDays, new Set(month.map(entry => entry.day)).size], [copy.avgSleep, avgSleep], [copy.practices, month.filter(entry => entry.kind === 'meditation').length], [copy.streak, week.streak]].map(([label, value]) => <View key={label} style={{ width: '48%', padding: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 16 }}><Text style={{ color: colors.primary, fontSize: 28, marginBottom: 9 }}>{value}</Text><Muted>{label}</Muted></View>)}</View>
    <Card><Heading>{copy.scoreHistory}</Heading><Muted>{copy.scoreHint}</Muted><ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 18 }}>{['WHO-5', 'PHQ-9', 'GAD-7', 'PSS-10'].map(id => <TouchableOpacity key={id} accessibilityRole="button" accessibilityState={{ selected: test === id }} onPress={() => setTest(id)} style={{ padding: 12, borderRadius: 9, marginRight: 6, backgroundColor: test === id ? colors.primaryDim : colors.inputBg }}><Text style={{ color: test === id ? colors.primary : colors.textSecondary, fontSize: 12 }}>{id}</Text></TouchableOpacity>)}</ScrollView>
      {series.length ? <><Svg height={130} width="100%" viewBox="0 0 400 130" accessible accessibilityLabel={`${test}: ${series.map(entry => entry.record.total_score).join(', ')}`}><Line x1={12} y1={116} x2={388} y2={116} stroke={colors.border} /><Polyline fill="none" stroke={colors.primary} strokeWidth={3} points={series.map((entry, index) => `${series.length === 1 ? 200 : 12 + index * 376 / (series.length - 1)},${116 - entry.record.total_score / max * 100}`).join(' ')} />{series.map((entry, index) => <Circle key={entry.id} cx={series.length === 1 ? 200 : 12 + index * 376 / (series.length - 1)} cy={116 - entry.record.total_score / max * 100} r={4} fill={colors.primary} />)}</Svg>{[...series].reverse().map(entry => <TouchableOpacity key={entry.id} accessibilityRole="button" onPress={() => onOpen(entry)} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 13, borderBottomWidth: .5, borderColor: colors.border }}><Muted>{formatDay(entry.day, locale)}</Muted><Text style={{ color: colors.primary, fontWeight: '600' }}>{entry.record.total_score} / {max}</Text></TouchableOpacity>)}</> : <Muted>{copy.noData}</Muted>}
    </Card><Heading>{copy.recent}</Heading><Card>{entries.slice(0, 5).map(entry => <EntryRow key={entry.id} entry={entry} copy={copy} locale={locale} onOpen={onOpen} />)}{!entries.length && <Muted>{copy.emptyHint}</Muted>}<View style={{ marginTop: 16 }}><Action secondary onPress={() => onJourney('all')}>{copy.viewJourney}</Action></View></Card>
  </View>;
}
