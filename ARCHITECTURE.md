# Lumínis: arquitetura atual (protótipo)

Fonte analisada: `Downloads/Lumínis.html` (4,36 MB, 884 linhas; o briefing chama o arquivo de `prisma.html`), `gen.js`, `run1.js` e `levels_11_30.json`. Data: 09/12/2026.

## 1. O que existe

| Linhas | Bloco | Observações |
|---|---|---|
| 1 | Casca HTML externa (`<!doctype html><html><head>…<body>`) | Sobrou de uma exportação: o documento real começa na linha 2, com um **segundo** `<!DOCTYPE html>` dentro do `<body>`. HTML inválido; `charset=utf8` também está fora do padrão. |
| 7 | Google Fonts (Cinzel, EB Garamond) | Carregadas em tempo de execução, sem fallback offline. |
| 9–87 | CSS (~80 regras) | Tokens em `:root` (`--gold`, `--head`, `--body`…). |
| 92–115 | Menu com logo SVG | Logo = contornos de Trajan Pro 3 (linha 98, 20 KB de `path`) + feixe em gradiente. |
| 116–128 | Telas `#map` e `#game` | Alternadas com `hidden`; sem roteamento nem transição. |
| 130–150 | Modal de configurações | `role=dialog`, mas sem *focus trap*. |
| 151 | `<audio id="bgm" src="data:audio/mpeg;base64,…">` | **3,2 MB de MP3 em base64 (4,27 MB de texto)**, com `preload="auto"`. É 98% do arquivo. As tags ID3 (`major_brand=dash`, `Lavf61`) indicam que é uma conversão de um stream DASH, ou seja, uma cópia de gravação existente. |
| 157–198 | `levels` | 30 fases: grade 10×7, `inv`, `doors`, `name`, `info`. |
| 199–299 | Motor do puzzle + entrada | `trace()`, `recalc()` (ponto fixo das portas) e clique no canvas. A lógica mistura estado global com DOM. |
| 300–390 | Render do puzzle (Canvas 2D) | 1200×840, `shadowBlur` em cada feixe e peça. |
| 391–454 | `Music`, `ST` (configurações), `Sfx` (osciladores Web Audio), `Prog` (progresso) | Duas chaves no `localStorage`, sem versão. |
| 455–863 | `World` (motor WebGL 1 próprio) | Geometria gerada em JS; 1 shader principal com ~11 "materiais" codificados em `aM.x`; céu procedural; neblina; rótulos num canvas 2D sobreposto; fallback 2D; qualidade adaptativa (`qs` de 1 a 0,5). |
| 864–879 | Navegação + laço de desenho | `requestAnimationFrame(loop)` do puzzle roda **para sempre**, inclusive no mapa e no menu. |

