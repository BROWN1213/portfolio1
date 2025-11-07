// src/components/common/LineChartCard.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Platform, ActivityIndicator } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Path, Circle } from 'react-native-svg';

/**
 * API 베이스 주소
 * - iOS 시뮬레이터: http://localhost:8080
 * - Android 에뮬레이터: http://10.0.2.2:8080   (중요)
 */
const API_BASE = Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080';

/**
 * props
 * - title:   카드 상단 제목 (예: 'AAPL 1D')
 * - symbol?: string        ← 이 값이 있으면 API 호출하여 라인차트(종가) 자동 렌더
 * - tf?:     string        ← timeframe (기본 '1d')
 * - limit?:  number        ← 가져올 캔들 수 (기본 60)
 * - mode?:   string        ← API 모드 (기본 'live')
 * - data?:   number[]      ← (선택) 직접 데이터 주면 그대로 그림 (API 미호출)
 * - labels?: string[]      ← (선택) x축 라벨
 * - footer?: string        ← (선택) 카드 하단 설명
 * - height?: number        ← 그래프 높이, default 220
 */
export default function LineChartCard({
                                        title = '제목',
                                        symbol,
                                        tf = '1d',
                                        limit = 60,
                                        mode = 'live',
                                        data: dataProp,
                                        labels: labelsProp,
                                        footer,
                                        height = 220,
                                      }) {
  const [data, setData] = useState(dataProp || []);
  const [labels, setLabels] = useState(labelsProp || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /** ----- API 호출 (symbol이 주어진 경우에만) ----- */
  useEffect(() => {
    let cancelled = false;

    async function fetchCandles() {
      if (!symbol || dataProp?.length) return; // dataProp이 있으면 API 호출 안 함

      try {
        setLoading(true);
        setError(null);

        const url = `${API_BASE}/market/candles?symbol=${encodeURIComponent(
          symbol
        )}&tf=${encodeURIComponent(tf)}&limit=${limit}&mode=${encodeURIComponent(mode)}`;

        const res = await fetch(url);
        if (!res.ok) {
          const txt = await res.text();
          throw new Error(`HTTP ${res.status} ${txt}`);
        }
        const json = await res.json();
        // 응답 예시:
        // [{ "ts": "2025-06-15T09:00:00Z", "open": 170, "high": 172.5, "low": 169, "close": 172, "volume": 1500000 }, ...]

        const closes = json.map((c) => Number(c.close));
        const xlabels =
          tf === '1d'
            ? json.map((c) => formatDate(c.ts)) // 1일봉이면 날짜
            : json.map((c) => formatTime(c.ts)); // 그 외엔 시간 위주

        if (!cancelled) {
          setData(closes);
          setLabels(xlabels);
        }
      } catch (e) {
        if (!cancelled) setError(e.message || '데이터를 불러오지 못했습니다.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchCandles();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol, tf, limit, mode, API_BASE]);

  /** ----- 차트 path 계산 ----- */
  const W = 320; // viewBox width (비율 기준)
  const H = height;
  const P = 16;

  const { pathD, dots } = useMemo(() => {
    const arr = dataProp?.length ? dataProp : data;
    if (!arr?.length) return { pathD: '', dots: [] };

    const min = Math.min(...arr);
    const max = Math.max(...arr);
    const span = max - min || 1;

    const innerW = W - P * 2;
    const innerH = H - P * 2;
    const stepX = innerW / Math.max(1, arr.length - 1);

    const toX = (i) => P + stepX * i;
    const toY = (v) => P + innerH - ((v - min) / span) * innerH;

    let d = '';
    const ds = [];
    arr.forEach((v, i) => {
      const x = toX(i);
      const y = toY(v);
      ds.push({ x, y });
      d += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
    });

    return { pathD: d, dots: ds };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, dataProp, H, W]);

  const xLabels = labelsProp?.length ? labelsProp : labels;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>

      <View style={[styles.chartArea, { height }]}>
        {loading ? (
          <ActivityIndicator />
        ) : error ? (
          <Text style={{ color: '#d32f2f', fontWeight: '700' }}>{error}</Text>
        ) : (
          <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
            <Defs>
              <LinearGradient id="ln" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#2B66FF" stopOpacity="1" />
                <Stop offset="100%" stopColor="#2B66FF" stopOpacity="0.12" />
              </LinearGradient>
            </Defs>

            {pathD ? (
              <>
                {/* 영역 fill */}
                <Path
                  d={`${pathD} L ${W - P} ${H - P} L ${P} ${H - P} Z`}
                  fill="url(#ln)"
                  stroke="none"
                />
                {/* 라인 */}
                <Path d={pathD} stroke="#2B66FF" strokeWidth="3" fill="none" />
                {/* 마지막 점 강조 */}
                {dots.length > 0 && (
                  <Circle cx={dots[dots.length - 1].x} cy={dots[dots.length - 1].y} r="5" fill="#2B66FF" />
                )}
              </>
            ) : null}
          </Svg>
        )}
      </View>

      {/* x축 라벨 */}
      {xLabels?.length ? (
        <View style={styles.xrow}>
          {xLabels.map((l, idx) => (
            <Text key={`${l}-${idx}`} style={styles.xlabel}>
              {l}
            </Text>
          ))}
        </View>
      ) : null}

      {!!footer && <Text style={styles.footer}>{footer}</Text>}
    </View>
  );
}

/* ---- 유틸 ---- */
function formatDate(ts) {
  try {
    const d = new Date(ts);
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${m}/${day}`;
  } catch {
    return '';
  }
}
function formatTime(ts) {
  try {
    const d = new Date(ts);
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  } catch {
    return '';
  }
}

const styles = StyleSheet.create({
  card: {
    marginTop: 6,
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E8EBEF',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 6 } },
      android: { elevation: 1 },
    }),
  },
  title: { fontSize: 16, fontWeight: '900', color: '#111', marginBottom: 10 },
  chartArea: {
    borderRadius: 12, borderWidth: 1, borderColor: '#EFF2F5',
    alignItems: 'center', justifyContent: 'center', marginBottom: 8,
    backgroundColor: '#F7FAFF',
  },
  xrow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6, marginTop: 4 },
  xlabel: { fontSize: 11, color: '#6b7280' },
  footer: { marginTop: 6, fontSize: 12, color: '#6b7280', fontWeight: '700' },
});
