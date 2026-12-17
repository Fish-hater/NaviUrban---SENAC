# NaviUrban — SENAC | versão 0.2

Projeto acadêmico de mobilidade de Ijuí. HTML, CSS e JavaScript sem build. Esta versão mantém login, cadastro e três idiomas da versão anterior, renomeia a marca para NaviUrban e implementa a interface de mapa.

## Teste local e publicação

Se já possui o repositório, **faça um backup/commit das alterações locais antes de substituir arquivos**. Copie o CONTEÚDO desta pasta por cima dos arquivos do repositório, mantendo as subpastas. Se o seu `js/config.js` já tiver sido configurado, preserve os valores de URL e chave pública; não copie pastas .git de outros lugares. Não envie o ZIP ao GitHub.

Teste pela URL já publicada ou usando um terminal na pasta do projeto:

```bash
python -m http.server 8000
```

Acesse http://localhost:8000. Sem configuração do Supabase, clique em **Explorar demonstração** para acessar o mapa com dados locais (não digite senhas reais). É necessário acesso à internet para a biblioteca Leaflet e os mapas; quando não carregarem, a lista permanece utilizável.

Envie os arquivos com Git:

```bash
git status
git add .
git commit -m "Implementa mapa e integra banco de transporte"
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

## 2. Autenticação

O Supabase Auth já mantém os usuários em auth.users, com armazenamento seguro de senhas. Não crie uma tabela de senhas. O cadastro do NaviUrban utiliza e-mail, senha e nome nos metadados.

1. Abra **Authentication → Sign In / Providers** (ou seção Providers) e habilite o provedor Email.
2. Mantenha a confirmação de e-mail ativada. Ajuste a política de senha para pelo menos 8 caracteres.
3. Em **Authentication → URL Configuration**, preencha Site URL:

```text
https://fish-hater.github.io/NaviUrban---SENAC/
```

Adicione em Redirect URLs:

```text
https://fish-hater.github.io/NaviUrban---SENAC/
http://localhost:8000/
```

Se testar em uma URL diferente, acrescente a URL exata. Use HTTPS na publicação. O e-mail de confirmação usa a URL da página sem parâmetros e sem hash.

Em projetos reais, configure SMTP próprio para confirmar contas de usuários externos e recuperação de senha; o serviço padrão de e-mail possui restrições/rate limits e pode não enviar mensagens para destinatários arbitrários. Para um teste inicial use um endereço autorizado na organização. A recuperação de senha ainda não está implementada na interface.

## 3. Conectar o frontend

No dashboard do projeto, abra **Connect** e/ou **Settings → API Keys**. Copie a Project URL e a chave **publishable** (ou a chave pública legada anon).

Edite em `js/config.js` SOMENTE:

```js
window.APP_CONFIG = {
  supabaseUrl: 'https://SEU-PROJETO.supabase.co',
  supabaseKey: 'sb_publishable_...',
  mapTiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  mapAttribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
};
```

**Nunca** use a chave secret, service_role ou a senha do Postgres no site/repositório público. A publishable é destinada ao frontend; a segurança de leitura e escrita vem das políticas RLS e grants.

Depois de salvar e publicar, o modo demonstração sem conta desaparece. Crie uma conta pela página, confirme o e-mail e entre. Após o login, procure o indicador "Banco conectado". O mapa carrega os pontos e os horários diretamente das quatro tabelas; o botão de recarregar consulta novamente. Se a consulta falhar, o site mostra explicitamente exemplos locais e aviso de conexão.

Para confirmar o cadastro, veja Authentication → Users. Para confirmar a leitura, modifique apenas o nome de um ponto de exemplo no Table Editor e clique no botão de atualizar no site: a mudança deve aparecer no mapa/lista.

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
- Em celular, o mapa fica acima dos filtros/lista; em desktop, ao lado deles.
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

O banco e a conta reais não foram acessados/configurados por quem montou este pacote. É necessário executar o SQL e informar a chave pública. O site anterior no GitHub não foi alterado automaticamente.
