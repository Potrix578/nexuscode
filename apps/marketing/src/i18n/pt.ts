import type { Messages } from "./en";

export const pt: Messages = {
  layout: {
    defaultTitle: "NexusCode — Workbench open-source para agentes de código",
    defaultDescription:
      "Usa Claude Code, Codex CLI, OpenCode e Antigravity numa única aplicação desktop rápida, com poupança automática de tokens, biblioteca de prompts e notas de projeto.",
    socialImageAlt: "Ambiente de trabalho NexusCode",
    homeLabel: "Página inicial do NexusCode",
    language: "Idioma",
    navFeatures: "Funcionalidades",
    navProviders: "Providers",
    navDownload: "Transferir",
    navGitHub: "GitHub",
    navCta: "Transferir",
    mitLicensed: "Open Source MIT",
    terms: "Termos",
    privacy: "Privacidade",
    security: "Segurança",
    legal: "Legal",
  },
  home: {
    title: "NexusCode — Workbench open-source para agentes de código",
    description:
      "Traz as tuas subscrições de Claude Code, Codex, OpenCode ou Antigravity para um workbench em grafite puro com poupança de tokens MCP, biblioteca de prompts, bloco de notas e voz.",
    headline: "Um workbench em grafite para todos os teus agentes.",
    lede: "Liga as subscrições de Claude Code, Codex, OpenCode ou Antigravity que já usas. Reduz o consumo de tokens com o Workspace MCP, guarda notas por projeto ao lado do código e trabalha sem saltos entre janelas.",
    primaryCta: "Transferir para Windows",
    secondaryCta: "Todas as builds",
    metaLicense: "Open source MIT",
    metaBuild: "Windows 10/11 (x64)",
    metaCost: "Usa a tua subscrição",
    filmWindowTitle: "NexusCode — Trailer oficial",
    filmWatchSound: "Ativar som",
    filmMuteSound: "Silenciar",
    filmPause: "Pausar",
    filmPlay: "Reproduzir",
    providersTitle: "Usa a tua própria subscrição",
    providersBody:
      "Inicia sessão com o CLI ou conta que já tens. O NexusCode comunica diretamente com os teus agentes locais via WebSocket, sem taxas extra por token.",
    providersBrowserSignIn: "Inicia sessão no browser dentro do NexusCode",
    providersGoogleSignIn: "Inicia sessão com a tua conta Google dentro do NexusCode",
    providersCopy: "Copiar",
    providersCopied: "Copiado",
    workspaceTitle: "Desenhado como um instrumento de estúdio, não como um chat.",
    workspaceBody:
      "Sem balões de conversa nem cartões a competir pela atenção. O Command Deck integrado fixa o prompt, seletor de modelos, ditado por voz e barra de estado no fundo da janela.",
    workspacePoint1Title: "Timeline estilo caderno técnico",
    workspacePoint1Body:
      "Prompts, diffs, chamadas de ferramentas e respostas aparecem num fluxo limpo de cima para baixo para rever refactors longos sem ruído.",
    workspacePoint2Title: "Command Deck e ditado por voz",
    workspacePoint2Body:
      "Muda de modelo, anexa contexto, dita tarefas por voz e acompanha o branch e uso de contexto numa barra de 28px.",
    workspaceTabActive: "Sessão ativa",
    workspaceTabDeck: "Command Deck",
    capabilitiesTitle: "Ferramentas nativas no workbench",
    capabilitiesLead:
      "Sessões longas batem sempre nos mesmos três problemas: janelas de contexto cheias, prompts repetidos e notas espalhadas. O NexusCode resolve tudo de raiz.",
    cap1Title: "Workspace MCP Token Saver",
    cap1Body:
      "Em vez de despejar ficheiros inteiros no contexto, os agentes consultam o repositório com ferramentas cirúrgicas — search, outline, read_lines e diff — com medidor de contexto e compactação num clique.",
    cap1Tag: "Ativo no Codex, Claude Code e OpenCode",
    cap2Title: "Biblioteca de Prompts e Bloco de Notas",
    cap2Body:
      "Guarda templates de auditoria, refactor e revisão por projeto ou globalmente, e mantém notas Markdown persistentes prontas a injetar em qualquer sessão num clique.",
    cap2Tag: "Guardado localmente por projeto",
    cap3Title: "Definições Horizontais e Temas Mini-Workbench",
    cap3Body:
      "Configura providers, ferramentas, voz e aparência numa navegação horizontal em dois níveis com pré-visualização real — Graphite, Crimson, Grove, Ocean, Ember e Iris.",
    cap3Tag: "Troca instantânea, sem reiniciar",
    cap4Title: "Local-first e pronto para remoto",
    cap4Body:
      "A app desktop Electron inclui o seu próprio servidor Node WebSocket, permitindo trabalhar localmente ou ligar a partir de um browser na tua rede.",
    cap4Tag: "Arquitetura WebSocket single-origin",
    downloadSectionTitle: "Transferir o NexusCode",
    downloadSectionBody:
      "Começa com o instalador Windows pronto a correr ou compila diretamente a partir do repositório MIT em macOS e Linux.",
    winCardTitle: "Instalador desktop para Windows",
    winCardMeta: "Windows 10 e 11 · x64 · Executável .exe",
    winCardCta: "Transferir instalador",
    winCardSmartScreen:
      "Build open-source ainda sem certificado EV: se o Windows SmartScreen avisar na primeira execução, clica em Mais informações → Executar mesmo assim, ou compila a partir do código.",
    sourceCardTitle: "Compilar do código (macOS, Linux e Web)",
    sourceCardBody:
      "Clona o repositório e arranca o workbench desktop ou servidor web localmente com Node.js e Vite+.",
    sourceCopy: "Copiar comandos",
    sourceCopied: "Copiado",
    allReleasesLink: "Ver todas as releases no GitHub",
  },
  download: {
    title: "Transferir NexusCode",
    description:
      "Transfere o instalador desktop Windows x64 do NexusCode ou compila a partir do código para macOS, Linux e Web.",
    breadcrumb: "Transferir",
    heading: "Transferir NexusCode",
    lede: "Instalador desktop autónomo para Windows x64, mais instruções diretas para correr o cliente web ou compilar a partir do código.",
    latestLabel: "Versão atual",
    releasesFallback: "Releases no GitHub",
    windowsTitle: "Windows",
    windowsArch: "Windows 10, 11 (x64)",
    windowsFormat: "Instalador NSIS (.exe)",
    windowsButton: "Transferir .exe",
    smartScreenTitle: "Nota sobre o SmartScreen",
    smartScreenBody:
      "As builds comunitárias ainda não têm assinatura EV. Se o Windows Defender SmartScreen apresentar aviso, escolhe Mais informações → Executar mesmo assim, ou compila localmente a partir do código MIT.",
    sourceTitle: "macOS, Linux e Web",
    sourceSubtitle: "Executa localmente a partir do repositório open-source",
    sourceNote:
      "Instaladores nativos para macOS (.dmg) e Linux (.AppImage / .deb) estão no roadmap. Até lá, podes arrancar o workbench completo em dois comandos:",
    checksumNote: "Verifica o código e notas de lançamento em",
    releasesPage: "GitHub Releases",
    copy: "Copiar",
    copied: "Copiado",
  },
};
