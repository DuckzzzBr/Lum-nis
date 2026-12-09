# Créditos e licenças de terceiros

> ⚠️ **Pendências antes de publicar** (decisões do autor, não resolvidas aqui)
> 1. **Trilha sonora:** o jogo usa hoje uma **música provisória** gerada por código (`src/audio/music.ts`). A gravação "Eu Navegarei" usada no protótipo **não tem licença de distribuição**. Ela ficou fora do repositório e do build (pasta `local/`, ignorada pelo Git) e não deve ser publicada. Para lançar, é preciso uma trilha própria ou licenciada.
> 2. ~~Logo em Trajan Pro 3~~ **resolvido:** a logo foi refeita com contornos da Cinzel Bold (OFL), gerados por `tools/logo.ts`. A Trajan não é mais usada.
> 3. ~~Licença do projeto~~ **resolvido:** código, fases e arte próprios sob a licença MIT (arquivo `LICENSE`). As fontes continuam sob a OFL.

## Fontes
| Fonte | Autor | Licença | Uso |
|---|---|---|---|
| Cinzel | Natanael Gama | SIL Open Font License 1.1 | Títulos, interface e logo (contornos em `src/assets/logo.svg`, gerados por `tools/logo.ts`) |
| EB Garamond | Georg Duffner, Octavio Pardo | SIL Open Font License 1.1 | Texto corrido (via `@fontsource/eb-garamond`, self-hosted) |

Os textos completos da OFL acompanham os pacotes em `node_modules/@fontsource/*/LICENSE`. Se o jogo for distribuído sem eles (por exemplo, numa loja), incluir uma cópia da OFL junto com o build.

## Áudio
| Item | Origem | Licença |
|---|---|---|
| Música provisória | Gerada por código neste projeto (`src/audio/music.ts`) | Do próprio projeto |
| Efeitos sonoros | Sintetizados por código neste projeto | Do próprio projeto |

## Imagens
| Item | Origem | Licença |
|---|---|---|
| Ícone do app (prisma) | Desenhado para este projeto (`public/icon.svg`; PNGs gerados por `tools/icons.ts`) | Do próprio projeto |
| Mapa 3D, peças e tabuleiro | Desenhados por código neste projeto | Do próprio projeto |

## Código e ferramentas
Dependências de desenvolvimento (Vite, TypeScript, Vitest, Playwright, ESLint, Prettier, Zod) não fazem parte do jogo distribuído. As fontes Fontsource são as únicas dependências que vão para o build.
