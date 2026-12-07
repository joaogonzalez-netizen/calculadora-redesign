import { useCallback, useEffect, useState } from 'react';
import PasswordGate from './components/PasswordGate';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Topbar from './components/Topbar';
import AppFooter from './components/AppFooter';
import DashboardView from './views/DashboardView';
import ProdutosView from './views/ProdutosView';
import CalculadoraView from './views/CalculadoraView';
import HistoricoView from './views/HistoricoView';
import PreferenciasView from './views/PreferenciasView';
import ConfiguracoesView from './views/ConfiguracoesView';
import PrimeirosPassosView from './views/PrimeirosPassosView';
import CriarAnuncioView from './views/CriarAnuncioView';
import MeusAnunciosView from './views/MeusAnunciosView';
import PedidosView from './views/PedidosView';
import BuscadorView from './views/BuscadorView';
import AssistenteView from './views/AssistenteView';
import FinderReportsView from './views/FinderReportsView';
import MarketingLogoView from './views/MarketingLogoView';
import MarketingBannersView from './views/MarketingBannersView';
import MarketingEtiquetasView from './views/MarketingEtiquetasView';
import MarketingDecoracaoLojaView from './views/MarketingDecoracaoLojaView';
import FeirasModule, { type FeirasView } from './feiras/FeirasModule';
import { LibrariasProvider } from './context/LibrariasContext';
import { MoedaProvider } from './context/MoedaContext';
import { CalculadoraProvider } from './context/CalculadoraContext';
import { I18nProvider, useI18n } from './context/I18nContext';
import { MOSTRAR_CONFIGURACOES, MOSTRAR_FEIRAS, MOSTRAR_MENUS_PRINCIPAIS } from './lib/versoes';
import { seedHistoricoExemplo, getHistorico } from './lib/storage';
import { limparAnuncioDaCalculadora } from './lib/anuncioDaCalculadora';
import { seedHistoricoMasterExemplo } from './lib/anuncioMaster';
import { PARAM_ABRIR, type RascunhoShopee } from './lib/rascunhosShopee';
import { rascunhoDoProduto, rascunhoDoModeloDrop } from './lib/copiarAnuncio';
import { getOnboardingManual, marcarOnboardingManual, marcarOnboardingConcluido, onboardingConcluido } from './lib/onboarding';

export type View = 'dashboard' | 'produtos' | 'calculadora' | 'historico' | 'preferencias' | 'configuracoes' | 'primeirospassos' | 'gerador-criar' | 'gerador-meus' | 'pedidos' | 'buscador' | 'finder-reports' | 'assistente' | 'marketing-logo' | 'marketing-banners' | 'marketing-etiquetas' | 'marketing-decoracao' | 'feiras-painel' | 'feiras-negocios' | 'feiras-clientes' | 'feiras-catalogo' | 'feiras-eventos' | 'feiras-prospeccao' | 'fila-pedidos';

