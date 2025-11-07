import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet, Image, Platform } from 'react-native';

export default function SocialButton({ label, onPress, iconSource }) {
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={styles.button}>
      <View style={styles.left}>
        {iconSource ? (
          <Image source={iconSource} style={styles.icon} resizeMode="contain" />
        ) : (
          <View style={styles.placeholder} />
        )}
      </View>

      <Text style={styles.label} numberOfLines={1}>{label}</Text>
      {/* 중앙정렬 유지를 위한 더미 영역 */}
      <View style={styles.right} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 56,
    borderRadius: 14,
    backgroundColor: '#eeeeee',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.08,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
      },
      android: { elevation: 2 },
    }),
  },
  left: { width: 32, alignItems: 'center', marginRight: 8 },
  right: { width: 32 },
  icon: { width: 22, height: 22 },
  placeholder: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#d3d3d3' },
  label: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: '#111' },
});
