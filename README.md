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

Tudo isso se faz pelo painel (`/admin/`, explicado no fim deste arquivo):

- [ ] Trocar os projetos e experimentos pelos seus (aba **Trabalhos** e aba **Experimentos**).
- [ ] Preencher e-mail, WhatsApp, redes e showreel (aba **Ajustes**).
- [ ] Trocar o retrato e a imagem de compartilhamento (aba **Ajustes**).
- [ ] Revisar os textos e a trajetória, nos dois idiomas (aba **Textos do site**), e as ferramentas (aba **Ajustes**).
- [ ] Desligar o **Modo demonstração** (aba **Ajustes**). Isso tira o aviso e libera os buscadores.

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

A seção "Do roteiro ao quadro" usa a capa do projeto escolhido em **Ajustes** no painel (`processWork`).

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

## Painel do site

Endereço: https://tecoquinho.github.io/dimitrilyra/admin/

| Aba | O que muda |
|---|---|
| **Trabalhos** | Adicionar, editar, ordenar, esconder e excluir, com prévia antes de publicar |
| **Experimentos** | Adicionar, editar, esconder e excluir os testes da folha de contato |
| **Textos do site** | Tudo o que está escrito no site, em português e inglês |
| **Ajustes** | Contatos e redes, nome, showreel, ferramentas, retrato, categorias, moldura de TV e modo demonstração |

Cada gravação vira um commit na `main`, e o site se atualiza sozinho em cerca de 2 minutos.

### Criar o código de acesso (uma vez, na conta dona do repositório)

1. Abra https://github.com/settings/personal-access-tokens/new
2. Dê um nome (por exemplo, `painel-dimitri`) e escolha a validade.
3. Em **Repository access**, marque **Only select repositories** e escolha só `dimitrilyra`.
4. Em **Permissions → Repository permissions → Contents**, escolha **Read and write**.
5. Gere o código, copie e envie ao Dimitri por uma conversa privada.

Quem tiver o código consegue alterar os arquivos do site. Para cancelar o acesso, apague o código na mesma tela do GitHub.
Quando vencer, crie outro.

### Entrar com senha

Depois de entrar com o código, abra **Ajustes › Senha do painel**, clique em **Gerar senha**, anote a senha num lugar seguro e salve.
Dali em diante o painel pede só a senha.

A senha protege o código cifrando-o dentro do site (`src/data/access.json`). O repositório é público, então qualquer pessoa pode
baixar esse arquivo e testar senhas sem limite. Por isso o painel só aceita senhas longas (5 palavras diferentes) e sugere uma sorteada.

- Se a senha vazar, trocá-la **não basta**: a versão antiga continua no histórico do GitHub. Apague o código em
  https://github.com/settings/personal-access-tokens, crie outro e salve a senha de novo.
- Quando o código vencer, o painel avisa. Crie outro, entre com ele e salve a senha de novo.

### Usar

Abra o painel, cole o código e clique em **Entrar**. Em **+ Novo trabalho**, preencha os campos, clique em
**Visualizar** e depois em **Salvar e publicar**. Vídeos entram por link do Vimeo ou do YouTube.

### Onde as mudanças ficam guardadas

- Ajustes: `src/data/config.json`.
- Textos: `src/data/texts.json` guarda só o que é diferente dos originais de `src/i18n/ui.ts`.
  Um texto novo no código precisa de um campo em `src/scripts/admin/texts.ts` para aparecer no painel.

### Antes de mexer no site pelo computador

O painel grava direto no GitHub. Rode `git pull` antes de editar qualquer arquivo.

A prévia (`src/pages/admin/previa.astro`) repete a marcação de `src/views/Project.astro` e `src/components/Card.astro`:
ao mudar o desenho da página de um trabalho, atualize as duas.
