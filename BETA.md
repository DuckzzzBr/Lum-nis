# Lumínis: checklist do beta oficial

Situação em 09/12/2026. ✅ = pronto e testado; 🟡 = funciona, mas há melhoria planejada; 🔴 = bloqueia o beta; 👤 = depende de decisão ou ação do autor.

## Pronto
| Área | Estado | Como foi verificado |
|---|---|---|
| 30 fases, todas solucionáveis | ✅ | Testes unitários (solução de cada fase vence) e E2E (as 30 jogadas pela interface real, no desktop e no celular) |
| Motor de luz, portas, cristais, filtros | ✅ | 230 testes unitários, inclusive paridade com o gerador original |
| Desfazer/refazer, dica em 2 níveis, estrelas, meta de ações, prévia do feixe | ✅ | Testes unitários + E2E |
| Progresso salvo, versionado, com migração do protótipo | ✅ | Testes de migração, dados corrompidos, versão futura |
| Exportar / importar / apagar progresso | ✅ | Testes unitários (o fluxo de arquivo foi conferido à mão) |
| Funciona offline e é instalável (PWA) | ✅ | E2E: carrega, abre o mapa e uma fase sem rede |
| Teclado (tabuleiro, inventário, atalhos), leitores de tela, movimento reduzido | ✅ | E2E: fase 1 vencida só com teclado |
| Mapa 3D sem quedas de quadro | ✅ | p95 de 540 ms caiu para 35 ms; ~1 ms de JS por quadro |
| Carregamento inicial | ✅ | 36 KB gzip (orçamento de 120 KB verificado no CI); fontes à parte |
| Sem a música protegida no jogo | ✅ | A gravação do protótipo ficou fora do Git e do build; a música atual é gerada por código |
| CI (lint, formatação, tipos, testes, build, orçamento, E2E) e deploy no GitHub Pages | ✅ | Workflows prontos em `.github/workflows/`; rodam assim que houver repositório |

## Bloqueia o beta (👤 decisões suas)
1. ✅ **Logo:** refeita com contornos da Cinzel Bold (OFL), gerados por `tools/logo.ts`. A Trajan Pro 3 saiu do projeto.
2. ✅ **Licença do projeto:** MIT (arquivo `LICENSE`). Versão marcada como `1.0.0-beta.1`.
3. 🔴👤 **Onde publicar.** O caminho preparado é o GitHub Pages (gratuito, com deploy automático): você cria o repositório e me passa o endereço, eu faço o push, e o jogo sai em `https://<usuário>.github.io/<repo>/`. Também dá para usar itch.io ou um domínio próprio.

## Recomendado antes ou logo depois do beta
- 🟡👤 **Trilha sonora.** A música gerada por código é aceitável para um beta. Para o lançamento, o ideal é uma trilha própria ou licenciada. Aqui você decide se mantém ou não.
- 🟡👤 **Revisão da curva de dificuldade (C2).** As fases 2, 4, 7, 12, 17 e 30 são candidatas a reescrita. A fase 8 ("Reunião") também: o texto pede para contornar a parede com o verde, mas a solução gravada leva a luz branca por cima da parede sem usar o prisma. Pelo combinado, mostro as mudanças antes de aplicar.
- 🟡 **Dicas escritas à mão:** prontas nas fases 1–10, em pt-BR e en-US. Nas fases 11–30, a primeira dica é gerada automaticamente ("o alvo verde na coluna 5 ainda não recebe luz").
- ✅ **Inglês (en-US):** interface, nomes e textos das fases traduzidos; o idioma segue o navegador e pode ser trocado em Configurações.
- 🟡 **Mais conteúdo** (mundos temáticos, 60+ fases, desafio diário, editor): o gerador `tools/generate.ts` já produz fases verificadas. A parte visual dos mundos precisa da sua aprovação.
- 🟡 **Telemetria anônima:** não existe; ligar exige decidir o destino dos dados.

## Como rodar
```
npm ci
npm run dev          # desenvolvimento (http://localhost:5173)
npm run check        # lint + tipos + testes
npm run e2e          # testes de ponta a ponta (usa o Edge do Windows)
npm run build        # gera dist/ pronto para publicar
node tools/generate.ts --spec '{"src":2,"walls":3,"pm":2,"im":2,"targets":3,"mix":1}' --seed 100
```
