# NaviUrban — SENAC | versão 0.4

Protótipo de mobilidade de Ijuí (HTML/CSS/JS, Leaflet, Supabase). Login e cadastro continuam com as configurações da versão 0.3. Não há dependência do Google Maps ou Google Translate.

## Atualização do projeto que já funciona

1. Faça um commit/backup da versão local do repositório.
2. Extraia o ZIP e copie **o conteúdo** da pasta NaviUrban-v0.4 por cima dos arquivos do repositório. Não substitua a pasta .git. Não envie o ZIP ao GitHub. O arquivo config.js mantém a URL da API e chave pública já enviadas pelo responsável.
3. No painel do Supabase (https://supabase.com/dashboard/project/lilrssdtdltfrfhunauh), acesse SQL Editor → New query. Copie todo o conteúdo de `supabase/migration-v0.4.sql`, cole e clique Run. Não execute o setup anterior novamente. A migração apenas adiciona metadados e duas referências; não apaga registros nem usuários. O site também funciona com o esquema anterior.
4. Publique pelo terminal, na raiz do seu repositório:

```bash
git status
git add .
git commit -m "Adiciona rotas a pe, GPS ao vivo e pontos de Ijui"
git push
```

5. Após publicar, abra https://fish-hater.github.io/NaviUrban---SENAC/ (Ctrl+Shift+R). O GPS necessita HTTPS e autorização do navegador. Para testar no próprio computador, execute `python -m http.server 8000` e abra http://localhost:8000. HTTP em endereço IP da rede local normalmente não permite geolocalização.

## Rotas a pé dentro do site

1. Entre no mapa, selecione um marcador ou resultado da lista.
2. Clique em **Usar localização** nos detalhes ou no ícone de localização do mapa. Autorize a localização.
3. Ou escolha **Escolher no mapa** e toque na rua de onde deseja partir. Um ponto roxo indica a origem escolhida.
4. Clique em **Como chegar a pé** ou **Calcular trajeto** no cartão flutuante. Confirme o envio das coordenadas ao serviço de rotas.
5. O serviço OSRM/FOSSGIS, com perfil de caminhada (routed-foot), calcula um caminho a partir da malha OSM. O Leaflet desenha a geometria real retornada, em azul, e exibe distância e tempo estimados. Não é uma previsão de trânsito, segurança, acessibilidade ou tempo de espera do ônibus. Erros e ausência de rota são informados sem desenhar uma reta fictícia.
6. A posição azul atualiza automaticamente pelo watchPosition e seu círculo representa a precisão estimada; a rota não é solicitada continuamente. Use **Recalcular trajeto** para atualizar a partir da posição atual (ou origem manual). Clique novamente no botão azul de localização para parar, ou saia do mapa. Ao trocar de aba ou ocultar a página, o rastreamento é interrompido; ative novamente quando retornar. A rota já desenhada permanece até ser limpa. O GPS depende do aparelho, navegador, conexão e ambiente; pode ser menos preciso no desktop. Não é rastreamento dos ônibus. Não há rastreamento em segundo plano.

### Privacidade e limites dos serviços

- A localização é solicitada apenas quando o usuário ativa o recurso, fica em memória e é removida ao parar/sair do mapa. Não é enviada ao Supabase nem armazenada localmente.
- Para calcular a rota, a origem e o destino são enviados ao serviço OSRM/FOSSGIS após confirmação do usuário. Esse serviço registra solicitações. O frontend limita novas requisições a pelo menos 1 segundo de intervalo e não faz recálculo automático.
- O mapa utiliza tiles do OpenStreetMap; a consulta Overpass usa uma região fixa da cidade, nunca a posição do usuário. Os resultados públicos podem ser guardados no navegador por sete dias. Caso a consulta automática inicial falhe, há um botão para tentar novamente (intervalo de 60 segundos). Sem disponibilidade, ficam os dados locais/Supabase. Não há garantia de disponibilidade; para uso em escala, escolha serviço contratado ou infraestrutura própria.
- https://routing.openstreetmap.de/about.html (atribuição, privacidade e uso)
- https://wiki.openstreetmap.org/wiki/Overpass_API
- https://operations.osmfoundation.org/policies/tiles/
- https://www.openstreetmap.org/copyright (dados ODbL)

## Dados dos pontos: o que foi pesquisado

**Não há neste pacote uma lista oficial completa nem horários atuais confirmados.** Os pontos fictícios da v0.3 permanecem no banco para preservar o trabalho anterior, mas não são exibidos na v0.4. Não foram inventadas coordenadas, horários ou nomes oficiais. A lista está preparada para receber pontos reais por três origens:

- **Rodoviária de Ijuí**, RS-155, km 1, bairro Modelo (terminal regional). O operador confirma o endereço e as coordenadas do prédio constam no OSM: https://rodoviariadeijui.com.br/ e https://www.openstreetmap.org/way/591919158; https://mapcarta.com/W591919158. Coordenadas: -28.37771, -53.89536; não é uma plataforma de embarque específica.
- **Av. das Nações, abrigo n.º 2**, perto da Rua Rubem Mendes. Coordenadas do projeto municipal: 28°23'22.26"S, 53°56'32.25"O. A instalação e operação atuais precisam de verificação em campo. Fonte: https://ijui.rs.gov.br/public/admin/globalarq/licitacao/arquivo/1e88f0f7939695a63f3393b4be160c54.pdf (memorial técnico, abrigo nº 2).
- **Pontos OSM:** na primeira entrada, o site consulta a API Overpass por paradas de ônibus e estações mapeadas na área urbana. Usa nome/ref/endereço quando informado, e “Parada sem nome cadastrado” quando ausente. A descrição usa somente tags disponíveis (rua, abrigo, banco, descrição); não inventa arredores. Cada ponto tem link individual no OSM. Pontos contribuidos são indicados como “confirmar”, sem horários atribuídos. A consulta não foi executada com sucesso no ambiente de desenvolvimento, portanto o número de pontos efetivamente retornados precisa ser conferido no site publicado.

Na lista expansível “Locais a conferir” estão referências municipais com endereço conhecido, porém sem coordenada comprovada. Não são colocadas como marcadores falsos:

- Terminal Central/Paradão, Rua José Bonifácio, em frente à antiga rodoviária; paradas da Av. 21 de Abril próximas à Rua 19 de Outubro e à Av. Porto Alegre: https://ijui.rs.gov.br/public/noticia/2682/em-operacao/ (2023).
- Demais abrigos da Av. das Nações: https://www.ijui.rs.gov.br/noticia/1967/avenida-das-nacoes/ e https://www.unijui.edu.br/comunica/institucional/37622-avenida-das-nacoes-um-projeto-que-nasceu-na-unijui-em-prol-do-desenvolvimento-da-comunidade.

Para obter a lista completa, solicite à Prefeitura/SMODUTRAN ou à Medianeira os arquivos de pontos de embarque, itinerários e horários, de preferência GTFS (stops.txt, routes.txt, trips.txt, stop_times.txt, calendar.txt). Outra opção é uma vistoria dos pontos pela equipe do projeto, anotando lado da rua, endereço, referência próxima, nome, coordenadas e foto autorizada, sem fotografar passageiros identificáveis.

## Cadastrar pontos confirmados no Supabase

Em Table Editor → bus_stops, insira uma linha:
- id: identificador único (para um ponto OSM, pode ser osm-node-123, correspondente ao ID real)
- name: nome oficial se disponível, ou nome descritivo de rua/local
- latitude, longitude: coordenadas decimais verificadas, com números negativos para Ijuí
- is_demo: false
- verification_status: verified (somente quando a equipe verificar em campo); outros: osm, planned, regional, ou null
- description: lado da rua, esquina e referência próxima observada
- source_url e coordinate_source: links HTTPS de fonte e coordenada, se disponíveis.

Cadastre linhas em bus_lines (is_demo=false), vínculos e ordem em line_stops, e horários oficiais em stop_times. Não use horários fictícios. Atualize com o botão no painel. Identificadores OSM coincidentes são unificados com o banco, que tem prioridade.

## Arquivos

- index.html / css/style.css: interface responsiva e mapa de tela inteira.
- js/app.js: autenticação, navegação, idiomas (inalterado).
- js/config.js: configuração pública Supabase, tiles, OSRM e Overpass.
- js/translations.js: PT-BR, ES, EN; nomes próprios e descrições armazenadas permanecem no idioma da fonte.
- js/stop-data.js: referências pesquisadas com links (inclui locais sem coordenadas).
- js/mobility.js: mapa, consulta, busca, origem manual, GPS e rotas.
- supabase/setup.sql: esquema original para projeto novo. Execute migration-v0.4.sql depois.
- supabase/migration-v0.4.sql: migração não destrutiva para o banco existente.

## Testes

Validação de sintaxe e fluxo simulado com respostas de GPS e rota. O login não foi alterado. A execução real da rede de roteamento, consulta Overpass e GPS de celular precisa ser testada no site publicado. Mapa limitado à região urbana aproximada, não ao contorno administrativo do município.
