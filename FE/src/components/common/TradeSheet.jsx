// src/components/common/TradeSheet.jsx
import React, {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
  useEffect,
  useCallback,
} from "react";
import {
  Modal,
  Animated,
  Dimensions,
  TouchableWithoutFeedback,
  TouchableOpacity,
  View,
  Text,
  StyleSheet,
  Platform,
} from "react-native";

const { height: H } = Dimensions.get("window");
const SHEET_H = Math.min(640, H * 0.9);

const TradeSheet = forwardRef(function TradeSheet({ onDone }, ref) {
  const [visible, setVisible] = useState(false);
  const y = useRef(new Animated.Value(SHEET_H)).current;
  const dim = useRef(new Animated.Value(0)).current;

  const [mode, setMode] = useState("매수");
  const [price] = useState(50000);
  const [qty] = useState(2);

  const animateOpen = useCallback(() => {
    Animated.parallel([
      Animated.timing(y, { toValue: 0, duration: 260, useNativeDriver: true }),
      Animated.timing(dim, { toValue: 1, duration: 260, useNativeDriver: true }),
    ]).start();
  }, [y, dim]);

  const animateClose = useCallback((cb) => {
    Animated.parallel([
      Animated.timing(y, { toValue: SHEET_H, duration: 220, useNativeDriver: true }),
      Animated.timing(dim, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start(() => {
      setVisible(false);
      cb && cb();
    });
  }, [y, dim]);

  const open = useCallback(() => {
    if (visible) return;         // 중복 오픈 방지
    setVisible(true);            // 먼저 Modal 띄우고
    // 애니메이션은 아래 useEffect가 감지해서 시작
  }, [visible]);

  const close = useCallback((cb) => {
    if (!visible) return;
    animateClose(cb);
  }, [visible, animateClose]);

  const handleAction = useCallback(() => {
    close(() => onDone?.(mode));
  }, [close, onDone, mode]);

  useImperativeHandle(ref, () => ({ open, close }), [open, close]);

  // ✔ Modal이 실제로 보이기 시작할 때 애니메이션 시작
  useEffect(() => {
    if (visible) {
      y.setValue(SHEET_H);
      dim.setValue(0);
      animateOpen();
    } else {
      // 닫힌 뒤 초기화 (다음 오픈을 위해)
      y.setValue(SHEET_H);
      dim.setValue(0);
    }
  }, [visible, animateOpen, y, dim]);

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => close()}
    >
      <TouchableWithoutFeedback onPress={() => close()}>
        <Animated.View style={[styles.dim, { opacity: dim }]} />
      </TouchableWithoutFeedback>

      <Animated.View style={[styles.sheet, { height: SHEET_H, transform: [{ translateY: y }] }]}>
        <TouchableOpacity activeOpacity={0.9} onPress={() => close()}>
          <View style={styles.handleWrap}><View style={styles.handle} /></View>
        </TouchableOpacity>

        <View style={styles.tabs}>
          {["매수", "매도"].map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.tab, mode === t && styles.tabOn]}
              onPress={() => setMode(t)}
              activeOpacity={0.9}
            >
              <Text style={[styles.tabTx, mode === t && styles.tabTxOn]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.row}>
          <View style={styles.badge}><Text style={styles.badgeTx}>지정가 ▾</Text></View>
          <View style={styles.priceBox}>
            <Text style={styles.priceTx}>{price.toLocaleString()}</Text>
            <Text style={styles.sub}>원</Text>
          </View>
          <View style={styles.qtyBox}>
            <Text style={styles.priceTx}>{qty}</Text>
            <Text style={styles.sub}>주</Text>
          </View>
        </View>

        <View style={styles.totalRow}>
          <Text style={styles.totalLb}>주문 금액</Text>
          <Text style={styles.totalVal}>{(price * qty).toLocaleString()}원</Text>
        </View>

        <View style={styles.keypad}>
          {["1","2","3","4","5","6","7","8","9","0","⌫"].map((k) => (
            <View key={k} style={styles.key}><Text style={styles.keyTx}>{k}</Text></View>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: mode === "매수" ? "#F4B400" : "#111" }]}
          onPress={handleAction}
          activeOpacity={0.95}
        >
          <Text style={styles.actionTx}>{mode === "매수" ? "구매" : "판매"}</Text>
        </TouchableOpacity>
      </Animated.View>
    </Modal>
  );
});

export default TradeSheet;

const styles = StyleSheet.create({
  dim: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: {
    position: "absolute", left: 0, right: 0, bottom: 0,
    backgroundColor: "#fff",
    borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingHorizontal: 16, paddingTop: 6, paddingBottom: 12,
  },
  handleWrap: { alignItems: "center", paddingVertical: 8 },
  handle: { width: 56, height: 5, borderRadius: 3, backgroundColor: "#d6d7db" },

  tabs: { flexDirection: "row", backgroundColor: "#e9e9ed", borderRadius: 10, overflow: "hidden", marginBottom: 12 },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 10 },
  tabOn: { backgroundColor: "#111" },
  tabTx: { fontSize: 14, fontWeight: "800", color: "#111" },
  tabTxOn: { color: "#fff" },

  row: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  badge: { paddingHorizontal: 12, height: 40, borderRadius: 10, borderWidth: 1, borderColor: "#111",
    alignItems: "center", justifyContent: "center", marginRight: 8 },
  badgeTx: { fontSize: 14, fontWeight: "800", color: "#111" },

  priceBox: { flex: 1, height: 40, borderRadius: 10, backgroundColor: "#efeff2",
    flexDirection: "row", alignItems: "center", justifyContent: "center" },
  priceTx: { fontSize: 18, fontWeight: "900", color: "#111" },
  sub: { marginLeft: 4, color: "#6b7280", fontWeight: "700" },

  qtyBox: { width: 80, height: 40, borderRadius: 10, backgroundColor: "#efeff2",
    flexDirection: "row", alignItems: "center", justifyContent: "center", marginLeft: 8 },

  totalRow: { height: 44, marginTop: 6, borderRadius: 10, backgroundColor: "#f1f2f4",
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 12, marginBottom: 12 },
  totalLb: { fontSize: 14, color: "#9aa0a6", fontWeight: "700" },
  totalVal: { fontSize: 20, color: "#F4B400", fontWeight: "900" },

  keypad: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  key: { width: "30%", height: 56, marginBottom: 10, borderRadius: 10, backgroundColor: "#fff",
    borderWidth: 1, borderColor: "#e5e7eb", alignItems: "center", justifyContent: "center" },
  keyTx: { fontSize: 20, fontWeight: "800", color: "#111" },

  actionBtn: { height: 54, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 6,
    ...Platform.select({ ios: { shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
      android: { elevation: 1 } }) },
  actionTx: { color: "#fff", fontSize: 18, fontWeight: "900" },
});
