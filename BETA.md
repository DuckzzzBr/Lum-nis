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
1. 🔴👤 **Licença da fonte da logo (Trajan Pro 3).** A logo usa os contornos dessa fonte da Adobe. Você precisa confirmar se a licença pela qual a fonte foi obtida permite logotipo em produto. Se não, eu redesenho a logo com Cinzel (licença livre, OFL). Isso muda o visual da logo, então a escolha é sua.
2. 🔴👤 **Licença do projeto.** Ainda não há `LICENSE`. As opções comuns são: fechada ("todos os direitos reservados"), código aberto (MIT ou GPL) ou código aberto com arte e fases reservadas.
3. 🔴👤 **Onde publicar.** O caminho preparado é o GitHub Pages (gratuito, com deploy automático): você cria o repositório e me passa o endereço, eu faço o push, e o jogo sai em `https://<usuário>.github.io/<repo>/`. Também dá para usar itch.io ou um domínio próprio.

## Recomendado antes ou logo depois do beta
- 🟡👤 **Trilha sonora.** A música gerada por código é aceitável para um beta. Para o lançamento, o ideal é uma trilha própria ou licenciada. Aqui você decide se mantém ou não.
- 🟡👤 **Revisão da curva de dificuldade (C2).** As fases 2, 4, 7, 12, 17 e 30 são candidatas a reescrita. Pelo combinado, mostro as mudanças antes de aplicar.
- 🟡 **Dicas escritas à mão.** Hoje a primeira dica é gerada automaticamente ("o alvo verde na coluna 5 ainda não recebe luz"). Textos didáticos por fase podem ser adicionados no campo `hints` de cada fase.
- 🟡 **Inglês (en-US).** A interface está só em pt-BR. A internacionalização estava na prioridade P4.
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
