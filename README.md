# NaviUrban — SENAC | versão 0.7

Protótipo de mobilidade urbana de Ijuí: HTML, CSS, JavaScript, Leaflet e Supabase. Login, cadastro e configuração pública do Supabase foram preservados. Não depende de Google Maps ou Google Translate.

## Atualizar o projeto

1. Faça um commit/backup da versão local. Extraia o ZIP e copie **o conteúdo** da pasta NaviUrban-v0.7 por cima dos arquivos do repositório. Não substitua a pasta .git. O index.html deve permanecer na raiz.
2. **Se já executou a migração da v0.6, não precisa executar novamente.** Caso ainda não tenha feito, opcional/recomendado: no painel Supabase, abra SQL Editor → New query e execute o conteúdo de `supabase/migration-v0.6.sql`. Pressupõe que o setup inicial já esteja executado. Não apaga usuários, dados ou políticas de acesso. A migração acrescenta metadados, permite coordenadas nulas e insere referências e horários; registros existentes não são sobrescritos. Funciona sem migração mediante a base local, mas a importação permite editar a base pelo Supabase.
3. Publique pelo terminal na raiz do repositório:

```bash
git status
git add .
git commit -m "Simplifica interface mobile e reorganiza avisos"
git push
```

4. Após publicar, abra https://fish-hater.github.io/NaviUrban---SENAC/ (Ctrl+Shift+R). Para testar no próprio computador, execute `python -m http.server 8000` e abra http://localhost:8000. GPS requer HTTPS ou localhost e permissão do navegador.

## Novidades da v0.7

- Painel do mapa mais limpo: removidos os blocos de status do banco, consulta OSM, avisos extensos e legenda flutuante da tela principal.
- Legenda, informações de horários e controles de atualização ficam em **Como utilizar**, na seção expansível Dados do mapa e atualização.
- Avisos de privacidade e links explicativos sobre o envio de coordenadas ficam em **Sobre nós**. O consentimento antes do cálculo de rota continua ativo.
- A localização não mostra mensagens persistentes quando ativada ou desligada; o botão azul confirma o GPS ativo. Erros e mensagens durante a busca do sinal continuam visíveis.
- Atribuição OpenStreetMap/roteamento é preservada. Dados, login, rotas, horários e configuração Supabase permanecem iguais.

## Base histórica do PDF fornecido pelo grupo

As cinco páginas possuem tabelas do 1º e 2º carro/turno de domingo:
- P. 1: Modelo / Alvorada
- P. 2: Lambari / Cotrijuí (observação de 04/02/2018)
- P. 3: Herval / Jardim
- P. 4: São Geraldo / Progresso (02/11/2016)
- P. 5: Glória / Cotrijuí (03/04/2018)

Total: **45 referências de itinerário, 30 aproximadas no mapa, 15 sem coordenadas, cinco linhas, 303 registros de domingo**. Algumas referências não têm hora própria: são variantes, locais mencionados no percurso ou pontos de troca. Os nomes não são um cadastro oficial de todos os abrigos da cidade.

Os horários não foram verificados como vigentes. O site abre inicialmente em Domingo; não foram inventadas grades de dias úteis ou sábado. TR/troca, encerramento, horários em campos ambíguos e variantes não inequívocas estão nas notas da linha, não em horários regulares. Duas células de Minha Casa na p. 3 são cobertas parcialmente pela marca d’água (parecem 18:15 e 19:15); omitidas da grade até conferência. Nomes próprios e notas do PDF permanecem em português.

Marcadores laranja são centros de bairro, estabelecimentos ou trechos de rua pesquisados, e não coordenadas verificadas de abrigos. As fontes aparecem nos detalhes. Algumas referências têm identificação incerta (por exemplo, Cotrijuí: candidata da Rua das Chácaras). Confirme o lado da via, sentido e o ponto real. Os locais sem coordenada são consultáveis na lista, inclusive suas horas quando disponíveis, sem rota. A geometria dos itinerários dos ônibus não consta do material, portanto não desenhamos trajetórias fictícias dos ônibus. Alterações de linhas para o Paradão documentadas em 2022: https://ijui.rs.gov.br/public/noticia/1582/novas-linhas-do-paradao/.

### Atualização da base

- `data/stops.csv`: referências, coordenadas, descrição, status e fontes. Células vazias precisam de levantamento.
- `data/lines.csv`: linhas e observações, incluindo a página de origem.
- `data/links.csv`: vínculo referência/linha. position é ordem de cadastro, **não sequência real do ônibus**.
- `data/times.csv`: horários por referência e linha.
- `data/horarios-historicos.json` e `js/historical-data.js`: cópias locais geradas por `tools/build_historical.py`. Edite o script para alterações no fallback e execute `python tools/build_historical.py`. Os CSVs são exportações para conferência.
- Após a migração, no Supabase Table Editor, edite bus_stops (latitude, longitude, descrição). Use verification_status=verified somente depois de checar presencialmente o local. Atualize horários em stop_times e os vínculos em line_stops. O banco sobrepõe dados locais com o mesmo ID; as linhas históricas migradas leem vínculos e horários do banco. Para que as correções se mantenham offline/sem banco, atualize o script e gere os arquivos novamente.
- Os horários atuais devem ser confirmados com operadora/Prefeitura antes de divulgação ao público.

## Rotas a pé e localização

1. Escolha um ponto ou referência no mapa/lista; use a localização ou escolha uma origem no mapa.
2. Clique em Como chegar a pé / Como chegar à referência aproximada. Autorize o envio das coordenadas para o serviço de rotas. Para outro destino, use o ícone de mapa na lateral.
3. O serviço OSRM/FOSSGIS (perfil de caminhada) ou Valhalla/FOSSGIS como alternativa retorna a geometria por vias. O Leaflet desenha a linha azul e estima distância/tempo. Se ambos falharem, não é desenhada uma reta fictícia. A rota para referência aproximada não assegura que a parada está ali.
4. O GPS usa watchPosition e mostra um ponto azul (marcador HTML) e círculo de precisão. Clique novamente no ícone para parar. O recálculo do caminho é manual. Se ocultar a página, rastreamento é pausado; ative novamente ao voltar.

O GPS não rastreia ônibus e não funciona em segundo plano. A posição não é gravada no Supabase. Ao calcular a rota, os provedores públicos podem registrar as coordenadas. OSM/Overpass têm cobertura parcial, limites de uso e disponibilidade variável; os dados locais continuam visíveis. Não use como serviço operacional sem validação. Fontes: https://www.openstreetmap.org/copyright ; https://routing.openstreetmap.de/about.html ; https://wiki.openstreetmap.org/wiki/Overpass_API ; https://operations.osmfoundation.org/policies/tiles/.

## Testes

```bash
node tools/teste-mapa.cjs
```

Teste simulado local: valida importação OSM, os IDs/horários locais e filtros, localização GPS, rota Canvas, origem/destino livres, fallback e referência sem coordenada. Não valida serviços externos, o navegador real ou seu Supabase em produção; teste esses itens depois do deploy.

