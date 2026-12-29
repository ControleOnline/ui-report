/*
 * One board card. The size picks the visual (number; + variation; + chart). Pending cards show "agora"
 * with an alert icon in `textWarning`. Each card has its own loading/empty/error state, so one failing
 * card never hides the others. In "Personalizar" it shows remove, move (arrows + drag) and size controls.
 */
import React, {useMemo, useRef} from 'react';
import {Animated, PanResponder, Pressable, Text, View} from 'react-native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import DashboardSparkBars from './DashboardSparkBars';
import {cardSizes, cardState, cardVisual, formatPercent, formatValue, variation} from './dashboardBoardModel';
import {cardText} from './dashboardBoardTexts';
import {toneColor} from './dashboardBoardPalette';

const Skeleton = ({palette, visual}) => (
  <View accessibilityLabel="loading" style={{gap: 8}}>
    <View style={{height: 12, width: '55%', borderRadius: 6, backgroundColor: palette.badgeBackground}} />
    <View style={{height: 26, width: '70%', borderRadius: 6, backgroundColor: palette.badgeBackground}} />
    {visual === 'chart' ? (
      <View style={{height: 56, borderRadius: 6, backgroundColor: palette.badgeBackground}} />
    ) : null}
  </View>
);

const IconButton = ({icon, label, onPress, palette, disabled = false}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    disabled={disabled}
    onPress={onPress}
    hitSlop={6}
    style={{
      width: 30,
      height: 30,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: palette.cardBorder,
      backgroundColor: palette.surface,
      opacity: disabled ? 0.4 : 1,
    }}>
    <MaterialCommunityIcons name={icon} size={16} color={palette.textSecondary} />
  </Pressable>
);

function EditControls({card, size, index, count, palette, text, onMove, onResize}) {
  return (
    <View style={{marginTop: 'auto', paddingTop: 8, gap: 6}}>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 4, alignItems: 'center'}}>
        <Text style={{color: palette.textSecondary, fontSize: 11, fontWeight: '700', marginRight: 2}}>
          {text('card_size')}
        </Text>
        {cardSizes(card).map(option => {
          const selected = option === size;
          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{selected}}
              accessibilityLabel={`${text('card_size')} ${option}`}
              onPress={() => onResize(card.id, option)}
              style={{
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: selected ? palette.primary : palette.cardBorder,
                backgroundColor: selected ? palette.badgeBackground : palette.surface,
              }}>
              <Text style={{color: selected ? palette.primary : palette.textSecondary, fontSize: 11, fontWeight: '800'}}>
                {option}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={{flexDirection: 'row', gap: 6}}>
        <IconButton icon="arrow-left" label={text('move_before')} palette={palette} disabled={index === 0} onPress={() => onMove(card.id, -1)} />
        <IconButton icon="arrow-right" label={text('move_after')} palette={palette} disabled={index >= count - 1} onPress={() => onMove(card.id, 1)} />
      </View>
    </View>
  );
}

