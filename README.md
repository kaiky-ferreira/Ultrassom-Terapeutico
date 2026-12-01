# Ultrassom Terapêutico

Guia de estudo sobre ultrassom terapêutico. React 19 + TypeScript + Vite + Tailwind CSS 4 + React Router 7 + Three.js. Contas, favoritos e destaques funcionam sem servidor: ficam salvos no navegador (localStorage).

## Como rodar

```bash
npm install
npm run dev
```

Não há variáveis de ambiente nem banco de dados. Para publicar (Vercel, Netlify...), basta `npm run build` e enviar a pasta `dist`.

Outros comandos: `npm run build` (build de produção), `npm run lint`, `npm run preview`.

## Publicar na Vercel sem configurar nada no painel

A pasta já leva as configurações do servidor em **`server-config.ts`** (chave da IA, login dos profissionais, segredo do login e banco). As funções de `api/` usam esse arquivo quando a variável de ambiente correspondente não existe; **uma variável criada na Vercel sempre vence o arquivo**. Os contatos (WhatsApp e Instagram) ficam em **`.env.production`**.

Como publicar: descompacte, entre na pasta e rode `npx vercel --prod` (ou importe a pasta pelo painel da Vercel).

**Para tudo funcionar você só precisa preencher o banco** (uma vez, 2 minutos, plano gratuito): crie um banco Redis em https://upstash.com, copie `REST URL` e `REST Token` para `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN` em `server-config.ts` e publique de novo. Sem ele, o site, os artigos, o 3D, a calculadora, o assistente de IA, as contas, as anotações e os estudos funcionam normalmente, mas **"falar com um humano" e "marque sua consulta" ficam indisponíveis** (a janela oferece o WhatsApp). Isso é proposital: sem banco as mensagens e consultas se perderiam em silêncio.

**Segurança:** `server-config.ts` contém chaves e senhas. Não envie esta pasta para um repositório público. Troque a senha de teste dos profissionais antes de divulgar o site e considere gerar uma nova chave da IA.
## Assistente de dúvidas (chat)

O botão de chat funciona em duas camadas, e **nunca fica sem responder**:

1. **IA (opcional)** — o chat chama `POST /api/chat` (`api/chat.ts`), uma função serverless que guarda a chave no servidor. Ela responde perguntas relacionadas ao ultrassom terapêutico de forma direta e classifica a fonte (`articles` ou `external`), usando os artigos (`src/data/topics.ts`) como base. Quando não encontra informação confiável, deve dizer isso em vez de completar lacunas com conteúdo aleatório.
2. **Buscador gratuito (sempre ativo)** — se não houver chave, a IA falhar ou o limite diário acabar, o próprio navegador busca trechos relevantes dos artigos (`src/features/chat/localAnswer.ts`). Não usa IA, não gasta nada e não tem limite. Perguntas sem correspondência clara recebem um aviso de que não foi encontrada resposta.

Como as respostas aparecem:

- **Quadro verde** — a resposta vem dos artigos: um breve parágrafo-resumo e, logo abaixo, o artigo completo (aberto no próprio chat, com link para a página dele).
- **Quadro branco com aviso** — a resposta **não** vem dos artigos. Quando o provedor permite, a IA **pesquisa na web** e o quadro lista os links consultados (abrem em nova aba). Sem pesquisa, é conhecimento geral da IA; sem IA e sem resultado nos artigos, é só o aviso de que não foi encontrado. Qualquer resposta da IA fora do formato esperado cai nesta categoria, que é o lado seguro. O servidor ainda confere o rótulo: uma resposta só é "dos artigos" se a IA não pesquisou na web e se o texto tiver vocabulário em comum com o artigo (o artigo exibido é o que mais combina com a resposta).

Pesquisa na web por provedor: **Gemini** (Google Search), **OpenAI** (`web_search`) e **Anthropic** (`web_search`) suportam; **Groq** não (responde sem pesquisa). Se o provedor recusar a pesquisa (cota ou recurso desligado), a função tenta de novo sem ela. Desligue com `CHAT_WEB_SEARCH=off`. A pesquisa tem custo/cota próprios: no Gemini grátis há limite diário de buscas, e na Anthropic é cobrada por busca e precisa estar habilitada no console.

O assistente é limitado ao tema de ultrassom terapêutico; perguntas fora dele recebem uma orientação breve e não devem acionar busca na web.

Variáveis de ambiente (Vercel → Settings → Environment Variables, ou `.env.local` no seu computador). Preencha **uma** chave:

