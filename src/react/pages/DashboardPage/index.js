/*
 * Dashboard screen opened by the "Painel" button of the default table (ui-default#99) and by
 * "Painel completo" on the home: `section` params open a section dashboard, no params the general one.
 */
import React from 'react';
import {ScrollView} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {DashboardBoard} from '../../components/dashboardBoard';
import {useDashboardPalette} from '../../components/dashboardBoard/dashboardBoardPalette';
import {SECTIONS} from '../../components/dashboardBoard/dashboardBoardModel';

export default function DashboardPage({navigation, route}) {
  const palette = useDashboardPalette();
  const section = SECTIONS.includes(route?.params?.section) ? route.params.section : '';
  return (
    <SafeAreaView edges={['bottom']} style={{flex: 1, backgroundColor: palette.background}}>
      <ScrollView contentContainerStyle={{padding: 16, paddingBottom: 32}}>
        <DashboardBoard
          key={section || 'home'}
          navigation={navigation}
          surface={section ? 'section' : 'home'}
          section={section}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
