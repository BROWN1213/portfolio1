import React, { useLayoutEffect, useRef, useState, useEffect, useMemo } from "react";
import {
  SafeAreaView, View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Animated, Platform, Modal, ActivityIndicator
} from "react-native";
import Svg, { Polyline, Defs, LinearGradient, Stop, Rect } from "react-native-svg";
import TradeSheet from "../../components/common/TradeSheet";

/* ───────── 유틸 ───────── */
const pad2 = (n) => (n < 10 ? `0${n}` : `${n}`);
const scale = (val, inMin, inMax, outMin, outMax) => {
  if (inMax === inMin) return outMin;
  return outMin + ((val - inMin) * (outMax - outMin)) / (inMax - inMin);
};

export default function StockGraphScreen({ navigation, route }) {
  /* ===== 헤더 ===== */
  const headerTitle = route?.params?.title ?? route?.params?.name ?? "카카오";
  useLayoutEffect(() => navigation.setOptions?.({ title: headerTitle }), [navigation, headerTitle]);

  /* ===== 가격 요약(상단 카드) ===== */
  const price = route?.params?.price ?? 59300;
  const diffAbs = Math.abs(route?.params?.diffAbs ?? 1900);
  const isDown = (route?.params?.diffAbs ?? -1) < 0;
  const diffPct = route?.params?.diffPct ?? 3.1;

  /* ===== 거래 바텀시트 ===== */
  const sheetRef = useRef(null);

  /* ===== 토스트 ===== */
  const [toastMsg, setToastMsg] = useState("");
  const [toastVisible, setToastVisible] = useState(false);
  const toastOp = useRef(new Animated.Value(0)).current;
  const toastTimer = useRef(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setToastVisible(true);
    Animated.timing(toastOp, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => {
      Animated.timing(toastOp, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => {
        setToastVisible(false);
        setToastMsg("");
      });
    }, 2000);
  };
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  /* ===== 그래프 데이터 상태 ===== */
  // chartData: [{ label: "11/23", value: 51200 }, ...]
  const [chartData, setChartData] = useState([]);
  const [chartLoading, setChartLoading] = useState(false);
  const [chartDateLabel, setChartDateLabel] = useState(""); // "YYYY-MM-DD HH:mm"

  // 최초 진입시 로드
  useEffect(() => {
    const now = new Date();
    fetchGraphFor(now);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** 실제 연동 지점: fetchGraphFor(datetime) */
  const fetchGraphFor = async (datetime) => {
    setChartLoading(true);
    setChartDateLabel(
      `${datetime.getFullYear()}-${pad2(datetime.getMonth() + 1)}-${pad2(datetime.getDate())} ${pad2(datetime.getHours())}:${pad2(datetime.getMinutes())}`
    );

    // ---- 모의 데이터(1초 지연) ----
    await new Promise((r) => setTimeout(r, 1000));
    const base = 48000 + Math.round(Math.random() * 6000);
    const gen = Array.from({ length: 8 }).map((_, i) => {
      const d = new Date(datetime);
      d.setDate(d.getDate() - (7 - i));
      const jitter = Math.round((Math.sin((i / 7) * Math.PI) * 4000) + (Math.random() * 2000 - 1000));
      return {
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        value: Math.max(30000, base + jitter),
      };
    });
    setChartData(gen);
    setChartLoading(false);
  };

  /* ===== 날짜 변경 모달 + 확인 팝업 ===== */
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingDateTime, setPendingDateTime] = useState(null);

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(now.getDate());
  const [hour, setHour] = useState(now.getHours() % 12 || 12);
  const [minute, setMinute] = useState(now.getMinutes());
  const [ampm, setAmpm] = useState(now.getHours() >= 12 ? "PM" : "AM");

  const weeks = useMemo(() => ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"], []);
  const monthName = (m) =>
    ["January","February","March","April","May","June","July","August","September","October","November","December"][m];

  const openDateModal = () => setDateModalOpen(true);
  const closeDateModal = () => setDateModalOpen(false);

  const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
  const firstDow = new Date(viewYear, viewMonth, 1).getDay();
  const dim = daysInMonth(viewYear, viewMonth);
  const goPrevMonth = () => {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); }
    else setViewMonth(m => m - 1);
  };
  const goNextMonth = () => {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); }
    else setViewMonth(m => m + 1);
  };

  // 달력 모달 "확인" → 확인 팝업
  const onConfirmDatePick = () => {
    const h24 = ampm === "PM" ? (hour % 12) + 12 : hour % 12;
    const dt = new Date(viewYear, viewMonth, selectedDate, h24, minute, 0, 0);
    setPendingDateTime(dt);
    closeDateModal();
    setConfirmOpen(true);
  };

  // 확인 팝업 "확인" → 실제 그래프 갱신
  const onConfirmGo = async () => {
    setConfirmOpen(false);
    if (!pendingDateTime) return;
    await fetchGraphFor(pendingDateTime);
    showToast("그래프가 업데이트되었습니다.");
    setPendingDateTime(null);
  };

  const onCancelConfirm = () => {
    setConfirmOpen(false);
    setPendingDateTime(null);
  };

  /* ===== 라인 차트 좌표 계산 ===== */
  const CHART_W = 310;
  const CHART_H = 180;
  const PADDING = 10;

  const polyPoints = useMemo(() => {
    if (!chartData?.length) return "";
    const vals = chartData.map(d => d.value);
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    const stepX = (CHART_W - PADDING * 2) / (chartData.length - 1);

    return chartData.map((d, i) => {
      const x = PADDING + i * stepX;
      const y = scale(d.value, minV, maxV, CHART_H - PADDING, PADDING); // 값이 클수록 위
      return `${x},${y}`;
    }).join(" ");
  }, [chartData]);

  /* ===== UI ===== */
  return (
    <SafeAreaView style={s.wrap}>
      <ScrollView contentContainerStyle={s.inner} showsVerticalScrollIndicator={false}>
        {/* 상단 타이틀 */}
        <Text style={s.pageTitle}>{headerTitle}</Text>

        {/* 칩 */}
        <View style={s.pills}>
          {["종목 정보","기업 정보","매매 동향"].map((t,i)=>(
            <View key={t} style={[s.pill, i===0 && s.pillOn]}>
              <Text style={[s.pillTx, i===0 && s.pillTxOn]}>{t}</Text>
            </View>
          ))}
        </View>

        {/* 요약 카드 */}
        <View style={s.twoCols}>
          <StatCard
            market="KRX"
            price={price.toLocaleString()}
            diff={`전일 대비 ${isDown ? "▼" : "▲"}${diffAbs.toLocaleString()} | ${isDown ? "-" : "+"}${diffPct.toFixed(2)}%`}
          />
          <StatCard market="NXT" price="59,200" diff="전일 대비 ▼ 2,000 | -3.25%" />
        </View>

        {/* 그래프 카드 */}
        <View style={s.chartCard}>
          <Text style={s.chartTitle}>제목</Text>

          <View style={s.chartArea}>
            <Svg width="100%" height="100%" viewBox={`0 0 ${CHART_W} ${CHART_H}`}>
              <Defs>
                <LinearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor="#2b66ff" stopOpacity="1" />
                  <Stop offset="100%" stopColor="#2b66ff" stopOpacity="0.15" />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width={CHART_W} height={CHART_H} fill="transparent" />
              {polyPoints ? (
                <Polyline
                  points={polyPoints}
                  fill="none"
                  stroke="#2b66ff"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ) : null}
            </Svg>

            {chartLoading && (
              <View style={s.chartLoading}>
                <ActivityIndicator size="small" color="#2b66ff" />
                <Text style={s.chartLoadingTx}>그래프 불러오는 중...</Text>
              </View>
            )}
          </View>

          {/* 축 라벨 */}
          <View style={s.xaxis}>
            {(chartData.length ? chartData : [
              {label:"11/23"},{label:"24"},{label:"25"},{label:"26"},{label:"27"},{label:"28"},{label:"29"},{label:"30"}
            ]).map((d, idx)=>(
              <Text key={`${d.label}-${idx}`} style={s.xaxisTx}>{d.label}</Text>
            ))}
          </View>

          {!!chartDateLabel && <Text style={s.dateHint}>기준 시점: {chartDateLabel}</Text>}
        </View>

        {/* 액션 영역 */}
        <TouchableOpacity style={s.primaryBtn} activeOpacity={0.9} onPress={() => sheetRef.current?.open()}>
          <Text style={s.primaryBtnTx}>거래하기</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.primaryBtn} activeOpacity={0.9} onPress={openDateModal}>
          <Text style={s.primaryBtnTx}>날짜 변경하기</Text>
        </TouchableOpacity>

        <View style={{ height: 12 }} />
      </ScrollView>

      {/* 완료 토스트 */}
      {toastVisible && (
        <Animated.View style={[s.toast,{opacity:toastOp}]}>
          <Text style={s.toastTx}>{toastMsg}</Text>
        </Animated.View>
      )}

      {/* 거래 바텀시트 */}
      <TradeSheet
        ref={sheetRef}
        onDone={(mode)=>showToast(mode==='매수' ? "구매가 완료되었습니다." : "판매가 완료되었습니다.")}
      />

      {/* 날짜 선택 모달 */}
      <Modal transparent visible={dateModalOpen} animationType="fade" statusBarTranslucent>
        <View style={s.modalBackdrop} />
        <View style={s.dateModal}>
          {/* 헤더: 월/년 네비 */}
          <View style={s.dateHeader}>
            <TouchableOpacity onPress={goPrevMonth} style={s.navBtn}><Text style={s.navBtnTxt}>‹</Text></TouchableOpacity>
            <View style={{ flexDirection:"row", alignItems:"center" }}>
              <Text style={s.dateHeaderTitle}>{monthName(viewMonth)}  </Text>
              <Text style={s.dateHeaderTitle}>{viewYear}</Text>
            </View>
            <TouchableOpacity onPress={goNextMonth} style={s.navBtn}><Text style={s.navBtnTxt}>›</Text></TouchableOpacity>
          </View>

          {/* 요일 */}
          <View style={s.weekRow}>
            {weeks.map((w) => (<Text key={w} style={s.weekText}>{w}</Text>))}
          </View>

          {/* 날짜 그리드 */}
          <View style={s.grid}>
            {Array.from({ length: firstDow }).map((_, i) => (
              <View key={`empty-${i}`} style={s.cellEmpty} />
            ))}
            {Array.from({ length: dim }).map((_, i) => {
              const d = i + 1;
              return (
                <TouchableOpacity
                  key={d}
                  onPress={() => setSelectedDate(d)}
                  style={[s.cell, selectedDate === d && s.cellSelected]}
                  activeOpacity={0.85}
                >
                  <Text style={[s.cellText, selectedDate === d && s.cellTextSelected]}>{d}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* 시간 선택 */}
          <View style={s.timeRow}>
            <Text style={s.timeLabel}>Time</Text>

            <View style={s.timeBox}>
              <TouchableOpacity onPress={() => setHour(h => (h % 12) + 1)} activeOpacity={0.8}>
                <Text style={s.timeText}>{pad2(hour)}</Text>
              </TouchableOpacity>
              <Text style={s.timeColon}>:</Text>
              <TouchableOpacity onPress={() => setMinute(m => (m + 1) % 60)} activeOpacity={0.8}>
                <Text style={s.timeText}>{pad2(minute)}</Text>
              </TouchableOpacity>
            </View>

            <View style={s.ampmWrap}>
              <TouchableOpacity
                onPress={() => setAmpm("AM")}
                style={[s.ampmBtn, ampm === "AM" && s.ampmActive]}
                activeOpacity={0.85}
              >
                <Text style={[s.ampmText, ampm === "AM" && s.ampmTextActive]}>AM</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setAmpm("PM")}
                style={[s.ampmBtn, ampm === "PM" && s.ampmActive]}
                activeOpacity={0.85}
              >
                <Text style={[s.ampmText, ampm === "PM" && s.ampmTextActive]}>PM</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 버튼 */}
          <View style={s.modalBtns}>
            <TouchableOpacity style={[s.modalBtn, s.modalBtnPrimary]} onPress={onConfirmDatePick}>
              <Text style={[s.modalBtnTxt, { color: "#fff" }]}>확인</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.modalBtn} onPress={closeDateModal}>
              <Text style={s.modalBtnTxt}>취소</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 확인 팝업 */}
      <Modal transparent visible={confirmOpen} animationType="fade" statusBarTranslucent>
        <View style={s.modalBackdrop} />
        <View style={s.confirmModal}>
          <Text style={s.confirmTitle}>해당 날짜로{"\n"}넘어가시겠습니까?</Text>
          <View style={s.confirmBtns}>
            <TouchableOpacity style={[s.confirmBtn, s.confirmOk]} onPress={onConfirmGo}>
              <Text style={[s.confirmTxt, { color: "#111" }]}>확인</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.confirmBtn} onPress={onCancelConfirm}>
              <Text style={s.confirmTxt}>취소</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

