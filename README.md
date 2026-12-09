# Lumínis

Um puzzle de luz, prismas e cores inspirado em Newton. Guie feixes com espelhos, divisores e prismas, misture cores, passe por filtros e abra portas ao longo de 30 fases, caminhando por um mapa 3D de Woolsthorpe.

**Beta 1.0.0-beta.1:** funciona no navegador (desktop e celular), pode ser instalado como app e roda offline.

## Como jogar
- Escolha uma peça no inventário e toque numa casa vazia. Toque num espelho para girá-lo.
- Leve cada cor ao alvo da mesma cor. Cores que chegam juntas se misturam (vermelho + verde = amarelo).
- Filtros só deixam passar as cores da letra deles. Portas abrem quando o alvo da cor delas acende. Cristais não podem ser tocados pela luz.
- Atalhos: setas e Enter no tabuleiro, 1–9 para escolher peças, Ctrl+Z / Ctrl+Y para desfazer e refazer, H para dica, R para reiniciar.

## Desenvolvimento
Requer Node.js 24 ou mais recente.

```
npm ci
npm run dev       # http://localhost:5173
npm run check     # lint + tipos + testes unitários
npm run e2e       # testes de ponta a ponta (Playwright)
npm run build     # gera dist/
```

Ferramentas:
- `node tools/generate.ts --spec '<json>' --seed N` gera fases novas e verificadas
- `node tools/solve.ts` confere se cada fase tem solução
- `node tools/logo.ts` redesenha a logo a partir da fonte Cinzel

A arquitetura está descrita em [ARCHITECTURE.md](ARCHITECTURE.md), o plano em [PLAN.md](PLAN.md) e o estado do beta em [BETA.md](BETA.md).

## Licença
Código, fases e arte própria: [MIT](LICENSE). Fontes Cinzel e EB Garamond: SIL Open Font License 1.1. Detalhes em [CREDITS.md](CREDITS.md).
