# NaviUrban — SENAC | versão 0.3

Projeto acadêmico de mobilidade de Ijuí. HTML, CSS e JavaScript sem build. Esta versão corrige a URL do Supabase, configura o frontend para cadastro com login automático (sem confirmação de e-mail se desativada no painel) e amplia o mapa para ocupar a área abaixo da navegação, mantendo os três idiomas.

## Teste local e publicação

Se já possui o repositório, **faça um backup/commit das alterações locais antes de substituir arquivos**. Copie o CONTEÚDO desta pasta por cima dos arquivos do repositório, mantendo as subpastas. O `js/config.js` já contém a URL correta e a chave pública do projeto informado. Não copie pastas .git de outros lugares. Não envie o ZIP ao GitHub.

Teste pela URL já publicada ou usando um terminal na pasta do projeto:

```bash
python -m http.server 8000
```

Acesse http://localhost:8000. O pacote já está configurado para usar o Supabase; entre com uma conta ou crie uma. Caso remova as duas configurações do Supabase para teste, aparece o modo de demonstração. É necessário acesso à internet para a biblioteca Leaflet e os mapas; quando não carregarem, a lista permanece utilizável.

Envie os arquivos com Git:

```bash
git status
git add .
git commit -m "Corrige login e amplia mapa"
git push
```

GitHub Pages: https://fish-hater.github.io/NaviUrban---SENAC/

## 1. Criar o projeto Supabase

1. Entre em https://supabase.com/dashboard.
2. Clique em New project, selecione/crie uma organização, nomeie o projeto `NaviUrban`, crie uma senha forte de banco (guarde-a em local privado), escolha região próxima ao Brasil se disponível e um plano gratuito apropriado ao protótipo. Aguarde a criação.
3. Acesse **SQL Editor → New query**.
4. Abra o arquivo `supabase/setup.sql`, copie todo o conteúdo, cole no editor e clique em **Run**. Faça isso em um projeto novo; o script instala quatro tabelas com exemplos e políticas de leitura. Não precisa criar tabelas à mão. Se tiver tabelas com esses mesmos nomes previamente, confira a estrutura antes de executar.
5. Acesse **Table Editor** e confira: bus_stops (8 pontos), bus_lines (3 linhas), line_stops (11 vínculos), stop_times (55 horários). Esses exemplos são fictícios.
6. As políticas Row Level Security (RLS) e os grants permitem que visitantes e usuários autenticados consultem as quatro tabelas, mas não alterem ou excluam registros. Edite os dados no painel com uma conta de administrador autorizada.

## 2. Autenticação simples (obrigatório configurar no painel)

Não é necessário criar tabela de senhas. O Supabase Auth gerencia usuários e armazena senhas de maneira segura. O cadastro usa nome, e-mail (como identificador) e senha; o acesso usa e-mail e senha. O frontend solicita uma sessão real e nunca simula um login.

No projeto https://supabase.com/dashboard/project/lilrssdtdltfrfhunauh:

1. Abra **Authentication → Sign In / Providers** (ou Providers).
2. Habilite **Allow new users to sign up** e o provedor **Email**.
3. Desative **Confirm email** e salve as alterações. Ajuste o mínimo de senha para 8 caracteres. A criação de conta passará a devolver uma sessão imediatamente, sem e-mail ou código. Essa configuração é do servidor; não pode ser alterada com a chave pública.
4. Em **Authentication → URL Configuration**, mantenha Site URL como `https://fish-hater.github.io/NaviUrban---SENAC/`. Você também pode manter essa URL e `http://localhost:8000/` na lista de Redirect URLs.
5. Se criou uma conta de teste quando a confirmação de e-mail estava ativada, verifique-a em Authentication → Users. Use um novo e-mail de teste ou, se for uma conta descartável e não houver dados a preservar, remova somente essa conta de teste e cadastre novamente.

Não é preciso configurar SMTP para o fluxo de cadastro sem confirmação. Para um protótipo acadêmico é aceitável, mas o e-mail informado não prova a identidade do usuário; antes de uma implantação pública, considere confirmação de e-mail e controles de abuso/recuperação de senha.

## 3. Conexão do site

O arquivo `js/config.js` já foi preenchido com a API URL **https://lilrssdtdltfrfhunauh.supabase.co** e a chave publishable informada. O endereço `https://supabase.com/dashboard/project/...` pertence ao painel administrativo e não funciona como endpoint da API.

Não use chaves secret, service_role ou senha do Postgres no frontend. Não é preciso executar novamente o SQL caso as quatro tabelas já estejam criadas.

Após publicar, recarregue o site (Ctrl+Shift+R) e tente criar conta. O fluxo correto, com confirmação desativada, abre o mapa logo após o cadastro. Para testar login, clique em Sair e entre com o mesmo e-mail e senha. O usuário deve aparecer em Authentication → Users.