| Variável | Provedor | Observação |
| --- | --- | --- |
| `GEMINI_API_KEY` | Google Gemini | Plano gratuito (aistudio.google.com/apikey) |
| `OPENAI_API_KEY` | OpenAI (GPT) | Pago por uso; modelo padrão `gpt-4o-mini` (`OPENAI_MODEL`); pesquisa na web incluída |
| `GROQ_API_KEY` | Groq (Llama) | Plano gratuito (console.groq.com/keys) |
| `ANTHROPIC_API_KEY` | Anthropic Claude | Pago |
| `AI_PROVIDER` | — | Opcional: `gemini`, `groq` ou `anthropic`. Padrão: a primeira chave preenchida |
| `GEMINI_MODEL` / `GROQ_MODEL` / `ANTHROPIC_MODEL` | — | Opcionais |
| `CHAT_MAX_TOKENS` | — | Tamanho da resposta (padrão 220) |
| `CHAT_DAILY_LIMIT` | — | Perguntas por visitante por dia (padrão 10) |
| `CHAT_GLOBAL_DAILY_LIMIT` | — | Perguntas por dia no site todo (padrão 300) |

Os limites e modelos dos planos gratuitos mudam com frequência: confira no site de cada provedor. No plano gratuito, as perguntas podem ser usadas pelo provedor para melhorar seus produtos.

O limite diário fica na memória da função (reinicia quando ela reinicia). Em desenvolvimento, `npm run dev` já executa `/api/chat` lendo o `.env.local`.
## Contato, atendimento humano e área do profissional

**Botões de contato** (WhatsApp e Instagram) aparecem na landing e no rodapé, junto com **"Falar com um humano"** (que também está dentro do assistente de IA). Defina em `.env.local` e nas variáveis da Vercel:

| Variável | Exemplo |
| --- | --- |
| `VITE_CONTACT_WHATSAPP` | `5511999998888` (país + DDD + número) |
| `VITE_CONTACT_INSTAGRAM` | `seu.perfil` (sem @) |

Os botões são só ícones e aparecem sempre; sem o valor preenchido, o ícone apenas abre a página inicial do serviço (wa.me / instagram.com). Estas variáveis `VITE_` ficam visíveis no navegador, o que é esperado para contatos públicos.

**Falar com um humano** abre uma conversa com os profissionais pelo próprio site (`api/inbox.ts`). O visitante é identificado por um código aleatório guardado no navegador dele; não precisa de conta. Se o servidor de mensagens não estiver configurado, a janela oferece o WhatsApp.

O Painel tem as abas **Conversas**, **Consultas**, **Assistente** (chat de IA) e **Anotações**, mais o atalho **Artigos**.

**Login dos profissionais** em `/profissional/entrar` (validado pelo servidor, não pelo navegador). O profissional tem o site completo (estudos, anotações etc.) e o **Painel** (`/profissional`): lista de conversas com contador de não lidas, troca de mensagens e **anotações internas** por conversa (que o visitante nunca vê). O login expira em 12 h.

| Variável | Para que serve |
| --- | --- |
| `ADMIN_USERS` | JSON dos profissionais: `[{"name":"Dra. Ana","email":"ana@exemplo.com","password":"..."}]`. **Coloque entre aspas simples** no `.env.local` (um `#` na senha corta a linha sem elas). Na Vercel, cole o JSON sem as aspas simples. |
| `ADMIN_SECRET` | Texto longo e aleatório (16+ caracteres) que assina o login. |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Banco das mensagens em produção. Na Vercel: Storage → Marketplace → Upstash Redis (plano gratuito). |

Localmente, sem Upstash, as mensagens ficam **na memória do servidor** de desenvolvimento (somem ao reiniciar): serve para testar. Em produção, sem o Upstash, o atendimento por mensagem fica indisponível (o WhatsApp continua).

Segurança: limite de tentativas de login e de mensagens por IP (melhor esforço, na memória da função); comparação de senha em tempo constante; o token só vale enquanto o profissional existir em `ADMIN_USERS`. Troque as senhas de teste antes de publicar e prefira senhas longas.

## Marque sua consulta

A página `/agendar` (botão "Marque sua consulta" no cabeçalho, na landing e no rodapé) pede dados básicos (nome, **CPF**, telefone, e-mail e motivo opcionais; o CPF é texto livre, sem validação de formato) e deixa escolher o dia e o horário. **Regras** (constantes no início de `api/inbox.ts`, fáceis de mudar):

- Consultas de **1 hora**, de **segunda a sexta**, das **9h às 17h** (horários 09:00 a 16:00; o último termina às 17h).
- Datas de hoje até 60 dias, no fuso de Brasília; horários que começam em menos de 1 hora não aparecem.
- Cada horário só pode ser reservado por uma pessoa (reserva atômica no Redis), mesmo com pedidos simultâneos.
- Limite de 5 agendamentos por hora por IP e consentimento obrigatório para o uso dos dados.

No **Painel** (`/profissional`), a aba **Consultas** lista as consultas com nome, CPF, telefone (com link de ligação e WhatsApp), e-mail, motivo e código. O profissional **confirma** ou **cancela** (cancelar libera o horário) e pode reativar. O visitante recebe um código do agendamento; a confirmação é feita pelo profissional por telefone.