function AppShell() {
  const { idioma } = useI18n();
  // A extensão do Chrome abre o STLSeller com ?abrir=meus-anuncios (rascunho recém-copiado).
  const [view, setView] = useState<View>(() => new URLSearchParams(window.location.search).get(PARAM_ABRIR) === 'meus-anuncios' ? 'gerador-meus' : 'dashboard');
  // Rascunho copiado da Shopee que o Gerador deve abrir (null = anúncio novo, do zero).
  const [rascunhoId, setRascunhoId] = useState<string | null>(null);
  // "Reescrever com o Seller" (Produtos): rascunho só em memória, com as imagens do anúncio.
  const [rascunhoInicial, setRascunhoInicial] = useState<RascunhoShopee | null>(null);
  const [histCount, setHistCount] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [produtosFiltroSemCusto, setProdutosFiltroSemCusto] = useState(false);
  const [onboardingTick, setOnboardingTick] = useState(0);
  // Toda entrada no Assistente é uma conversa nova: trocar a key remonta a view.
  const [assistenteKey, setAssistenteKey] = useState(0);
  const [conversaAtiva, setConversaAtiva] = useState(false);
  const novaConversa = () => setAssistenteKey((k) => k + 1);
  const navegar = (v: View) => {
    if (v === 'assistente') novaConversa();
    if (v === 'gerador-criar') { setRascunhoId(null); setRascunhoInicial(null); limparAnuncioDaCalculadora(); }
    setView(v);
  };
  const aoMudarConversa = useCallback((ativa: boolean) => setConversaAtiva(ativa), []);

  const irParaProdutosSemCusto = () => { setProdutosFiltroSemCusto(true); setView('produtos'); };
  const refreshOnboarding = () => setOnboardingTick((t) => t + 1);

  useEffect(() => {
    seedHistoricoExemplo(Date.now());
    seedHistoricoMasterExemplo(Date.now());
    setHistCount(getHistorico().length);
  }, []);

  const refreshHistCount = () => { setHistCount(getHistorico().length); refreshOnboarding(); };

  // Passo "Calculadora" só conta quando o usuário de fato salva um cálculo —
  // os 10 exemplos que vêm no seed não valem, senão o passo já nasceria feito.
  const aoSalvarCalculo = () => {
    marcarOnboardingManual('calculadora');
    refreshHistCount();
  };

  // Passo "Buscador" é lido dos favoritos (ao menos 1), então basta re-renderizar.
  const aoFavoritarBuscador = () => refreshOnboarding();

  // Passo "Gerador" conta quando o usuário salva ou publica um anúncio de verdade.
  const aoSalvarRascunho = () => {
    marcarOnboardingManual('gerador');
    refreshOnboarding();
    setView('gerador-meus');
  };

  // Concluir é gravado uma vez, ao abrir a tela com tudo feito, e o menu não volta
  // mais (como na produção); desmarcar o vídeo depois não reabre o checklist.
  const concluirOnboarding = () => {
    if (onboardingConcluido()) return;
    marcarOnboardingConcluido();
    refreshOnboarding();
  };

  // onboardingTick não é lido diretamente, mudar o state força este componente
  // a re-renderizar, e as leituras de localStorage abaixo já saem atualizadas.
  void onboardingTick;
  const onboardingManual = getOnboardingManual();
  const passosCompletos = {
    buscador: onboardingManual.buscador,
    calculadora: onboardingManual.calculadora,
    gerador: onboardingManual.gerador,
    marketplace: onboardingManual.marketplace,
    video: onboardingManual.video,
  };
  const onboardingEncerrado = onboardingConcluido();

  // Telas cujo menu some na versão do idioma (Painel/Pedidos/Produtos e
  // Configurações só existem em PT), abrir o app ou trocar de idioma nelas
  // leva pra Primeiros passos, ou pra Calculadora se o checklist já sumiu.
  const viewOculta =
    (!MOSTRAR_MENUS_PRINCIPAIS[idioma] && (view === 'dashboard' || view === 'pedidos' || view === 'produtos')) ||
    (!MOSTRAR_CONFIGURACOES[idioma] && view === 'configuracoes') ||
    (!MOSTRAR_FEIRAS[idioma] && (view.startsWith('feiras-') || view === 'fila-pedidos'));
  useEffect(() => {
    if (viewOculta) setView(onboardingEncerrado ? 'calculadora' : 'primeirospassos');
  }, [viewOculta, onboardingEncerrado]);

  return (
    <div className="app-shell">
    <Header />
    <div className={'app' + (collapsed ? ' sidebar-collapsed' : '')}>
      <Sidebar
        view={view}
        onNavigate={navegar}
        histCount={histCount}
        collapsed={collapsed}
        onToggleCollapsed={() => setCollapsed((c) => !c)}
        mostrarPrimeirosPassos={!onboardingEncerrado}
      />
      <div className="main">
        <Topbar view={view} onNovaConversa={view === 'assistente' && conversaAtiva ? novaConversa : undefined} />
        {/* O dashboard usa faixa larga; as telas da calculadora seguem em 900px. */}
        <div className={'content' + (view === 'dashboard' || view === 'produtos' || view === 'primeirospassos' || view === 'gerador-criar' || view === 'gerador-meus' || view === 'pedidos' || view === 'buscador' || view === 'finder-reports' || view === 'assistente' || view === 'historico' || view === 'marketing-logo' || view === 'marketing-banners' || view === 'marketing-etiquetas' || view === 'marketing-decoracao' || view.startsWith('feiras-') || view === 'fila-pedidos' ? ' content-wide' : '') + (view === 'historico' ? ' content-full' : '')}>
          {view === 'primeirospassos' && (
            <PrimeirosPassosView
              passosCompletos={passosCompletos}
              onConcluir={concluirOnboarding}
              onIrParaGerador={() => setView('gerador-criar')}
              onIrParaCalculadora={() => setView('calculadora')}
              onIrParaConfiguracoes={() => setView('configuracoes')}
              onIrParaBuscador={() => setView('buscador')}
              onAtualizarPassos={refreshOnboarding}
            />
          )}
          {view === 'dashboard' && (
            <DashboardView
              onVerProdutosSemCusto={irParaProdutosSemCusto}
              onIrParaCalculadora={() => setView('calculadora')}
              onIrParaConfiguracoes={() => setView('configuracoes')}
            />
          )}
          {view === 'pedidos' && <PedidosView />}
          {view === 'produtos' && (
            <ProdutosView
              filtroSemCustoInicial={produtosFiltroSemCusto}
              onFiltroSemCustoConsumido={() => setProdutosFiltroSemCusto(false)}
              onIrParaConfiguracoes={() => setView('configuracoes')}
              onReescreverAnuncio={(p) => { setRascunhoId(null); setRascunhoInicial(rascunhoDoProduto(p)); setView('gerador-criar'); }}
            />
          )}
          {view === 'calculadora' && <CalculadoraView onSaved={aoSalvarCalculo} onGerarAnuncio={() => { setRascunhoId(null); setRascunhoInicial(null); setView('gerador-criar'); }} onVoltarCatalogo={() => setView('feiras-catalogo')} />}
          {view === 'historico' && <HistoricoView onChange={refreshHistCount} onAbrirNaCalculadora={() => setView('calculadora')} />}
          {view === 'preferencias' && <PreferenciasView />}
          {view === 'configuracoes' && <ConfiguracoesView onChange={refreshOnboarding} onIrParaMeusAnuncios={() => setView('gerador-meus')} />}
          {view === 'gerador-criar' && <CriarAnuncioView key={rascunhoId ?? rascunhoInicial?.id ?? 'novo'} rascunhoId={rascunhoId} rascunhoInicial={rascunhoInicial} onSalvarRascunho={aoSalvarRascunho} onVoltarMeusAnuncios={() => setView('gerador-meus')} onIrParaConfiguracoes={() => setView('configuracoes')} />}
          {view === 'gerador-meus' && <MeusAnunciosView onCriarAnuncio={(id) => { setRascunhoId(id ?? null); setView('gerador-criar'); }} />}
          {view === 'buscador' && <BuscadorView onFavoritar={aoFavoritarBuscador} onCriarAnuncioDrop={(m) => { setRascunhoId(null); setRascunhoInicial(rascunhoDoModeloDrop(m)); setView('gerador-criar'); }} />}
          {view === 'finder-reports' && <FinderReportsView />}
          {view === 'assistente' && <AssistenteView key={assistenteKey} onNavegar={setView} onConversaAtiva={aoMudarConversa} />}
          {view === 'marketing-logo' && <MarketingLogoView />}
          {view === 'marketing-banners' && <MarketingBannersView />}
          {view === 'marketing-etiquetas' && <MarketingEtiquetasView />}
          {view === 'marketing-decoracao' && <MarketingDecoracaoLojaView />}
          {(view.startsWith('feiras-') || view === 'fila-pedidos') && <FeirasModule view={(view === 'fila-pedidos' ? 'fila' : view.slice(7)) as FeirasView} onNavigate={(v) => setView((v === 'fila' ? 'fila-pedidos' : 'feiras-' + v) as View)} onIrParaCalculadora={() => setView('calculadora')} />}
        </div>
        <AppFooter />
      </div>
    </div>
    </div>
  );
}

function App() {
  return (
    <PasswordGate>
      <I18nProvider>
        <LibrariasProvider>
          <MoedaProvider>
            <CalculadoraProvider>
              <AppShell />
            </CalculadoraProvider>
          </MoedaProvider>
        </LibrariasProvider>
      </I18nProvider>
    </PasswordGate>
  );
}

export default App;
