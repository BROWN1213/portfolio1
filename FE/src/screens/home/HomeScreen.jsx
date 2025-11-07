// src/screens/home/HomeScreen.jsx
import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

const API_BASE = Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080';

export default function HomeScreen() {
  const navigation = useNavigation();

  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const goStockList = () => navigation.navigate('StockList');
  const goStockGraph = () => navigation.navigate('StockGraph', { title: '카카오' });
  const goLearning = () => navigation.navigate('Learning');

  useEffect(() => {
    let cancelled = false;
    async function fetchPortfolio() {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch(`${API_BASE}/portfolio`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();

        if (!cancelled) setPortfolio(json);
      } catch (e) {
        if (!cancelled) setError(e.message || '데이터 로드 실패');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchPortfolio();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      {/* 상단 타이틀 */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>자산</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollInner}
        showsVerticalScrollIndicator={false}
      >
        {/* 자산 카드 */}
        <View style={styles.assetCard}>
          {loading ? (
            <ActivityIndicator />
          ) : error ? (
            <Text style={{ color: '#d32f2f', fontWeight: '700' }}>{error}</Text>
          ) : portfolio ? (
            <>
              <View style={styles.rowTop}>
                <Text style={styles.muted}>총 자산</Text>
                <Text style={styles.boldBig}>
                  {portfolio.totalPortfolioValue?.toLocaleString()}원
                </Text>
                <Text style={[styles.muted, { marginLeft: 16 }]}>가용 자산</Text>
                <Text style={styles.boldBig}>
                  {portfolio.totalCash?.toLocaleString()}원
                </Text>
              </View>

              <View style={styles.rowBottom}>
                <Text style={styles.muted}>총 손익</Text>
                <Text
                  style={[
                    styles.mutedStrong,
                    { color: portfolio.totalProfitAndLoss >= 0 ? '#d32f2f' : '#2473ff' },
                  ]}
                >
                  {portfolio.totalProfitAndLoss.toLocaleString()}원
                </Text>
                <Text style={[styles.muted, { marginLeft: 16 }]}>평가 자산</Text>
                <Text style={styles.mutedStrong}>
                  {portfolio.totalAssetValue?.toLocaleString()}원
                </Text>
              </View>
            </>
          ) : null}
        </View>

        {/* 학습 미션 */}
        <SectionHeader title="학습 미션" />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
          {[
            '기초 단계\n학습 완료하기',
            '심화 단계\n학습 완료하기',
            '모의투자\n연습하기',
            '퀴즈 5연속\n정답 맞히기',
          ].map((t, i) => (
            <MissionItem key={i} title={t} />
          ))}
        </ScrollView>

        {/* 학습하기 버튼 */}
        <View style={{ marginTop: 18 }}>
          <TouchableOpacity
            style={styles.learnButton}
            onPress={goLearning}
            activeOpacity={0.8}
          >
            <Text style={styles.learnButtonText}>학습하기</Text>
          </TouchableOpacity>
        </View>

        {/* 모의투자 연습하기 */}
        <SectionHeader
          title="모의투자 연습하기"
          onPressTitle={goStockList}
          style={{ marginTop: 24 }}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
          {[
            { name: '카카오', price: '59,300', diff: '▼1,900' },
            { name: 'SK하이닉스', price: '59,300', diff: '▼1,900' },
          ].map((s, i) => (
            <StockCard key={i} {...s} />
          ))}
        </ScrollView>

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

/* ── 섹션 헤더 ─────────────────────────── */
function SectionHeader({ title, style, onPressTitle }) {
  return (
    <View style={[styles.sectionHeader, style]}>
      {onPressTitle ? (
        <TouchableOpacity onPress={onPressTitle} activeOpacity={0.7}>
          <Text style={[styles.sectionTitle]}>{title}</Text>
        </TouchableOpacity>
      ) : (
        <Text style={styles.sectionTitle}>{title}</Text>
      )}
      <Text style={styles.chevron}>›</Text>
    </View>
  );
}

/* ── 기타 컴포넌트 ─────────────────────── */
function MissionItem({ title }) {
  return (
    <View style={styles.missionItem}>
      <View style={styles.missionCircle} />
      <Text style={styles.missionText}>{title}</Text>
    </View>
  );
}

function StockCard({ name, price, diff }) {
  return (
    <View style={styles.stockCard}>
      <View style={styles.stockImage} />
      <Text style={styles.stockName}>{name}</Text>
      <View style={{ flexDirection: 'row', marginTop: 4 }}>
        <Text style={styles.stockPrice}>{price}</Text>
        <Text style={styles.stockDiff}>{'  '}{diff}</Text>
      </View>
    </View>
  );
}

/* ── 스타일 ───────────────────────────── */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { paddingTop: 24, paddingBottom: 14, alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#111' },

  scrollInner: { flexGrow: 1, paddingHorizontal: 16 },

  assetCard: {
    marginTop: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e9ecef',
    padding: 16,
    backgroundColor: '#fff',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 6 } },
      android: { elevation: 1 },
    }),
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' },
  rowBottom: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  muted: { color: '#9aa0a6', fontSize: 13 },
  mutedStrong: { color: '#9aa0a6', fontSize: 13, fontWeight: '700', marginLeft: 6 },
  boldBig: { fontSize: 17, fontWeight: '800', color: '#111', marginLeft: 6 },

  sectionHeader: { marginTop: 22, flexDirection: 'row', alignItems: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#111' },
  chevron: { marginLeft: 6, fontSize: 20, color: '#111', opacity: 0.7 },

  missionItem: { width: 120, alignItems: 'center', marginRight: 14 },
  missionCircle: {
    width: 84, height: 84, borderRadius: 42, backgroundColor: '#eee', marginBottom: 8,
  },
  missionText: { textAlign: 'center', color: '#333' },

  learnButton: {
    height: 48,
    backgroundColor: '#F4B400',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  learnButtonText: { color: '#fff', fontWeight: '800', fontSize: 16 },

  stockCard: {
    width: 210,
    marginRight: 14,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: '#eef0f2',
  },
  stockImage: { width: '100%', height: 130, borderRadius: 10, backgroundColor: '#ededed', marginBottom: 10 },
  stockName: { color: '#8b95a1', fontWeight: '700' },
  stockPrice: { fontSize: 16, fontWeight: '800', color: '#111' },
  stockDiff: { fontSize: 13, color: '#2473ff', fontWeight: '700' },
});
