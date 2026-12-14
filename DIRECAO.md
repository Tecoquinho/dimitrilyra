# Dimitri Lyra — direção do site

## Ideia central: do roteiro ao quadro

Um modelo de difusão cria uma imagem tirando ruído, passo a passo. A película revela uma imagem a partir de grão. O site usa esse ponto de encontro como linguagem: **as imagens se revelam**, e tudo ao redor fala a língua do set (cabeçalho de cena, timecode, proporção de tela, folha de contato). A IA aparece no comportamento das imagens, sem circuitos, neon ou cara de produto de tecnologia.

## Identidade

| Elemento | Escolha | Por quê |
|---|---|---|
| Fundo | Preto quente `#0A0908` | Sala de cinema, não tela de software |
| Texto | Branco osso `#EDE7DC` | Menos agressivo que branco puro |
| Acento | Laranja de luz de segurança `#FF5A2E` | Laboratório fotográfico, tungstênio |
| Títulos | Archivo (largura variável) | O nome "des-anamorfiza" ao carregar, como uma lente de cinema |
| Destaques | Newsreader itálico | Voz autoral, editorial |
| Metadados | Courier Prime | A fonte do roteiro |

## Arquitetura

- **Home**: showreel em tela cheia → "Do roteiro ao quadro" (o processo, controlado pela rolagem) → trabalhos selecionados → chamada para contato.
- **Portfólio**: filtros (publicidade, filme, autoral, imagem) e duas vistas, Grade e Índice.
- **Projeto**: quadro de abertura, cena de roteiro, ficha técnica, vídeo, referência → resultado, galeria, créditos, próximo projeto.
- **Experimentos**: folha de contato com anotações de cada estudo.
- **Sobre**: apresentação, trajetória, especialidades, ferramentas.
- **Contato**: um briefing escrito como frase, enviado por WhatsApp ou e-mail, sem servidor.

PT na raiz, EN em `/en/`.

## Experiência

0. **Claquete**: abre a primeira visita com o nome e a função, bate e revela o showreel. Na Home, pode ser batida de novo, com som, contando as tomadas.
1. **Lente de estrutura**: o cursor sobre o showreel mostra o desenho de composição por baixo da cena.
2. **Revelação**: cada troca de cena passa pelo ruído antes de assentar.
3. **Processo na rolagem**: roteiro → ruído → composição → luz → quadro final.
4. **Índice**: passar o cursor por um título projeta o trabalho ao fundo.

Regras: o trabalho é sempre maior que a interface; nenhuma animação trava a leitura; `prefers-reduced-motion` é respeitado; no celular nada depende de hover.

## Referências consultadas (dezembro de 2026)

- [Circle Time Studio](https://www.circletimestudio.com/ai-studio), [Pulse](https://pulseworks.studio/en/), [YELLO3 RAY](https://www.yell03ray.com/): como estúdios de IA apresentam showreel e trabalhos.
- [James Cordatto](https://www.behance.net/jamescordatto), [Masha Trotzky](https://www.behance.net/trotzky): perfis de AI filmmakers no Behance.
- [Jason Bergh no Codrops](https://tympanus.net/codrops/2026/02/20/cinematic-presence-the-directors-cut-of-the-jason-bergh-experience/): portfólio de diretor com linguagem de película (lido pelo resumo da busca).

O que aproveitamos: vídeo em primeiro lugar e índice de projetos com prévia. O que evitamos: grade de cartões iguais e o discurso de "estúdio de tecnologia".
