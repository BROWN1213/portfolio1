import React, { useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

export default function LearningScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const title = route.params?.title || '카카오';

  const [tab, setTab] = useState('종목 정보'); // '종목 정보' | '기업 정보' | '매매 동향'

  return (
    <SafeAreaView style={s.wrap}>
      {/* ───────── Header ───────── */}
      <View style={s.header}>
        <TouchableOpacity style={s.menuBtn} onPress={() => navigation.goBack()}>
          <Text style={s.menuIcon}>≡</Text>
        </TouchableOpacity>

        <Text style={s.headerTitle}>{title}</Text>

        {/* 오른쪽 균형 맞추는 더미 영역 */}
        <View style={s.menuBtn} />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ───────── Pills Tabs ───────── */}
        <View style={s.pills}>
          {['종목 정보', '기업 정보', '매매 동향'].map((name) => {
            const selected = tab === name;
            return (
              <TouchableOpacity
                key={name}
                style={[s.pill, selected && s.pillSelected]}
                onPress={() => setTab(name)}
                activeOpacity={0.8}
              >
                <Text style={[s.pillText, selected && s.pillTextSelected]}>
                  {name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ───────── Summary Cards (KRX / NXT) ───────── */}
        <View style={s.summaryRow}>
          <SummaryCard
            title="KRX"
            price="59,300"
            sub="전일 대비 ▼1900 | -3.10%"
          />
          <SummaryCard
            title="NXT"
            price="59,200"
            sub="전일 대비 ▼2000 | -3.20%"
          />
        </View>

        {/* ───────── Chart Area (placeholder) ───────── */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>제목</Text>
          <View style={s.chartCard}>
            <View style={s.chartHeader} />
            <View style={s.chartBody}>
              <Text style={s.chartPlaceholder}>실제 주식 그래프 연동</Text>
            </View>
          </View>
        </View>

        {/* ───────── List Area ───────── */}
        <View style={[s.section, { marginTop: 18 }]}>
          <Text style={s.sectionTitle}>제목</Text>
          <View style={s.listCard}>
            {[
              { name: 'Elynn Lee', email: 'email@fakedomain.net' },
              { name: 'Oscar Dum', email: 'email@fakedomain.net' },
              { name: 'Jane Doe', email: 'email@fakedomain.net' },
            ].map((u, i) => (
              <View key={i} style={s.rowItem}>
                <View style={s.avatar} />
                <View style={{ flex: 1 }}>
                  <Text style={s.rowName}>{u.name}</Text>
                  <Text style={s.rowEmail}>{u.email}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/* ───────────────────────────── Sub: Summary Card ───────────────────────────── */
function SummaryCard({ title, price, sub }) {
  return (
    <View style={s.summaryCard}>
      <Text style={s.summaryTitle}>{title}</Text>
      <Text style={s.summaryPrice}>{price}</Text>
      <Text style={s.summarySub}>{sub}</Text>
    </View>
  );
}

/* ─────────────────────────────────── Styles ────────────────────────────────── */
const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#fff' },

  /* Header */
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  menuIcon: { fontSize: 22, color: '#111' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '800', color: '#111' },

  /* Pills */
  pills: { flexDirection: 'row', gap: 8, marginTop: 10 },
  pill: {
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f1f3f5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillSelected: { backgroundColor: '#111' },
  pillText: { color: '#111', fontWeight: '700' },
  pillTextSelected: { color: '#fff' },

  /* Summary cards */
  summaryRow: { flexDirection: 'row', gap: 12, marginTop: 14 },
  summaryCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 12,
    padding: 14,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
      android: { elevation: 1 },
    }),
  },
  summaryTitle: { fontSize: 12, fontWeight: '700', color: '#6b7785', marginBottom: 6 },
  summaryPrice: { fontSize: 26, fontWeight: '800', color: '#111' },
  summarySub: { marginTop: 6, color: '#2b66ff', fontSize: 13, fontWeight: '700' },

  /* Sections */
  section: { marginTop: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#6b7785', marginBottom: 10 },

  /* Chart placeholder */
  chartCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
    overflow: 'hidden',
  },
  chartHeader: {
    height: 40,
    borderBottomWidth: 1,
    borderBottomColor: '#eef0f2',
    backgroundColor: '#fff',
  },
  chartBody: {
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8fbff',
  },
  chartPlaceholder: {
    fontSize: 16,
    fontWeight: '800',
    color: '#2b66ff',
    opacity: 0.9,
  },

  /* List */
  listCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
    paddingVertical: 6,
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f3f5',
  },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#e5e9ef', marginRight: 12 },
  rowName: { fontSize: 15, fontWeight: '700', color: '#111' },
  rowEmail: { fontSize: 13, color: '#8b95a1', marginTop: 2 },
});
