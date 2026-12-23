# Treino de tempo

App para treinar o tempo na guitarra: ouve o que a pessoa toca pelo microfone e
mostra se cada nota caiu junto com o metrônomo, adiantada ou atrasada.

## Telas

- **Configurar**: BPM, subdivisão, modo dos Gráficos, som do metrônomo,
  acento no primeiro tempo, onde o clique toca (cada nota, cada tempo, só no 2 e
  no 4 ou um compasso sim e outro não), microfone, saída de som e
  calibração da latência.
- **Ajuste do microfone**: mede o ruído do ambiente, ouve notas fracas e fortes e
  acerta a detecção sozinho. Também dá para ajustar na mão.
- **Fases**: cada subdivisão em cada BPM é uma fase. Três estrelas liberam a
  próxima.
- **Jogo**: treino na pista de ritmo, com uma bolinha que corre na batida, um alvo
  para cada nota, a contagem (“1 e a”) e o combo de notas no tempo.
- **Gráficos**: o mesmo treino em números, com o desvio em ms, o ponteiro e os
  últimos compassos. Pode ser ao vivo ou gravado: a gravação é analisada no fim.
- **Resumo**: nota do treino, se correu ou arrastou, os gráficos, dicas e os
  últimos treinos.

## Rodar

```bash
npm install
npm run dev
```

O navegador só libera o microfone em `localhost` ou em HTTPS. Para testar no
celular, o endereço precisa ser HTTPS.

Antes de publicar:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

O build gera um site estático na pasta `out`, que serve em qualquer hospedagem
de arquivos, na raiz do domínio.

## Dados

- Não há servidor nem login. Configurações, estrelas e os últimos 6 treinos ficam
  no `localStorage` do navegador; o último resumo, só até fechar a aba.
- O áudio é analisado no aparelho e não é salvo nem enviado.

## Regras

- Uma nota está no tempo se errar até uma parte do intervalo entre as notas, então
  a margem diminui quando o BPM sobe. Nos Gráficos são 8%, entre 10 e 50 ms, e dá
  para escolher de 5% a 15% nos três pontinhos; no Jogo, que é para divertir, são
  15%, até 80 ms. Em notas mais rápidas que tercina a 80 BPM, a parte do Jogo
  cresce aos poucos até 25%: a margem ainda diminui, só que mais devagar.
- Na cabeça de cada tempo, que costuma ser acentuada, a margem é 30% maior, com o
  mesmo máximo.
- A tendência, a regularidade e as dicas do resumo usam sempre a margem
  de 8%, qualquer que seja a escolhida.
- A nota do treino é a porcentagem das notas tocadas que ficaram no tempo.
- As estrelas saem com 80%, 90% e 95%, em um treino de pelo menos 4 compassos e
  com 90% das notas tocadas.

## Detecção das notas

- O ataque é um salto de energia no espectro (spectral flux). De dois ataques
  mais próximos que o intervalo mínimo, fica o mais forte.
- O limite acompanha o ruído do ambiente, medido o tempo todo.
- Com a latência calibrada, a até 25 ms de cada nota esperada o limite cai para
  20%, para ouvir as notas fracas. O ruído ouvido na contagem segura essa queda;
  senão, o próprio ruído contaria como nota no tempo.
- O clique do metrônomo fica entre 2 e 4 kHz. O que só tem energia nessa faixa é
  ignorado, para o som do alto-falante não contar como nota.

## Organização

- `src/app`: páginas, cada uma com seus componentes em `_components`.
- `src/components`: componentes compartilhados, com Radix como base.
- `src/hooks`: acesso aos dados com TanStack Query, ao microfone e ao treino.
- `src/services`: armazenamento do navegador.
- `src/audio`: captura, metrônomo, detecção das notas, calibração e ajuste do
  microfone, sem React.
- `src/utils`: cálculos do treino, das fases e da pista, sem React nem
  armazenamento.
