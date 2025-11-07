import React from 'react';
import {
  SafeAreaView,
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

export default function MyPageScreen() {
  const name = '닉네임';
  const email = 'nickname@google.com';
  const navigation = useNavigation();

  const onEditProfile = () => {
    console.log('프로필 수정');
  };

  const onLogout = () => {
    // ✅ 로그인 화면으로 리셋 이동
    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
  };

  return (
    <SafeAreaView style={s.wrap}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* 헤더 타이틀 */}
        <View style={s.header}>
          <Text style={s.headerTitle}>마이페이지</Text>
        </View>

        {/* 아바타 + 배지 */}
        <View style={s.centerBox}>
          <View style={s.avatarWrap}>
            <Image
              style={s.avatar}
              resizeMode="cover"
              source={{
                uri: 'https://images.unsplash.com/photo-1554151228-14d9def656e4?q=80&w=400&auto=format&fit=crop',
              }}
            />
            <TouchableOpacity style={s.editBadge} activeOpacity={0.8} onPress={onEditProfile}>
              <Text style={{ fontSize: 14, fontWeight: '900', color: '#111' }}>✎</Text>
            </TouchableOpacity>
          </View>

          <Text style={s.name}>{name}</Text>
          <Text style={s.email}>{email}</Text>

          <TouchableOpacity style={s.primaryBtn} activeOpacity={0.9} onPress={onEditProfile}>
            <Text style={s.primaryBtnText}>프로필 수정</Text>
          </TouchableOpacity>
        </View>

        {/* 메뉴 리스트 */}
        <View style={s.list}>
          <SettingRow title="알림" leftIcon="🔔" onPress={() => {}} />
          <SettingRow title="설정" leftIcon="⚙️" onPress={() => {}} />
          <SettingRow title="보안" leftIcon="🛡️" onPress={() => {}} />
        </View>

        {/* ✅ 로그아웃 버튼 */}
        <TouchableOpacity style={[s.primaryBtn, { marginTop: 30 }]} activeOpacity={0.9} onPress={onLogout}>
          <Text style={s.primaryBtnText}>로그아웃</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

/* 단일 행 컴포넌트 */
function SettingRow({ title, leftIcon = '•', onPress }) {
  return (
    <TouchableOpacity style={s.row} activeOpacity={0.8} onPress={onPress}>
      <View style={s.rowLeft}>
        <Text style={s.rowEmoji}>{leftIcon}</Text>
        <Text style={s.rowTitle}>{title}</Text>
      </View>
      <Text style={s.chevron}>›</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#fff' },

  header: { paddingTop: 8, paddingBottom: 6, alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#111' },

  centerBox: { alignItems: 'center', marginTop: 10 },

  avatarWrap: { width: 120, height: 120 },
  avatar: { width: 120, height: 120, borderRadius: 60, backgroundColor: '#eee' },
  editBadge: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFD400',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } },
      android: { elevation: 2 },
    }),
  },

  name: { marginTop: 14, fontSize: 28, fontWeight: '900', color: '#111' },
  email: { marginTop: 6, fontSize: 14, color: '#8b95a1' },

  primaryBtn: {
    marginTop: 18,
    width: '100%',
    height: 52,
    borderRadius: 14,
    backgroundColor: '#111',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
      android: { elevation: 2 },
    }),
  },
  primaryBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },

  list: { marginTop: 24, borderTopWidth: 1, borderTopColor: '#f0f2f4' },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f2f4',
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  rowEmoji: { fontSize: 20, width: 28, textAlign: 'center' },
  rowTitle: { fontSize: 17, color: '#111', marginLeft: 8, fontWeight: '700' },
  chevron: { fontSize: 22, color: '#9aa0a6' },
});
