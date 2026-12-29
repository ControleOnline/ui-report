/*
 * Customizable dashboard board (ui-report#15, app-community#2255 block 4).
 *
 * One control for every surface: section dashboards (`surface="section"` + `section`), the general
 * dashboard and the home summary (`surface="home"`, `compact` for the summary). Grid of 4 columns on the
 * computer and 2 on the phone; cards and layout come from the API catalog and the saved layout.
 */
import React, {useCallback, useMemo, useState} from 'react';
import {ActivityIndicator, Pressable, Text, View, useWindowDimensions} from 'react-native';
import {useStore} from '@store';
import {getRuntimeMenuRoutes} from '@controleonline/ui-common/src/react/utils/runtimeMenu';
import DashboardCard from './DashboardCard';
import DashboardBoardHeader from './DashboardBoardHeader';
import {DashboardAddCardPanel, DashboardRestoreDialog} from './DashboardAddCardPanel';
import useDashboardBoard from './useDashboardBoard';
import {useDashboardPalette} from './dashboardBoardPalette';
import {createDashboardText} from './dashboardBoardTexts';
import {dropIndex, gridColumns, sizeSpan} from './dashboardBoardModel';

const GAP = 12;
const ROW_HEIGHT = 128;

const Button = ({label, onPress, palette, primary = false, disabled = false, testID}) => (
  <Pressable
    accessibilityRole="button"
    testID={testID}
    disabled={disabled}
    onPress={onPress}
    style={{
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 8,
      borderWidth: primary ? 0 : 1,
      borderColor: palette.cardBorder,
      backgroundColor: primary ? palette.buttonBackground : palette.surface,
      opacity: disabled ? 0.6 : 1,
    }}>
    <Text style={{color: primary ? palette.buttonText : palette.textPrimary, fontSize: 14, fontWeight: '800'}}>{label}</Text>
  </Pressable>
);

const Message = ({title, detail, palette, children}) => (
  <View style={{alignItems: 'center', gap: 8, paddingVertical: 32, paddingHorizontal: 16}}>
    <Text style={{color: palette.textPrimary, fontSize: 16, fontWeight: '900', textAlign: 'center'}}>{title}</Text>
    {detail ? <Text style={{color: palette.textSecondary, fontSize: 13, textAlign: 'center'}}>{detail}</Text> : null}
    {children ? <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4}}>{children}</View> : null}
  </View>
);

