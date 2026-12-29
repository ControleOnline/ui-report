// Board header: period chips, "Atualizado às HH:mm" + refresh, help behind "?" and "Personalizar".
import React, {useState} from 'react';
import {Pressable, Text, View} from 'react-native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {formatClock} from './dashboardBoardModel';

const Chip = ({label, selected, onPress, palette}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityState={{selected}}
    onPress={onPress}
    style={{
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: selected ? palette.primary : palette.cardBorder,
      backgroundColor: selected ? palette.badgeBackground : palette.surface,
    }}>
    <Text style={{color: selected ? palette.primary : palette.textSecondary, fontSize: 13, fontWeight: '800'}}>{label}</Text>
  </Pressable>
);

export default function DashboardBoardHeader({
  title,
  periods,
  period,
  onPeriod,
  updatedAt,
  offline,
  refreshing,
  onRefresh,
  editing,
  onCustomize,
  palette,
  text,
  compact = false,
}) {
  const [helpOpen, setHelpOpen] = useState(false);
  const clock = formatClock(updatedAt);

  return (
    <View style={{gap: 10, marginBottom: 12}}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap'}}>
        {title ? (
          <Text accessibilityRole="header" style={{flex: 1, color: palette.textPrimary, fontSize: compact ? 16 : 20, fontWeight: '900'}}>
            {title}
          </Text>
        ) : (
          <View style={{flex: 1}} />
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={text('help')}
          accessibilityState={{expanded: helpOpen}}
          onPress={() => setHelpOpen(open => !open)}
          hitSlop={6}>
          <MaterialCommunityIcons name="help-circle-outline" size={20} color={palette.textSecondary} />
        </Pressable>
        {!editing && onCustomize ? (
          <Pressable
            accessibilityRole="button"
            testID="dashboard-customize"
            onPress={onCustomize}
            style={{flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: palette.cardBorder, backgroundColor: palette.surface}}>
            <MaterialCommunityIcons name="view-dashboard-edit-outline" size={16} color={palette.primary} />
            <Text style={{color: palette.primary, fontSize: 13, fontWeight: '800'}}>{text('customize')}</Text>
          </Pressable>
        ) : null}
      </View>

      {helpOpen ? (
        <View style={{padding: 10, borderRadius: 10, borderWidth: 1, borderColor: palette.cardBorder, backgroundColor: palette.surface, gap: 4}}>
          <Text style={{color: palette.textPrimary, fontSize: 13}}>{text('help_text')}</Text>
          <Text style={{color: palette.textSecondary, fontSize: 12}}>{text('help_pending')}</Text>
        </View>
      ) : null}

      <View style={{flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8}}>
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 6, flex: 1}}>
          {periods.map(option => (
            <Chip key={option} label={text(`period_${option}`)} selected={option === period} onPress={() => onPeriod(option)} palette={palette} />
          ))}
        </View>
        {clock ? (
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
            {offline ? (
              <MaterialCommunityIcons name="wifi-off" size={14} color={palette.textWarning} />
            ) : null}
            <Text testID="dashboard-updated-at" style={{color: offline ? palette.textWarning : palette.textSecondary, fontSize: 12, fontWeight: '700'}}>
              {`${text(offline ? 'offline' : 'updated_at')} ${clock}`}
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel={text('refresh')} disabled={refreshing} onPress={onRefresh} hitSlop={6}>
              <MaterialCommunityIcons name="refresh" size={18} color={refreshing ? palette.textSecondary : palette.primary} />
            </Pressable>
          </View>
        ) : null}
      </View>
    </View>
  );
}
