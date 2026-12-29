// Daily bars of a card (no chart library in ui-report): bars in `primary`, the last day highlighted.
import React from 'react';
import {View} from 'react-native';
import {seriesBars} from './dashboardBoardModel';

export default function DashboardSparkBars({series, palette, height = 56}) {
  const bars = seriesBars(series);
  if (!bars.length) return null;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{flexDirection: 'row', alignItems: 'flex-end', gap: 3, height, marginTop: 8}}>
      {bars.map((bar, index) => (
        <View
          key={bar.date || index}
          style={{
            flex: 1,
            height: Math.max(3, Math.round(bar.ratio * height)),
            borderTopLeftRadius: 3,
            borderTopRightRadius: 3,
            backgroundColor: index === bars.length - 1 ? palette.primary : palette.badgeBackground,
          }}
        />
      ))}
    </View>
  );
}