export default function DashboardBoard({
  navigation,
  surface = 'home',
  section = '',
  title,
  compact = false,
  customizable = true,
  routeNames = null,
}) {
  const {width: windowWidth} = useWindowDimensions();
  const [boardWidth, setBoardWidth] = useState(0);
  const [addOpen, setAddOpen] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const {currentCompany} = useStore('people').getters;
  const translateStore = useStore('translate');
  const messages = translateStore?.getters?.messages;
  const translator = useMemo(() => global.t?.t?.bind(global.t), [messages]);
  const text = useMemo(() => createDashboardText(translator), [translator]);
  const palette = useDashboardPalette();
  // A card shows only when the user's runtime menu has its route (same rule as the home cards).
  const {menus} = useStore('theme').getters;
  const menuRoutes = useMemo(() => {
    const routes = [...getRuntimeMenuRoutes(menus)].sort();
    return routes.length ? routes : null;
  }, [menus]);
  const board = useDashboardBoard({surface, section, companyId: currentCompany?.id, routeNames: routeNames ?? menuRoutes});

  const columns = gridColumns(windowWidth);
  const cellWidth = boardWidth > 0 ? (boardWidth - GAP * (columns - 1)) / columns : 0;
  const cardsById = useMemo(() => new Map(board.cards.map(card => [card.id, card])), [board.cards]);
  const sectionLabelOf = useCallback(card => (card.section ? text(`section_${card.section}`) : ''), [text]);
  const periodLabel = text(`period_${board.period}`);
  const heading =
    title ?? (surface === 'section' && section ? `${text('title_section')} · ${text(`section_${section}`)}` : text('title_home'));

  const openDrilldown = useCallback(
    card => {
      const route = card.drilldown?.route || card.route;
      if (!route || !navigation?.navigate) return;
      // `fromDashboard` lets the list show the removable "vindo do painel" chip.
      navigation.navigate(route, {...(card.drilldown?.params || {}), fromDashboard: card.id});
    },
    [navigation],
  );

  if (!currentCompany?.id || board.status === 'loading') {
    return (
      <View style={{paddingVertical: 32, alignItems: 'center', gap: 8}}>
        <ActivityIndicator color={palette.primary} />
        <Text style={{color: palette.textSecondary, fontSize: 13}}>{text('loading')}</Text>
      </View>
    );
  }
  if (board.status === 'no_access') return <Message title={text('no_access')} palette={palette} />;
  if (board.status === 'error') {
    return (
      <Message title={text(board.offline ? 'offline_title' : 'load_failed')} palette={palette}>
        <Button label={text('retry')} onPress={board.reload} palette={palette} />
      </Message>
    );
  }

  const items = board.board?.cards || [];
  const renderCard = (item, index) => {
    const card = cardsById.get(item.id);
    if (!card) return null;
    const span = sizeSpan(item.size, columns);
    const width = cellWidth ? cellWidth * span.cols + GAP * (span.cols - 1) : '100%';
    return (
      <DashboardCard
        key={item.id}
        card={card}
        item={board.values[item.id]}
        size={item.size}
        index={index}
        count={items.length}
        width={width}
        height={ROW_HEIGHT * span.rows + GAP * (span.rows - 1)}
        palette={palette}
        text={text}
        translator={translator}
        periodLabel={periodLabel}
        sectionLabel={surface === 'home' && !compact ? sectionLabelOf(card) : ''}
        loading={board.valuesLoading}
        editing={board.editing}
        onPress={openDrilldown}
        onRetry={board.retryCard}
        onRemove={board.actions.remove}
        onMove={board.actions.move}
        onResize={board.actions.resize}
        onDrop={(dx, dy) =>
          board.actions.moveTo(
            index,
            dropIndex({fromIndex: index, dx, dy, cellWidth: cellWidth + GAP, cellHeight: ROW_HEIGHT + GAP, columns, count: items.length}),
          )
        }
      />
    );
  };

  return (
    <View testID={`dashboard-board-${surface}${section ? `-${section}` : ''}`}>
      <DashboardBoardHeader
        title={heading}
        compact={compact}
        periods={board.periods}
        period={board.period}
        onPeriod={board.setPeriod}
        updatedAt={board.updatedAt}
        offline={board.offline}
        refreshing={board.valuesLoading}
        onRefresh={board.refresh}
        editing={board.editing}
        onCustomize={customizable ? board.startEditing : null}
        palette={palette}
        text={text}
      />

      {board.editing ? (
        <View style={{flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 12}}>
          <Button label={text('add_card')} testID="dashboard-add-card" onPress={() => setAddOpen(true)} palette={palette} />
          <Pressable accessibilityRole="button" testID="dashboard-restore" onPress={() => setRestoreOpen(true)} hitSlop={6}>
            <Text style={{color: palette.primary, fontSize: 14, fontWeight: '800', textDecorationLine: 'underline'}}>{text('restore_default')}</Text>
          </Pressable>
          <View style={{flex: 1}} />
          <Button label={text('cancel')} testID="dashboard-cancel" onPress={board.cancelEditing} palette={palette} />
          <Button label={text('save')} testID="dashboard-save" primary disabled={board.saving} onPress={board.save} palette={palette} />
        </View>
      ) : null}

      {board.notice ? (
        <Pressable accessibilityRole="alert" onPress={board.dismissNotice} style={{marginBottom: 12}}>
          <Text testID="dashboard-notice" style={{color: board.notice.tone === 'success' ? palette.textSuccess : palette.textDanger, fontSize: 13, fontWeight: '800'}}>
            {text(board.notice.key)}
          </Text>
        </Pressable>
      ) : null}

      {items.length ? (
        <View onLayout={event => setBoardWidth(event.nativeEvent.layout.width)} style={{flexDirection: 'row', flexWrap: 'wrap', gap: GAP}}>
          {items.map(renderCard)}
        </View>
      ) : (
        <Message title={text('empty_board_title')} detail={text('empty_board_text')} palette={palette}>
          <Button
            label={text('add_card')}
            primary
            onPress={() => {
              if (!board.editing) board.startEditing();
              setAddOpen(true);
            }}
            palette={palette}
          />
          <Button
            label={text('restore_default')}
            onPress={() => {
              if (!board.editing) board.startEditing();
              setRestoreOpen(true);
            }}
            palette={palette}
          />
        </Message>
      )}

      <DashboardAddCardPanel
        visible={addOpen}
        desktop={columns === 4}
        cards={board.missing}
        onAdd={card => {
          board.actions.add(card);
          setAddOpen(false);
        }}
        onClose={() => setAddOpen(false)}
        palette={palette}
        text={text}
        translator={translator}
        sectionLabelOf={sectionLabelOf}
      />
      <DashboardRestoreDialog
        visible={restoreOpen}
        onConfirm={() => {
          board.actions.restore();
          setRestoreOpen(false);
        }}
        onClose={() => setRestoreOpen(false)}
        palette={palette}
        text={text}
      />
    </View>
  );
}