A aplicação mostra mensagens específicas caso cadastro ou provedor de e-mail estejam desativados, se houver conta duplicada ou se o Supabase exigir confirmação. Procure o indicador "Banco conectado" no painel do mapa para verificar o acesso às tabelas. O botão atualizar consulta o banco novamente.

## 4. Como os dados se relacionam

- `bus_stops`: id único, nome, latitude, longitude e indicador is_demo.
- `bus_lines`: id único, código exibido, nome, cor hexadecimal e is_demo.
- `line_stops`: vínculo entre uma linha e um ponto, com posição inteira no itinerário. Uma linha pode ter vários pontos; um ponto pode servir várias linhas.
- `stop_times`: horários por vínculo linha/ponto e tipo de dia (daily, weekday, saturday ou sunday). Horários são locais de Ijuí, não em UTC. A interface mostra horários programados, sem estimativa ao vivo.

Para adicionar um ponto real: obtenha a coordenada verificada, crie uma linha e um ponto (is_demo = false), vincule em line_stops com position, e insira os horários oficiais. Em linhas já existentes, mantenha IDs únicos e posições únicas por linha. Para linhas circulares que passam pelo mesmo ponto mais de uma vez, futuramente adapte o esquema para registrar cada passagem. Os limites atuais exibem apenas a área urbana aproximada (lat -28.428 a -28.350, lon -53.965 a -53.867).

Depois que todos os pontos reais estiverem cadastrados, você pode remover SOMENTE os registros fictícios por suas IDs demonstrativas. O SQL abaixo elimina as linhas/pontos is_demo e seus vínculos/horários por cascata. Use apenas quando tiver certeza de que os registros marcados como demo podem ser excluídos.

```sql
begin;
delete from public.bus_lines where is_demo = true;
delete from public.bus_stops where is_demo = true;
commit;
```

Evite executar setup.sql novamente após remover os exemplos, porque ele recoloca os registros de demonstração.

## 5. Mapa e interface

Leaflet 1.9.4 e OpenStreetMap exibem a área urbana de Ijuí. As coordenadas centrais seguem a referência do município (28º23'16" S, 53º54'53" O). Restrição aproximada de pan/zoom, não recorte geográfico oficial: ruas fora da área podem aparecer nas bordas dependendo do tamanho da tela. Os pontos de demonstração não representam paradas verificadas. Sem trajetos reais ou GPS dos ônibus.

- Clique em qualquer marcador ou resultado para consultar detalhes, linhas e horários; selecione o dia e filtre por linha.
- O botão de localização solicita autorização no navegador e mostra a posição apenas se estiver na área do mapa. Não envia a posição ao Supabase nem guarda em banco.
- O link de trajeto abre o Google Maps para caminhar até as coordenadas do ponto; o cálculo acontece nesse serviço externo, não no NaviUrban. Locais de teste são identificados.
- O seletor de idioma continua local, sem Google Translate. Nomes de pontos/linhas armazenados no banco permanecem no idioma cadastrado.
- Mapa ocupa toda a área abaixo do menu; no desktop, filtros e lista ficam num painel flutuante recolhível. No celular, ficam em uma gaveta inferior que abre automaticamente ao tocar num marcador. A atribuição do OpenStreetMap permanece no mapa.
- Os mapas do OpenStreetMap têm política de uso e disponibilidade sem garantia. Para uma implantação com muitos usuários, escolha um provedor compatível com seu tráfego. Não faça download em massa dos tiles e mantenha a atribuição visível.

## 6. Arquivos

- `index.html`: telas, layout e navegação.
- `css/style.css`: CSS responsivo.
- `js/config.js`: chaves públicas e provedor de mapas.
- `js/app.js`: autenticação, navegação e idiomas.
- `js/mobility.js`: mapa, pesquisa, filtros, detalhes e consulta ao Supabase.
- `js/demo-data.js`: exemplos locais sem banco.
- `js/translations.js`: dicionários locais (PT-BR, ES e EN).
- `supabase/setup.sql`: esquema, RLS e exemplos para o banco.

## Referências e limites

- https://supabase.com/docs/guides/getting-started/api-keys
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/auth/redirect-urls
- https://supabase.com/docs/guides/auth/passwords
- https://leafletjs.com/examples/quick-start/
- https://operations.osmfoundation.org/policies/tiles/
- https://www.ijui.rs.gov.br/cidade

O pacote contém a URL da API e a chave pública informada. O Supabase real não foi acessado, e o estado das opções de autenticação não pôde ser verificado; habilite cadastro e desative Confirm email no painel. O repositório GitHub não foi alterado automaticamente. Dados demonstrativos continuam fictícios.
