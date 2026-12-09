# Lumínis: plano em etapas

**Andamento (09/12/2026):** fase A completa (0, A1–A9 ✅); B1 ✅ (mapa sem reconstrução de geometria por quadro); C1 ✅ (desfazer/refazer, dicas, estrelas, prévia); D1 ✅ (teclado, ARIA, movimento reduzido); F1 ✅ (PWA offline, exportar/importar/apagar progresso). O que falta para o beta oficial está em [BETA.md](BETA.md).

Regra fixa em todas as etapas: **as 30 soluções conhecidas rodam como teste a cada commit** (as 20 de `levels_11_30.json` mais 10 que vou registrar para as fases 1–10). Um commit por etapa, e um resumo curto ao fim de cada uma.
Legenda: 🛑 = preciso da sua aprovação antes de começar.

## Etapa 0: pré-requisitos (seus)
- Instalar **Node.js LTS** e **Git** nesta máquina (hoje nenhum dos dois existe; sem eles não há Vite, Vitest nem commits).
- Definir onde o repositório vai morar e se vai para o GitHub (necessário para o CI no GitHub Actions).

## Fase A: fundação (prioridade 1)
A1. 🛑 **Esqueleto Vite + TypeScript** (`strict`), ESLint, Prettier e Vitest. Por enquanto o jogo roda igual: o JS antigo é importado como está.
A2. **`src/core/` (lógica pura, sem DOM)**: `types.ts`, `trace.ts`, `solve.ts` (ponto fixo das portas com detecção de oscilação), `level.ts`. Um único motor compartilhado por jogo, gerador e testes, com tetos explícitos (`maxBeams`, `maxSteps`) e detecção de ciclos. Nesta etapa os tetos ficam **com o comportamento atual** (sem mudar nenhuma regra).
A3. **Testes do motor**: reflexão (4 direções × 2 espelhos), prisma (subconjuntos de cor), mistura, filtros, divisor, cristal, porta simples, portas encadeadas, oscilação, as 30 soluções e "nenhuma fase começa vencida".
A4. **Fases em JSON + schema** (`src/data/levels/*.json`, validação com Zod, que só entra nas ferramentas e nos testes, não no bundle do jogo). Campos novos: `solution`, `hints[2]`, `par` (meta de movimentos), `world`.
A5. **Assets fora do código**: `assets/audio/` (carregado só ao tocar em "Jogar"), `assets/logo.svg`, fontes Cinzel e EB Garamond em WOFF2 self-hosted. MP3 trocado por placeholder livre de direitos.
A6. **Módulos de UI e serviços**: `render/puzzle-canvas.ts`, `world/` (motor 3D atual movido sem reescrever), `audio/`, `ui/`, `storage/` (save versionado v1 com migração do formato atual), `i18n/`. O laço do puzzle passa a pausar quando a tela está escondida.
A7. **Gerador como CLI**: `tools/gen.ts --spec difficulty.json --seed N --out …`, usando `src/core`. Saída no novo schema, com verificação, contagem de acerto ao acaso e solver de unicidade (busca exaustiva com poda).
A8. **Playwright E2E**: menu → mapa → fase 1 → aplicar solução → vitória → volta ao mapa com a fase 2 liberada. Também o fallback sem WebGL.
A9. **CI** (GitHub Actions): lint, typecheck, Vitest, build e Playwright.

## Fase B: 3D e desempenho (prioridade 2)
B1. **Medição antes de decidir**: página de benchmark com fps, tempo de quadro p50/p95, triângulos e draw calls, em celular médio (você testa no aparelho) e no notebook. Mesma rota de câmera nos dois motores.
B2. Correções que valem **em qualquer motor**: geometria dinâmica sem realocar (buffers fixos + uniforms/instancing para maçãs, plataformas e Newton); grama e árvores instanciadas em blocos com culling por distância e frustum; chão em malha subdividida; profundidade com near maior e far menor; brilho aplicado no shader em vez de CSS `filter`; qualidade adaptativa que também volta a subir.
B3. 🛑 **Decisão Three.js × motor próprio**, com os números de B1 e B2. Hoje minha aposta é **manter o motor próprio organizado**: a cena tem ~47 mil triângulos e um só shader, e o gargalo medido é a reconstrução por quadro em JS (que B2 resolve), não a falta de recursos. O Three.js acrescentaria ~150 KB gzip. Decidimos com os dados.
B4. Confirmar e corrigir objetos que somem ao girar (teste com GPU de profundidade de 16 bits).

## Fase C: conteúdo (prioridade 3)
C1. Desfazer/refazer, botão de dica (2 níveis), contador com estrelas (1–3 pela meta `par`), pré-visualização do feixe ao escolher a peça.
C2. Revisão das 30 fases: usar as métricas (acerto ao acaso, nº de soluções, nº de peças) mais partidas reais. Candidatas a refazer: **7** (148/5000 ao acaso), **2**, **4**, **12**, **17**, **30** (gerar a versão planejada). 🛑 Antes de reescrever, mostro a nova ordem e a lista de mudanças.
C3. Fases didáticas por mecânica (divisor, cristal, porta, filtro + prisma) antes das combinações; dicas reais escritas por fase.
C4. 🛑 Mundos temáticos (pomar, lagoa, colina, observatório) com chefe-puzzle: proposta visual antes de implementar.
C5. 60+ fases; desafio diário (semente = data, gerado no cliente pelo `src/core`).
C6. Editor de fases + compartilhamento por código/URL (fase compactada em base64url, validada pelo schema).

## Fase D: UI/UX (prioridade 4)
Título animado, seleção de mundos/fases, vitória com estrelas, créditos, tutorial interativo na fase 1, layout responsivo (retrato e paisagem), teclado completo no grid (setas + Enter/Espaço + atalhos), ARIA, contraste AA, padrões ou traços nos feixes no modo daltônico, `prefers-reduced-motion`, pt-BR + en-US. 🛑 Se a mudança de visual for grande, mostro antes.

## Fase E: áudio (prioridade 5)
Bus de mixagem (master, música, efeitos), pausa em segundo plano, autoplay só depois do primeiro gesto, conjunto de efeitos coeso, música por mundo em loop sem emenda (Web Audio com `loopStart`/`loopEnd`, porque `<audio loop>` deixa um vão). As fontes de áudio dependem de licença (ver pendências).

## Fase F: produto (prioridade 6)
Save versionado com exportar/importar/apagar (com confirmação); PWA (manifest, ícones, service worker); telemetria opcional, anônima e só com consentimento (🛑 escolher destino); Capacitor; Tauri opcional.

## Pendências legais (aguardam você)
1. Música "Eu Navegarei": licença ou trilha própria. Placeholder entra em A5.
2. Trajan Pro 3 na logo: confirmar a origem da licença, ou trocar por Cinzel (OFL).
3. Licença do projeto: sugiro **código sob MIT ou proprietário** (se for vender, proprietário) e **arte, fases e áudio "todos os direitos reservados"**. A decisão é sua.
4. `CREDITS.md` nasce em A5 com todas as atribuições.