/* ── 소컴포넌트 ─────────────────────── */
function StatCard({ market, price, diff }) {
  return (
    <View style={s.stat}>
      <Text style={s.market}>{market}</Text>
      <Text style={s.priceLg}>{price}</Text>
      <Text style={s.diff}>{diff}</Text>
    </View>
  );
}

/* ── 스타일 ───────────────────────── */
const s = StyleSheet.create({
  wrap:{ flex:1, backgroundColor:"#fff" },
  inner:{ padding:16, paddingBottom:24 },

  pageTitle:{ fontSize:22, fontWeight:"900", textAlign:"center", color:"#111", marginBottom:14 },

  pills:{ flexDirection:"row", justifyContent:"center", marginBottom:16 },
  pill:{ paddingHorizontal:14, height:34, borderRadius:17, backgroundColor:"#EEEFF1", justifyContent:"center", marginHorizontal:6 },
  pillOn:{ backgroundColor:"#111" },
  pillTx:{ fontWeight:"700", color:"#111" },
  pillTxOn:{ color:"#fff" },

  twoCols:{ flexDirection:"row", gap:12, marginBottom:12 },
  stat:{
    flex:1, padding:16, borderRadius:14, backgroundColor:"#fff",
    borderWidth:1, borderColor:"#E8EBEF",
    ...Platform.select({
      ios:{ shadowColor:"#000", shadowOpacity:0.06, shadowRadius:8, shadowOffset:{ width:0, height:4 } },
      android:{ elevation:1 },
    }),
  },
  market:{ fontSize:12, color:"#6b7280", fontWeight:"700", marginBottom:6 },
  priceLg:{ fontSize:30, fontWeight:"900", color:"#111", marginBottom:6 },
  diff:{ fontSize:12, fontWeight:"700", color:"#1f6fff" },

  chartCard:{
    marginTop:6, padding:14, borderRadius:16, backgroundColor:"#fff",
    borderWidth:1, borderColor:"#E8EBEF",
    ...Platform.select({
      ios:{ shadowColor:"#000", shadowOpacity:0.05, shadowRadius:10, shadowOffset:{ width:0, height:6 } },
      android:{ elevation:1 },
    }),
  },
  chartTitle:{ fontSize:16, fontWeight:"900", color:"#111", marginBottom:10 },
  chartArea:{
    height:240, borderRadius:12, borderWidth:1, borderColor:"#EFF2F5",
    alignItems:"center", justifyContent:"center", marginBottom:8, overflow:"hidden"
  },
  chartLoading:{ position:"absolute", left:0, right:0, top:0, bottom:0, alignItems:"center", justifyContent:"center" },
  chartLoadingTx:{ marginTop:8, fontSize:12, color:"#2b66ff", fontWeight:"700" },

  xaxis:{ flexDirection:"row", justifyContent:"space-between", paddingHorizontal:6 },
  xaxisTx:{ fontSize:11, color:"#6b7280" },
  dateHint:{ marginTop:6, color:"#6b7280", fontSize:12, fontWeight:"700" },

  primaryBtn:{
    marginTop:18, height:56, borderRadius:12,
    backgroundColor:"#F4B400", alignItems:"center", justifyContent:"center",
  },
  primaryBtnTx:{ color:"#fff", fontSize:16, fontWeight:"900" },

  toast:{
    position:"absolute", top:"40%", left:24, right:24,
    padding:20, borderRadius:14, backgroundColor:"#fff", alignItems:"center",
    ...Platform.select({
      ios:{ shadowColor:"#000", shadowOpacity:0.15, shadowRadius:12, shadowOffset:{ width:0, height:6 } },
      android:{ elevation:6 },
    }),
  },
  toastTx:{ fontSize:16, fontWeight:"900", color:"#111", textAlign:"center" },

  modalBackdrop:{ ...StyleSheet.absoluteFillObject, backgroundColor:"rgba(0,0,0,0.45)" },
  dateModal:{
    position:"absolute", left:20, right:20, top:"28%",
    backgroundColor:"#fff", borderRadius:20, padding:16,
    ...Platform.select({ ios:{shadowColor:"#000",shadowOpacity:0.15,shadowRadius:18,shadowOffset:{width:0,height:10}},
      android:{elevation:8} }),
  },
  dateHeader:{ flexDirection:"row", alignItems:"center", justifyContent:"space-between", marginBottom:6 },
  dateHeaderTitle:{ fontSize:18, fontWeight:"800", color:"#111" },
  navBtn:{ paddingHorizontal:10, paddingVertical:6, borderRadius:8 },
  navBtnTxt:{ fontSize:22, fontWeight:"800", color:"#111" },

  weekRow:{ flexDirection:"row", justifyContent:"space-between", marginTop:6, marginBottom:4, paddingHorizontal:2 },
  weekText:{ width:36, textAlign:"center", color:"#6b7280", fontWeight:"700" },

  grid:{ flexDirection:"row", flexWrap:"wrap", justifyContent:"space-between", paddingVertical:4 },
  cellEmpty:{ width:36, height:36, marginVertical:6 },
  cell:{ width:36, height:36, borderRadius:18, alignItems:"center", justifyContent:"center", marginVertical:6 },
  cellSelected:{ backgroundColor:"#F4B400" },
  cellText:{ color:"#111", fontWeight:"700" },
  cellTextSelected:{ color:"#fff", fontWeight:"900" },

  timeRow:{ flexDirection:"row", alignItems:"center", marginTop:6 },
  timeLabel:{ fontSize:18, fontWeight:"900", color:"#1a365d", marginRight:10 },
  timeBox:{ flexDirection:"row", alignItems:"center", backgroundColor:"#e9eef7", borderRadius:10, paddingHorizontal:12, paddingVertical:8, marginRight:8 },
  timeText:{ fontSize:18, fontWeight:"900", color:"#1f2a44" },
  timeColon:{ fontSize:18, fontWeight:"900", marginHorizontal:6, color:"#1f2a44" },
  ampmWrap:{ flexDirection:"row", gap:8 },
  ampmBtn:{ paddingVertical:8, paddingHorizontal:14, borderRadius:10, backgroundColor:"#e9eef7" },
  ampmActive:{ backgroundColor:"#fff", borderWidth:1, borderColor:"#d2dae6" },
  ampmText:{ fontSize:14, fontWeight:"800", color:"#2a3345" },
  ampmTextActive:{ color:"#111" },

  modalBtns:{ flexDirection:"row", gap:10, marginTop:12 },
  modalBtn:{ flex:1, height:44, borderRadius:10, borderWidth:1, borderColor:"#d2d6dc", alignItems:"center", justifyContent:"center" },
  modalBtnPrimary:{ backgroundColor:"#111", borderColor:"#111" },
  modalBtnTxt:{ fontSize:16, fontWeight:"800", color:"#111" },

  confirmModal:{
    position:"absolute", left:24, right:24, top:"38%",
    backgroundColor:"#fff", borderRadius:16, paddingTop:22, paddingBottom:8, paddingHorizontal:14,
    ...Platform.select({ ios:{shadowColor:"#000",shadowOpacity:0.15,shadowRadius:18,shadowOffset:{width:0,height:10}},
      android:{elevation:8} }),
  },
  confirmTitle:{ fontSize:20, fontWeight:"900", color:"#111", textAlign:"center", marginBottom:12 },
  confirmBtns:{ flexDirection:"row", borderTopWidth:1, borderTopColor:"#eceff3" },
  confirmBtn:{ flex:1, height:46, alignItems:"center", justifyContent:"center" },
  confirmOk:{ borderRightWidth:1, borderRightColor:"#eceff3", backgroundColor:"#f7f7f9" },
  confirmTxt:{ fontSize:16, fontWeight:"800", color:"#6b7280" },
});
