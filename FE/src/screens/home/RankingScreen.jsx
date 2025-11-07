// src/screens/MockInvestmentRankingScreen.jsx
import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from "react-native";

const PEOPLE = [
  // name, asset(원), roi(%) — 샘플 데이터 많이 넣었어 (30명 이상)
  { name: "김하늘",  asset: 10000000, roi: 12.4 },
  { name: "이서준",  asset: 9800000,  roi:  8.1 },
  { name: "박지민",  asset: 9720000,  roi: 15.8 },
  { name: "최예린",  asset: 9650000,  roi:  2.2 },
  { name: "정민호",  asset: 9550000,  roi: -1.7 },
  { name: "오유진",  asset: 9500000,  roi:  6.9 },
  { name: "한승우",  asset: 9400000,  roi:  4.6 },
  { name: "윤가은",  asset: 9350000,  roi: -0.5 },
  { name: "서도윤",  asset: 9300000,  roi:  9.9 },
  { name: "장예준",  asset: 9280000,  roi:  3.2 },
  { name: "신지후",  asset: 9210000,  roi:  1.3 },
  { name: "문하람",  asset: 9150000,  roi: -3.8 },
  { name: "배서아",  asset: 9100000,  roi: 10.1 },
  { name: "노시우",  asset: 9050000,  roi:  0.7 },
  { name: "권다온",  asset: 9020000,  roi: -2.4 },
  { name: "임채린",  asset: 8980000,  roi: 12.8 },
  { name: "현지민",  asset: 8940000,  roi:  7.5 },
  { name: "송유나",  asset: 8900000,  roi:  5.1 },
  { name: "백서연",  asset: 8870000,  roi:  1.9 },
  { name: "조태윤",  asset: 8820000,  roi: -4.2 },
  { name: "허주안",  asset: 8790000,  roi:  9.1 },
  { name: "장하윤",  asset: 8750000,  roi:  6.4 },
  { name: "차도현",  asset: 8720000,  roi:  8.8 },
  { name: "남도아",  asset: 8690000,  roi:  3.6 },
  { name: "신예준",  asset: 8650000,  roi: 14.0 },
  { name: "곽유림",  asset: 8620000,  roi: -0.9 },
  { name: "장하린",  asset: 8580000,  roi:  2.7 },
  { name: "유시온",  asset: 8550000,  roi:  4.0 },
  { name: "표다율",  asset: 8510000,  roi: 11.2 },
  { name: "나태양",  asset: 8480000,  roi:  5.9 },
  { name: "홍서진",  asset: 8450000,  roi:  0.3 },
  { name: "정우빈",  asset: 8420000,  roi: -5.6 },
  { name: "서시윤",  asset: 8380000,  roi:  7.0 },
];

function formatNumber(n) {
  return n.toLocaleString("ko-KR");
}

function getInitial(name) {
  return name?.[0] ?? "?";
}

function rankBadgeStyle(rank) {
  // 1등: 노랑, 2등: 연회색, 3등: 브라운, 그 외: 연회색
  if (rank === 1) return { bg: "#FFD21E", color: "#111" };
  if (rank === 2) return { bg: "#EDEFF2", color: "#111" };
  if (rank === 3) return { bg: "#C57A3C", color: "#fff" };
  return { bg: "#EDEFF2", color: "#111" };
}

export default function MockInvestmentRankingScreen() {
  const [tab, setTab] = useState("asset"); // 'asset' | 'roi'

  const ranked = useMemo(() => {
    const list = [...PEOPLE];
    if (tab === "asset") {
      list.sort((a, b) => b.asset - a.asset);
    } else {
      list.sort((a, b) => b.roi - a.roi);
    }
    // 등수 필드 부여
    return list.map((p, idx) => ({ ...p, rank: idx + 1 }));
  }, [tab]);

  const renderItem = ({ item }) => {
    const initial = getInitial(item.name);
    const badge = rankBadgeStyle(item.rank);
    return (
      <View style={styles.row}>
        {/* 왼쪽: 동그란 이니셜 */}
        <View style={styles.avatarWrap}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
        </View>

        {/* 가운데: 이름 + 보조정보 */}
        <View style={styles.middle}>
          <Text style={styles.name}>{item.name}</Text>
          {tab === "asset" ? (
            <Text style={styles.sub}>총 자산 : {formatNumber(item.asset)}</Text>
          ) : (
            <Text style={styles.sub}>
              수익률 : {item.roi >= 0 ? `+${item.roi.toFixed(1)}%` : `${item.roi.toFixed(1)}%`}
            </Text>
          )}
        </View>

        {/* 오른쪽: 등수 배지 */}
        <View style={[styles.rankBadge, { backgroundColor: badge.bg }]}>
          <Text style={[styles.rankText, { color: badge.color }]}>{item.rank}</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* 제목 */}
      <Text style={styles.title}>모의투자 랭킹</Text>

      {/* 탭 */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabBtn, tab === "asset" ? styles.tabActive : styles.tabInactive]}
          onPress={() => setTab("asset")}
        >
          <Text style={[styles.tabText, tab === "asset" ? styles.tabTextActive : styles.tabTextInactive]}>
            자산
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, tab === "roi" ? styles.tabActive : styles.tabInactive]}
          onPress={() => setTab("roi")}
        >
          <Text style={[styles.tabText, tab === "roi" ? styles.tabTextActive : styles.tabTextInactive]}>
            수익률
          </Text>
        </TouchableOpacity>
      </View>

      {/* 리스트: 길게 스크롤 가능 */}
      <FlatList
        data={ranked}
        keyExtractor={(item, idx) => `${item.name}-${idx}`}
        renderItem={renderItem}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={{ paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const AVATAR_SIZE = 44;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: "#111",
    marginBottom: 14,
  },
  tabBar: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 12,
  },
  tabBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
  },
  tabActive: { backgroundColor: "#111" },
  tabInactive: { backgroundColor: "#F1F3F5" },
  tabText: { fontSize: 14, fontWeight: "700" },
  tabTextActive: { color: "#fff" },
  tabTextInactive: { color: "#6B7684" },

  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
  },
  separator: {
    height: 1,
    backgroundColor: "#F0F0F0",
  },
  avatarWrap: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    backgroundColor: "#FFD21E",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  avatarCircle: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontWeight: "900",
    fontSize: 18,
    color: "#111",
  },
  middle: { flex: 1 },
  name: { fontSize: 16, fontWeight: "700", color: "#111", marginBottom: 2 },
  sub: { fontSize: 13, color: "#6B7684" },

  rankBadge: {
    minWidth: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  rankText: { fontSize: 14, fontWeight: "800" },
});
