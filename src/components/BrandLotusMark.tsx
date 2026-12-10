import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

const BRAND_ICON_SRC = require('../../assets/icon.png');

export function BrandLotusMark({ size = 34 }: { size?: number }) {
  return (
    <View
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.26),
        },
      ]}
    >
      <Image
        source={BRAND_ICON_SRC}
        style={{ width: size, height: size, borderRadius: Math.round(size * 0.26) }}
        resizeMode="cover"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(196, 164, 98, 0.45)',
  },
});
