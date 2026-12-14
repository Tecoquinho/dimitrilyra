# Dimitri Lyra — portfólio

Site estático em [Astro](https://astro.build), em português (`/`) e inglês (`/en/`). A direção criativa está em [DIRECAO.md](DIRECAO.md).

## Ver no computador

```powershell
npm install
```

```powershell
npm run dev
```

Abra `http://localhost:4321`.

## Antes de divulgar

Tudo o que está no site hoje é **demonstrativo**: os projetos, as marcas, as imagens (desenhadas por `scripts/gerar-placeholders.py`), a trajetória e a lista de ferramentas.

- [ ] Trocar os projetos e experimentos pelos seus.
- [ ] Preencher e-mail, WhatsApp, redes e showreel em `src/config/site.ts`.
- [ ] Trocar o retrato em `src/assets/retrato.jpg`.
- [ ] Revisar os textos, a trajetória (`about.timeline` em `src/i18n/ui.ts`, nos dois idiomas) e as ferramentas (`site.ts`).
- [ ] Trocar `public/og.jpg` (a imagem que aparece ao compartilhar o link).
- [ ] Mudar `demo: true` para `demo: false` em `site.ts`. Isso tira o aviso e libera os buscadores.

## Adicionar um projeto

```powershell
npm run novo-projeto -- "Nome do Projeto"
```

Isso cria `src/content/projects/nome-do-projeto/`. Coloque as imagens ali, edite o `index.md` e mude `draft` para `false`.

| Campo | O que faz |
|---|---|
| `order` | Posição na lista (menor primeiro) |
| `featured` | Entra no showreel da capa (até 5) e nos destaques (até 4) |
| `cover` | Imagem principal |
| `gallery` | Outros quadros |
| `reference` | Ativa o comparador referência → resultado |
| `video` | Link do Vimeo ou YouTube |

Para apagar um projeto, apague a pasta. Imagens em JPG ou PNG grandes (até uns 2400 px de largura) são convertidas e redimensionadas sozinhas.

A seção "Do roteiro ao quadro" usa a capa do projeto `mare-alta` (sem ele, a do primeiro da lista). O texto dela está em `process`, no arquivo `src/i18n/ui.ts`.

**Experimentos** funcionam do mesmo jeito, em `src/content/experiments/`: uma pasta com `index.md` e `capa.jpg`.

**Vídeos:** hospede no Vimeo ou YouTube e cole o link. Para um loop mudo na capa, coloque um MP4 curto e leve em `public/videos/` e informe em `showreel.loop`.

## Publicar no GitHub Pages

A publicação é automática (`.github/workflows/deploy.yml`): cada envio para a branch `main` atualiza o site.

1. Crie um repositório no GitHub. No plano gratuito ele precisa ser **público**.
2. No repositório, abra **Settings › Pages** e em **Source** escolha **GitHub Actions**.
3. Nesta pasta, envie o código (troque `SEU-USUARIO` e `SEU-REPOSITORIO`):

```powershell
git init -b main
```

```powershell
git add .
```

```powershell
git commit -m "Primeira versao do site"
```

```powershell
git remote add origin https://github.com/SEU-USUARIO/SEU-REPOSITORIO.git
```

```powershell
git push -u origin main
```

4. Acompanhe na aba **Actions**. O endereço será `https://SEU-USUARIO.github.io/SEU-REPOSITORIO/`. Se o repositório se chamar `SEU-USUARIO.github.io`, o site fica na raiz.

Para atualizar depois:

```powershell
git add .; git commit -m "Novo projeto"; git push
```

**Domínio próprio:** registre o domínio, configure em **Settings › Pages › Custom domain** (o GitHub mostra os registros de DNS) e rode a publicação de novo na aba Actions.

**Limites do GitHub Pages:** site de até 1 GB e cerca de 100 GB de tráfego por mês, por isso os vídeos ficam no Vimeo ou YouTube. O serviço não permite usar o Pages como loja ou plataforma comercial; um portfólio com contato não é esse caso. Detalhes em [limites do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).
