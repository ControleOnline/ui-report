/*
 * "Adicionar quadro": side drawer on the computer, bottom sheet on the phone, listing the cards of the
 * surface that are not on the board. Also the restore confirmation dialog.
 */
import React from 'react';
import {Modal, Pressable, ScrollView, Text, View} from 'react-native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {cardText} from './dashboardBoardTexts';

// The scrim is the text token at low opacity, so it follows the tenant theme (light and dark).
const Scrim = ({palette, onPress}) => (
  <Pressable
    accessibilityRole="button"
    onPress={onPress}
    style={{position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: palette.textPrimary, opacity: 0.45}}
  />
);

const Backdrop = ({onClose, children, align, palette}) => (
  <View style={{flex: 1, flexDirection: align === 'side' ? 'row' : 'column', justifyContent: 'flex-end'}}>
    <Scrim palette={palette} onPress={onClose} />
    {children}
  </View>
);

export function DashboardAddCardPanel({visible, desktop, cards, onAdd, onClose, palette, text, translator, sectionLabelOf}) {
  const panelStyle = desktop
    ? {width: 380, maxWidth: '90%', height: '100%', borderLeftWidth: 1}
    : {maxHeight: '75%', borderTopLeftRadius: 18, borderTopRightRadius: 18, borderTopWidth: 1};
  return (
    <Modal transparent visible={visible} animationType={desktop ? 'fade' : 'slide'} onRequestClose={onClose}>
      <Backdrop onClose={onClose} align={desktop ? 'side' : 'bottom'} palette={palette}>
        <View testID="dashboard-add-panel" style={[{backgroundColor: palette.surface, borderColor: palette.cardBorder, padding: 16}, panelStyle]}>
          <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 12}}>
            <Text accessibilityRole="header" style={{flex: 1, color: palette.textPrimary, fontSize: 18, fontWeight: '900'}}>
              {text('add_card')}
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel={text('close')} onPress={onClose} hitSlop={8}>
              <MaterialCommunityIcons name="close" size={22} color={palette.textSecondary} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{gap: 8}}>
            {cards.length ? (
              cards.map(card => {
                const section = sectionLabelOf(card);
                return (
                  <Pressable
                    key={card.id}
                    accessibilityRole="button"
                    testID={`dashboard-add-${card.id}`}
                    onPress={() => onAdd(card)}
                    style={{flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: palette.cardBorder}}>
                    <View style={{flex: 1, gap: 2}}>
                      <Text style={{color: palette.textPrimary, fontSize: 14, fontWeight: '800'}}>{cardText(translator, card, 'title')}</Text>
                      {cardText(translator, card, 'description') ? (
                        <Text style={{color: palette.textSecondary, fontSize: 12}}>{cardText(translator, card, 'description')}</Text>
                      ) : null}
                      {section ? <Text style={{color: palette.textSecondary, fontSize: 11, fontWeight: '700'}}>{section}</Text> : null}
                    </View>
                    <MaterialCommunityIcons name="plus-circle-outline" size={22} color={palette.primary} />
                  </Pressable>
                );
              })
            ) : (
              <Text style={{color: palette.textSecondary, fontSize: 13}}>{text('all_added')}</Text>
            )}
          </ScrollView>
        </View>
      </Backdrop>
    </Modal>
  );
}

export function DashboardRestoreDialog({visible, onConfirm, onClose, palette, text}) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={{flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24}}>
        <Scrim palette={palette} onPress={onClose} />
        <View accessibilityRole="alert" style={{width: '100%', maxWidth: 420, padding: 20, borderRadius: 16, backgroundColor: palette.surface, gap: 10}}>
          <Text style={{color: palette.textPrimary, fontSize: 17, fontWeight: '900'}}>{text('restore_confirm_title')}</Text>
          <Text style={{color: palette.textSecondary, fontSize: 14}}>{text('restore_confirm_text')}</Text>
          <View style={{flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 6}}>
            <Pressable accessibilityRole="button" onPress={onClose} style={{paddingHorizontal: 14, paddingVertical: 8}}>
              <Text style={{color: palette.textSecondary, fontSize: 14, fontWeight: '800'}}>{text('cancel')}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              testID="dashboard-restore-confirm"
              onPress={onConfirm}
              style={{paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, backgroundColor: palette.buttonBackground}}>
              <Text style={{color: palette.buttonText, fontSize: 14, fontWeight: '800'}}>{text('restore_confirm')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
