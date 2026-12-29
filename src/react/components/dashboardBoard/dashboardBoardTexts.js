/*
 * Board texts. Every text goes through the translate store (`report` / `dashboard` / key) so the
 * tenant can revise it; the pt-BR text below is the seed of those rows and the fallback while the
 * row is not cached yet. CommonJS so the migration fixture and node:test read the same list.
 */
const STORE = 'report';
const TYPE = 'dashboard';

const PT_BR = {
  title_home: 'Painel geral',
  title_section: 'Painel',
  section_sales: 'Vendas',
  section_products: 'Produtos',
  section_customers: 'Clientes',
  section_financial: 'Financeiro',
  section_suppliers: 'Fornecedores',
  period_today: 'Hoje',
  period_7d: '7 dias',
  period_30d: '30 dias',
  period_month: 'Mês atual',
  period_now: 'agora',
  updated_at: 'Atualizado às',
  refresh: 'Atualizar',
  help: 'Ajuda',
  help_text:
    'Cada quadro mostra o valor do período escolhido e a variação em relação ao período anterior. Toque em um quadro para abrir a lista já filtrada.',
  help_pending: 'Quadros com alerta contam tarefas pendentes agora, sem período.',
  close: 'Fechar',
  customize: 'Personalizar',
  cancel: 'Cancelar',
  save: 'Salvar',
  saved: 'Layout salvo para você nesta empresa.',
  save_failed: 'Não foi possível salvar o layout. Tente de novo.',
  add_card: 'Adicionar quadro',
  all_added: 'Todos os quadros já estão no painel.',
  restore_default: 'Restaurar padrão',
  restore_confirm_title: 'Restaurar o padrão?',
  restore_confirm_text: 'O painel volta a mostrar todos os quadros, na ordem e no tamanho originais.',
  restore_confirm: 'Restaurar',
  remove_card: 'Remover quadro',
  move_before: 'Mover para trás',
  move_after: 'Mover para frente',
  drag_card: 'Arraste para mover',
  card_size: 'Tamanho',
  empty_board_title: 'Seu painel está vazio',
  empty_board_text: 'Adicione quadros ou restaure o padrão.',
  no_data: 'Sem dados no período',
  nothing_pending: 'Nada pendente',
  card_error: 'Não foi possível carregar este quadro.',
  card_unavailable: 'Quadro indisponível.',
  retry: 'Tentar de novo',
  offline: 'Sem conexão · dados de',
  offline_title: 'Sem conexão. Verifique a internet e tente de novo.',
  no_access: 'Você não tem acesso a este painel',
  load_failed: 'Não foi possível carregar o painel.',
  vs_previous: 'vs período anterior',
  loading: 'Carregando painel',
};

/**
 * Translator bound to the global translate store. `t` returns the formatted key while a row is
 * missing (and queues it), so a value equal to the key or to its formatted form uses the pt-BR seed.
 */
const createDashboardText = translator => key => {
  const fallback = PT_BR[key] || key;
  const value = typeof translator === 'function' ? translator(STORE, TYPE, key) : '';
  const text = String(value || '').trim();
  if (!text) return fallback;
  const formattedKey = key.replace(/_/g, ' ').toLowerCase();
  if (text === key || text.toLowerCase() === formattedKey) return fallback;
  return text;
};

/** Translated title/description of a catalog card (`titleKey`/`descriptionKey`), else the API text. */
const cardText = (translator, card, field) => {
  const keyRef = card?.[`${field}Key`];
  const fallback = String(card?.[field] || (field === 'title' ? card?.id : '') || '');
  if (!keyRef?.key || typeof translator !== 'function') return fallback;
  const value = String(translator(keyRef.store, keyRef.type, keyRef.key) || '').trim();
  const formattedKey = keyRef.key.replace(/_/g, ' ').toLowerCase();
  return !value || value.toLowerCase() === formattedKey || value === keyRef.key ? fallback : value;
};

module.exports = {STORE, TYPE, PT_BR, createDashboardText, cardText};
