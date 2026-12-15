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

## Site na Vercel e painel com senha na Cloudflare

Neste arranjo o site fica na Vercel, o código e os trabalhos continuam no GitHub, e um pequeno servidor gratuito da Cloudflare
(`cloudflare/painel.js`) guarda o código do GitHub e confere a senha. O Dimitri entra só com a senha, e o navegador dele nunca vê o código.
Cada gravação do painel vira um commit no GitHub, e a Vercel publica sozinha.

> O plano gratuito da Vercel (Hobby) é só para uso não comercial. Se o site passar a captar clientes, confira os termos
> em vercel.com/legal/terms. A Cloudflare Pages seria a alternativa gratuita sem essa regra.

**1. Vercel.** Em https://vercel.com/new, entre com o GitHub, importe o repositório `dimitrilyra` e clique em **Deploy**
(o Astro é reconhecido sozinho). Anote o endereço, por exemplo `https://dimitrilyra.vercel.app`. Em **Settings › Environment Variables**,
crie `SITE_URL` com esse endereço, sem barra no fim.

**2. Código do GitHub para o servidor.** Em https://github.com/settings/personal-access-tokens/new, na conta dona do repositório:
só o repositório `dimitrilyra`; permissões **Contents: Read and write**, **Commit statuses: Read** e **Actions: Read**.
Copie o código, mas só cole no passo 3.

**3. Cloudflare.** Em https://dash.cloudflare.com, abra **Workers & Pages › Create › Create Worker**, dê o nome `painel-dimitri` e clique em **Deploy**.
Depois **Edit code**, apague tudo, cole o conteúdo de `cloudflare/painel.js` e clique em **Deploy**. Em **Settings › Variables and Secrets**, crie:

| Nome | Tipo | Valor |
|---|---|---|
| `REPO` | Text | `Tecoquinho/dimitrilyra` |
| `ALLOWED_ORIGIN` | Text | o endereço da Vercel (vários endereços: separe por vírgula) |
| `GITHUB_TOKEN` | Secret | o código do passo 2 |
| `PANEL_PASSWORD` | Secret | a senha do Dimitri: uma frase de 5 ou 6 palavras sorteadas |
| `SESSION_SECRET` | Secret | um texto aleatório de 30 letras ou mais |

Clique em **Deploy** de novo e copie o endereço do Worker (algo como `https://painel-dimitri.SEU-USUARIO.workers.dev`).

**4. Ligar os dois.** Na Vercel, em **Environment Variables**, crie `PUBLIC_PAINEL_URL` com o endereço do Worker (sem barra no fim)
e, em **Deployments**, escolha **Redeploy**. Pronto: `/admin/` no endereço da Vercel pede só a senha.

Para um domínio próprio, adicione-o na Vercel, inclua-o em `ALLOWED_ORIGIN` e use-o em `SITE_URL`.
Para limitar tentativas de senha, crie na Cloudflare um *Rate Limiting* com o nome `LOGIN_LIMIT` (opcional).

**Manutenção**
- Senha vazou ou foi trocada de mãos: troque o segredo `PANEL_PASSWORD` na Cloudflare. Vale na hora, e nada fica no histórico do GitHub.
- Código do GitHub venceu: o painel avisa. Crie outro (passo 2) e troque o segredo `GITHUB_TOKEN`.
- Trocar `SESSION_SECRET` desconecta quem estiver logado (as sessões duram 14 dias).
- O servidor só repassa ao GitHub o que o painel usa e só no repositório do site; o resto é recusado.
- Sem `PUBLIC_PAINEL_URL`, o painel volta ao modo antigo, com código do GitHub (é o que o GitHub Pages usa).
- Depois de tudo funcionando, desligue o GitHub Pages (**Settings › Pages**) e apague `.github/workflows/deploy.yml`.

