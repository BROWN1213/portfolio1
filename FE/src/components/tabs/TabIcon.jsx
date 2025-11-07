import React from 'react';
import { View, Image, StyleSheet } from 'react-native';

const IMAGES = {
  tab_home:    require('../../assets/images/tabs/tab_home.png'),
  tab_compass: require('../../assets/images/tabs/tab_compass.png'),
  tab_quiz:    require('../../assets/images/tabs/tab_quiz.png'),
  tab_rank:    require('../../assets/images/tabs/tab_rank.png'),
  tab_mypage:  require('../../assets/images/tabs/tab_mypage.png'),
};

export default function TabIcon({ focused, imageName }) {
  const src = IMAGES[imageName];

  return (
    <View style={styles.wrap}>
      {src ? (
        <Image
          source={src}
          style={[
            styles.icon, // ✅ 오타(`ava`) 제거
            { tintColor: focused ? '#FFD400' : '#000000' }, // 노란색/검은색
          ]}
          resizeMode="contain"
        />
      ) : (
        <View style={styles.icon} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  icon: { width: 26, height: 26 },
});
