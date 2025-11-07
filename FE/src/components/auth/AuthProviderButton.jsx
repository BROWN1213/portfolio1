import React from 'react';
import { TouchableOpacity, View, Text, Image, StyleSheet, Platform } from 'react-native';

export default function AuthProviderButton({ label, icon, onPress, disabled = false }) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={disabled}
      style={[s.btn, disabled && { opacity: 0.6 }]}
    >
      <View style={s.left}>
        <Image source={icon} style={s.icon} resizeMode="contain" />
      </View>
      <Text style={s.label} numberOfLines={1}>
        {label}
      </Text>
      <View style={s.right} /> {/* 좌우 균형용 더미 */}
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  btn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: '#F2F3F4', // 스샷처럼 연한 회색 필
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
      android: { elevation: 1 },
    }),
  },
  left: { width: 28, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  icon: { width: 20, height: 20 },
  label: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: '#111' },
  right: { width: 28 }, // 좌측 아이콘과 균형 맞춤
});
