import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

const API_BASE = 'http://10.0.2.2:8080';
// ⚠️ iOS 시뮬레이터는 localhost OK
// ⚠️ Android 에뮬레이터는 http://10.0.2.2:8080 로 바꿔야 함

export default function StockListScreen() {
  const navigation = useNavigation();
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStocks = async () => {
    try {
      setLoading(true);
      setError(null);

      // TODO: symbols를 원하는 대로 바꿔주세요
      const res = await fetch(`${API_BASE}/market/quotes?symbols=AAPL,NVDA,035720:KS`);
      const data = await res.json();

      // 응답 -> 화면에서 쓸 데이터 형태로 변환
      const mapped = data.map((it, idx) => ({
        id: `${it.symbol}-${idx}`,
        code: it.symbol,
        name: it.symbol,   // 실제라면 코드 → 한글명 매핑 필요
        market: 'Market',
        price: it.price,
        diffAbs: it.change,
        diffPct: it.change_rate,
      }));
      setStocks(mapped);
    } catch (e) {
      console.warn('Fetch stocks error', e);
      setError('종목 데이터를 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStocks();
  }, []);

  const onPressRow = (item) => {
    navigation.navigate('Practice', {
      code: item.code,
      name: item.name,
      market: item.market,
      price: item.price,
      diffAbs: item.diffAbs,
      diffPct: item.diffPct,
    });
  };

  const Row = ({ item }) => (
    <TouchableOpacity style={s.row} activeOpacity={0.75} onPress={() => onPressRow(item)}>
      {/* LEFT */}
      <View style={s.leftWrap}>
        <View style={s.logoCircle}>
          <Text style={s.logoText}>{item.name}</Text>
        </View>
        <View>
          <View style={s.nameLine}>
            <Text style={s.name}>{item.name}</Text>
            <View style={s.badge}><Text style={s.badgeText}>{item.market}</Text></View>
          </View>
          <Text style={s.code}>{item.code}</Text>
        </View>
      </View>

      {/* RIGHT */}
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={s.price}>{item.price.toLocaleString()}</Text>
        <Text
          style={[
            s.diff,
            { color: item.diffAbs >= 0 ? '#d32f2f' : '#2b66ff' }, // 상승=빨강, 하락=파랑
          ]}
        >
          {item.diffAbs >= 0 ? '▲' : '▼'} {Math.abs(item.diffAbs).toLocaleString()} |{" "}
          {item.diffPct.toFixed(2)}%
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={s.wrap}>
      {/* 헤더 */}
      <View style={s.header}>
        <Text style={s.headerTitle}>종목 탐색</Text>
      </View>

      {loading && (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" />
        </View>
      )}

      {error && (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text>{error}</Text>
        </View>
      )}

      {!loading && !error && (
        <FlatList
          data={stocks}
          keyExtractor={(it) => it.id}
          renderItem={Row}
          ItemSeparatorComponent={() => <View style={s.divider} />}
          contentContainerStyle={s.listInner}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#fff' },

  /* header */
  header: { paddingTop: 8, paddingBottom: 10, alignItems: 'center' },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#111' },

  /* list container */
  listInner: { paddingHorizontal: 16, paddingBottom: 24 },

  /* row */
  row: {
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leftWrap: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logoCircle: {
    width: 54, height: 54, borderRadius: 27,
    backgroundColor: '#FFD400', alignItems: 'center', justifyContent: 'center',
  },
  logoText: { fontSize: 12, fontWeight: '800', color: '#111' },
  nameLine: { flexDirection: 'row', alignItems: 'center' },
  name: { fontSize: 18, fontWeight: '900', color: '#111', marginRight: 8 },
  badge: {
    backgroundColor: '#FFD400',
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
  },
  badgeText: { fontSize: 12, fontWeight: '900', color: '#111' },
  code: { marginTop: 4, color: '#9aa0a6', fontSize: 13 },

  price: { fontSize: 18, fontWeight: '900', color: '#2b66ff' },
  diff: { marginTop: 4, fontSize: 13, fontWeight: '700' },

  divider: { height: 1, backgroundColor: '#f1f3f5' },
});
