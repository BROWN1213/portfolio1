import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';

export default function GradientTitle({ text = 'Mockit', width = 230, height = 84 }) {
  return (
    <View style={styles.wrap}>
      <Svg width={width} height={height} viewBox="0 0 230 84">
        <Defs>
          <LinearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#8de18a" />
            <Stop offset="50%" stopColor="#9ee6d8" />
            <Stop offset="100%" stopColor="#f7c642" />
          </LinearGradient>
        </Defs>
        <SvgText
          x="50%"
          y="68%"
          fontSize="62"
          fontWeight="800"
          textAnchor="middle"
          fill="url(#grad)"
          fontFamily="System"
        >
          {text}
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
});