function CardBody({card, item, state, visual, palette, text, periodLabel, onRetry}) {
  const pending = card.kind === 'pending';
  if (state === 'loading') return <Skeleton palette={palette} visual={visual} />;
  if (state === 'error' || state === 'unavailable') {
    return (
      <View style={{gap: 6}}>
        <Text style={{color: palette.textDanger, fontSize: 12, fontWeight: '700'}}>
          {text(state === 'error' ? 'card_error' : 'card_unavailable')}
        </Text>
        {state === 'error' ? (
          <Pressable accessibilityRole="button" onPress={onRetry} hitSlop={6}>
            <Text style={{color: palette.primary, fontSize: 12, fontWeight: '800'}}>{text('retry')}</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }
  if (state === 'empty') {
    return (
      <Text style={{color: palette.textSecondary, fontSize: 13, fontWeight: '700'}}>
        {text(pending ? 'nothing_pending' : 'no_data')}
      </Text>
    );
  }
  const change = visual === 'number' ? null : variation(item.value, item.previous, card.kind);
  return (
    <View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{color: pending ? palette.textWarning : palette.textPrimary, fontSize: visual === 'number' ? 22 : 26, fontWeight: '900'}}>
        {formatValue(item.value, item.format || card.format)}
      </Text>
      {change ? (
        <Text style={{color: toneColor(palette, change.tone), fontSize: 12, fontWeight: '800', marginTop: 2}}>
          {`${formatPercent(change.percent)} ${text('vs_previous')}`}
        </Text>
      ) : null}
      {visual === 'chart' ? <DashboardSparkBars series={item.series} palette={palette} /> : null}
      {!pending && periodLabel ? (
        <Text style={{color: palette.textSecondary, fontSize: 11, fontWeight: '700', marginTop: 4}}>{periodLabel}</Text>
      ) : null}
    </View>
  );
}

export default function DashboardCard({
  card,
  item,
  size,
  index,
  count,
  width,
  height,
  palette,
  text,
  translator,
  periodLabel,
  sectionLabel = '',
  loading = false,
  editing = false,
  onPress,
  onRetry,
  onRemove,
  onMove,
  onResize,
  onDrop,
}) {
  const visual = cardVisual(size);
  const state = cardState(item, card, loading);
  const pending = card.kind === 'pending';
  const title = cardText(translator, card, 'title');
  const drag = useRef(new Animated.ValueXY()).current;
  const dropRef = useRef(onDrop);
  dropRef.current = onDrop;

  // Drag works with mouse and touch through the same responder; arrows stay as the accessible path.
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderMove: Animated.event([null, {dx: drag.x, dy: drag.y}], {useNativeDriver: false}),
        onPanResponderRelease: (_, gesture) => {
          drag.setValue({x: 0, y: 0});
          dropRef.current?.(gesture.dx, gesture.dy);
        },
        onPanResponderTerminate: () => drag.setValue({x: 0, y: 0}),
      }),
    [drag],
  );

  const header = (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6}}>
      {pending ? <MaterialCommunityIcons name="alert-circle-outline" size={16} color={palette.textWarning} /> : null}
      <Text numberOfLines={2} style={{flex: 1, color: palette.textSecondary, fontSize: 12, fontWeight: '800'}}>
        {title}
      </Text>
      {pending ? (
        <Text style={{color: palette.textWarning, fontSize: 11, fontWeight: '800'}}>{text('period_now')}</Text>
      ) : null}
      {sectionLabel ? (
        <View style={{paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, backgroundColor: palette.badgeBackground}}>
          <Text style={{color: palette.badgeText, fontSize: 10, fontWeight: '800'}}>{sectionLabel}</Text>
        </View>
      ) : null}
      {editing ? (
        <IconButton icon="close" label={`${text('remove_card')}: ${title}`} palette={palette} onPress={() => onRemove(card.id)} />
      ) : null}
    </View>
  );

  const content = (
    <>
      {header}
      <CardBody card={card} item={item} state={state} visual={visual} palette={palette} text={text} periodLabel={periodLabel} onRetry={() => onRetry(card.id)} />
      {editing ? (
        <EditControls card={card} size={size} index={index} count={count} palette={palette} text={text} onMove={onMove} onResize={onResize} />
      ) : null}
    </>
  );

  const frame = {
    width,
    minHeight: height,
    padding: 12,
    paddingTop: editing ? 26 : 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: editing ? palette.primary : palette.cardBorder,
    borderStyle: editing ? 'dashed' : 'solid',
    backgroundColor: palette.surface,
  };

  if (editing) {
    return (
      <Animated.View testID={`dashboard-card-${card.id}`} style={[frame, {transform: drag.getTranslateTransform(), zIndex: 1}]}>
        <View
          {...panResponder.panHandlers}
          accessibilityLabel={text('drag_card')}
          style={{position: 'absolute', top: 4, left: '50%', marginLeft: -12, cursor: 'grab'}}>
          <MaterialCommunityIcons name="drag-horizontal" size={24} color={palette.textSecondary} />
        </View>
        {content}
      </Animated.View>
    );
  }

  const drillable = Boolean(card.drilldown?.route || card.route);
  return (
    <Pressable
      testID={`dashboard-card-${card.id}`}
      accessibilityRole={drillable ? 'button' : undefined}
      accessibilityLabel={title}
      disabled={!drillable}
      onPress={() => onPress(card)}
      style={({pressed}) => [frame, {opacity: pressed ? 0.85 : 1}]}>
      {content}
    </Pressable>
  );
}