### Regras do motor de luz (como estão implementadas hoje)
- Direções: 0=→, 1=↓, 2=←, 3=↑. `/` mapeia `[3,2,1,0]`; `x` (o `\`) mapeia `[1,0,3,2]`.
- Cor como máscara de bits: R=1, G=2, B=4. Alvo aceso ⇔ a soma (OR) das cores que chegam é **exatamente** a cor dele.
- Divisor `q`/`z`: o feixe segue reto **e** gera um ramo refletido (como `/` ou `x`).
- Prisma: só emite as componentes presentes; R gira à esquerda (d+3), G segue reto, B gira à direita (d+1); o feixe original termina.
- Filtro: `c &= máscara`; se zerar, o feixe morre.
- Cristal `k`: absorve o feixe; qualquer toque reprova a fase.
- Fontes e paredes bloqueiam; portas fechadas bloqueiam.
- Portas: até 5 iterações de ponto fixo (uma porta abre se **todos** os alvos da cor dela estiverem acesos).
- Limites: 120 passos por feixe; teto de feixes processados: **80 no jogo, 150 no `gen.js`**.

### Gerador (`gen.js` + `run1.js`)
Coloca fontes, paredes e peças ao longo do feixe; põe alvos nas pontas e cruzamentos; acrescenta portas e cristais; vira 75% das peças pré-colocadas; recusa a fase se ela já começar vencida ou se alguma peça da solução for dispensável. `randomSearch` mede quantas configurações aleatórias vencem. **Não verifica unicidade** da solução.

## 2. Verificação feita agora
Harness em `analysis/verify-levels.html`, com o motor copiado do jogo e rodado no navegador embutido (a máquina não tem Node):
- **Fases 11–30:** grade, inventário e portas do jogo batem com `levels_11_30.json`; as 20 soluções vencem com teto 80 e 150; nenhuma é truncada e nenhuma porta oscila. ✅
- **Fases 1–10:** não têm solução registrada. A busca exaustiva achou solução para 1–5 e 7–10. A 6 estourou o limite da busca, mas a resolvi à mão (filtro R + `x` em (7,1); filtro G + `/` em (7,5)). Nenhuma das 30 começa vencida.
- **Acerto ao acaso** (5000 tentativas aleatórias, mesmo método do `gen.js`): fase **7: 148** (só tem peças para girar, ~2⁵ combinações), fase **2: 55**, fase **4: 25**, 10: 16, 9: 13, **17: 5**, 3 e 8: 6, 12 e 13: 1, demais: 0.
- **"Há uma única solução" é falso** em várias fases. Configurações vencedoras distintas, em buscas que terminaram: fase 12: 3; 16: 3; 22: 4 (a contagem inclui variações com peça sobrando).
- **3D** (navegador embutido, sem GPU dedicada; dado indicativo): 46,6 mil triângulos estáticos + ~0,5 mil de sombras; mediana de 35 ms por quadro e p95 de 540 ms; a qualidade adaptativa caiu ao piso (0,5) em poucos segundos. Ainda faltam medidas em celular médio e notebook reais.

## 3. Problemas encontrados

**Estrutura e carregamento**
1. Documento HTML duplicado/aninhado (linha 1 + linha 2).
2. MP3 embutido: 4,27 MB precisam ser baixados e interpretados antes de qualquer coisa. Sozinho, isso inviabiliza a meta de < 3 s em 4G.
3. Fontes do Google em tempo de execução: sem elas (offline/PWA), o canvas usa Georgia.
4. Tudo em escopo global; o `onclick` inline chama `pick` global; não há como testar a lógica sem DOM.

**Motor do puzzle**
5. Teto de feixes diferente entre jogo (80) e gerador (150): uma fase gerada pode vencer no gerador e falhar no jogo. Nenhuma das 30 é afetada hoje, mas é uma armadilha.
6. Ciclos de feixe (luz presa entre espelhos/divisores) não são detectados; o resultado depende dos tetos.
7. O ponto fixo das portas para depois de 5 iterações sem avisar se oscilou.
8. `trace` e `recalc` dependem das globais `grid`, `li` e `levels`; a fonte da regra está duplicada em `gen.js`.
9. As fases 1–10 não têm solução registrada; os textos de 12–30 são genéricos; a 20 cita portas que não existem; "única solução" é falso (ver §2).

**Renderização e desempenho**
10. O laço do puzzle (`draw()` a 60 fps com `shadowBlur`) nunca para, mesmo com a tela escondida.
11. `World.dynamic()` reconstrói em JS, **a cada quadro**, a geometria de 30 plataformas, 30 maçãs (esferas), Newton e partículas, e cria arrays e `Float32Array` novos: muita coleta de lixo e travadas (p95 de 540 ms).
12. Árvores, grama e flores são assadas num único buffer gigante: sem culling, sem instancing e sem LOD real (só a troca "far" na construção).
13. Um único quad de 1000×1000 no chão, mais trilha a 4–5 cm acima, com near = 0,5 / far = 500: risco de *z-fighting* em GPUs com profundidade de 16 bits (celular). Quanto aos objetos que "somem ao girar", o depth test está correto; a hipótese restante é precisão de profundidade, a confirmar em aparelho.
14. `filter: brightness()` no `<html>` (configuração "Brilho") obriga a compor a página inteira, inclusive o WebGL, a cada quadro. Somado ao `backdrop-filter` do cartão do mapa, pesa no celular.
15. A qualidade adaptativa só desce, nunca sobe de volta.

**UX e acessibilidade**
16. O puzzle só funciona com mouse ou toque no canvas: sem teclado, sem foco, sem rótulos ARIA na grade.
17. `buildTools()` refaz o `innerHTML` a cada clique e perde o foco do teclado.
18. O modal não prende o foco; `prefers-reduced-motion` é ignorado (só existe o "calm" manual).
19. O modo daltônico mostra letras em alvos e portas, mas os feixes continuam só com cor.
20. Sem desfazer, dica, estrelas, tela de vitória ou transições; o "Ações" conta giros, colocações e remoções sem meta.

**Áudio e dados**
21. O `AudioContext` dos efeitos não é suspenso em segundo plano; os efeitos são sintetizados sem mixagem (sem bus nem master).
22. `localStorage` sem versão nem migração (`luminis-settings`, `luminis-progress`); sem exportar, importar ou apagar progresso.

## 4. Pendências legais (decisão sua, não resolvidas)
- **Música "Eu Navegarei"**: gravação de terceiros, provavelmente extraída de uma plataforma de streaming (metadados DASH). Não pode ser publicada sem licença. Vou trocá-la por um placeholder livre de direitos e marcar isso em `CREDITS.md`.
- **Trajan Pro 3** (Adobe): o uso em logotipo convertido em curvas costuma ser permitido tanto pelo Adobe Fonts quanto pela EULA de desktop da Adobe. **Isso depende de como a fonte foi obtida** (assinatura Creative Cloud, licença comprada ou outra fonte) e precisa ser confirmado por você nos termos vigentes; não é parecer jurídico. Alternativa sem risco: a Cinzel (OFL), inspirada nas mesmas capitulares romanas, que o jogo já usa.
- **Cinzel e EB Garamond**: SIL OFL 1.1; podem ser hospedadas junto com o jogo, mantendo o arquivo de licença.
- **Licença do projeto**: ainda não definida (ver o plano).

## 5. Estrutura atual (após a etapa A6)
```
src/
  core/        regras puras, sem DOM: constants, trace, evaluate (portas), level, session (cliques), solver
  data/        levels/<id>.json, campaign.json (ordem), index.ts (carrega), schema.ts (zod, só testes/ferramentas)
  render/      puzzle-canvas.ts: desenho do tabuleiro em Canvas 2D
  ui/          puzzle-screen.ts (tela da fase), settings-panel.ts, dom.ts
  world/       world.js: mapa 3D (motor WebGL do protótipo, intacto; dependências injetadas)
  audio/       music.ts (trilha provisória sintetizada), sfx.ts
  storage/     save.ts: save versionado (v1) com migração das chaves do protótipo
  app.ts       liga os módulos e alterna menu, mapa e fase
tools/         solve.ts, format-levels.ts, level-files.ts, gen.cjs/run1.cjs (gerador original)
tests/         engine, levels (30 soluções + schema), session, save
```
Itens da §3 já resolvidos: 1, 2, 3, 4, 5 (um único motor; teto explícito), 7 (oscilação reportada), 8, 10 (o laço do puzzle pausa fora da tela), 17 (bandeja sem `onclick` inline; o foco ainda se perde, o que fica para a Fase D) e 22 (save versionado; exportar e importar ficam para a Fase F).