O agendamento usa o mesmo banco das mensagens (Upstash). O CPF é dado pessoal sensível. Os dados pessoais ficam nesse banco: restrinja o acesso à sua conta Upstash e revise o texto de consentimento com quem cuida da LGPD na clínica.
## Estudos e anotações

- **Estudos** (`/estudos`): para quem tem conta. Artigo com destaques, **anotações** do artigo, **assistente de IA** embutido (mesmos quadros verde/branco) e **progresso** ("marcar como estudado").
- **Anotações** (`/anotacoes`): todas as anotações, com busca e filtro por artigo; salvam sozinhas.

Ficam salvas no navegador (como as contas), não sincronizam entre aparelhos.
## Páginas

| Rota                 | Página                                   | Acesso     |
| -------------------- | ---------------------------------------- | ---------- |
| `/`                  | Landing: hero, busca e cartões de artigos | Público    |
| `/artigos/:id`       | Artigo completo (índice, destaques, anterior/próximo) | Público |
| `/minha-area`        | Favoritos e destaques (`?aba=destaques`) | Logado     |
| `/estudos/:id`       | Área de estudos (artigo, anotações, IA, progresso) | Logado |
| `/anotacoes`         | Anotações com busca e filtro             | Logado     |
| `/agendar`           | Marque sua consulta (dados + dia e horário) | Público |
| `/profissional`      | Painel: conversas, consultas e anotações internas | Profissional |
| `/profissional/entrar` | Login dos profissionais                | Público    |
| `/entrar`            | Login e cadastro                         | Público    |
| `/recuperar-senha`   | Nova senha com e-mail + código de recuperação | Público |

Os links de destaque apontam para um bloco específico: `/artigos/efeitos#efeitos--efeitos-mecanicos--li-0`.

## Estrutura

```
src/
  main.tsx              providers globais + roteador
  app/App.tsx           mapa de rotas (adicione novas páginas aqui)
  layouts/              SiteLayout, cabeçalho, rodapé, controle de rolagem
  pages/                uma página por rota (HomePage, ArticlePage, LibraryPage...)
  components/ui/        peças genéricas (Container, Logo, BackToTopButton)
  features/             um diretório por funcionalidade
    articles/           cartões, capa, corpo do artigo, índice, busca, utilitários
    auth/               contexto de sessão, login, recuperação de senha, rota protegida
    favorites/          contexto + botão de favoritar
    highlights/         contexto, seleção de texto e marcação de trechos
    accessibility/      tamanho de texto e alto contraste (salvos no navegador)
    feedback/           avisos (toast)
  data/topics.ts        conteúdo dos artigos
  lib/accountStore.ts   contas, sessão, favoritos e destaques (localStorage)
```

Cada funcionalidade com estado compartilhado segue o mesmo padrão: `XContext.ts` (tipo e contexto), `XProvider.tsx` (lógica e acesso a dados) e `useX.ts` (hook de uso). Os providers são montados em `main.tsx`.

## Como evoluir

- **Novo artigo:** adicione um item em `src/data/topics.ts`. Cartão, página, índice, busca e rodapé são gerados automaticamente. Para dar uma capa a ele, registre a imagem em `src/features/articles/covers.ts`.
- **Nova página:** crie o componente em `src/pages/` e adicione uma `<Route>` em `src/app/App.tsx`. Dentro de `<RequireAuth>` ela exige login.
- **Nova funcionalidade com dados:** crie `src/features/<nome>/` seguindo o padrão Context/Provider/hook acima e monte o provider em `main.tsx`.
- **Avisos ao usuário:** `const { notify } = useToast()`.

## Observações

- Os `id`s dos blocos de texto (`data-highlight-block-id`) são a chave dos destaques salvos. Não os renomeie sem migrar a tabela `highlights`.
- **Contas locais:** cada conta existe só no navegador onde foi criada; não sincroniza entre aparelhos. Senhas e códigos de recuperação são guardados como hash PBKDF2 (nunca em texto), mas, sem servidor, isso não protege contra quem tem acesso ao próprio navegador.
- **Recuperação de senha:** não há e-mail. No cadastro é gerado um código de recuperação, mostrado uma vez; ele é exigido em `/recuperar-senha`.
- Para ter contas sincronizadas entre aparelhos, é preciso um backend. Basta reimplementar as funções de `src/lib/accountStore.ts` (a interface usada pelo restante do app é pequena).

## Modo escuro

O botão de acessibilidade tem **Modo escuro**. Segue o tema do sistema até a pessoa escolher, e a escolha fica salva. As cores vêm de `src/dark-mode.css` (paleta do Tailwind espelhada); use a classe `scheme-fixed` em áreas que devem manter as cores originais nos dois modos (rodapé, faixas coloridas, fotos com texto).
