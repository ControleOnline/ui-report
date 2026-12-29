import ReportPage from '../pages/ReportPage';
import DashboardPage from '../pages/DashboardPage';

const reportRoutes = [
  {
    name: 'ReportIndex',
    path: 'report',
    component: ReportPage,
    options: {
      headerShown: true,
      headerBackVisible: true,
      title: 'Relatórios',
      showBottomToolBar: false,
      showCompanyFilter: true,
      companyFilterMode: 'icon',
    },
  },
  {
    // Section dashboards (`?section=sales` / `params.section`) and the general dashboard (no params), app-community#2255.
    name: 'DashboardPage',
    path: 'dashboard',
    component: DashboardPage,
    options: {
      headerShown: true,
      headerBackVisible: true,
      title: 'Painel',
      showBottomToolBar: false,
      showCompanyFilter: true,
      companyFilterMode: 'icon',
    },
  },
];

export default reportRoutes;
