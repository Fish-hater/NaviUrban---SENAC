# Ijuí Mobilidade

Primeira etapa de um site de transporte coletivo de Ijuí. Interface responsiva, traduções locais (português brasileiro, espanhol e inglês), navegação, login, cadastro e tela inicial reservada para o futuro mapa. Nome e logotipo provisórios. Nenhum itinerário, horário ou ponto real foi cadastrado.

## Rodar localmente

Extraia o ZIP e abra `index.html` no navegador. Para testar como um site, abra um terminal nesta pasta e execute:

```sh
python -m http.server 8000
```

Acesse http://localhost:8000. Não é necessário npm, framework ou processo de build.

## Demonstração e autenticação

Sem configuração, clique em **Explorar demonstração**. O login/cadastro real fica indisponível; não digite senhas reais nesse modo. A demonstração não cria contas, não envia dados e não guarda senhas. A sessão de demonstração termina ao recarregar. A preferência de idioma é armazenada no localStorage.

Para habilitar contas reais:

1. Crie um projeto em https://supabase.com/ (há plano gratuito, sujeito a limites e condições vigentes).
2. No painel do projeto, obtenha a URL e a chave **publishable** (ou a chave legada `anon`). Edite `js/config.js`:

```js
window.APP_CONFIG = {
  supabaseUrl: 'https://SEU-PROJETO.supabase.co',
  supabaseKey: 'sb_publishable_...'
};
```

3. Em Authentication, habilite o provedor Email, mantenha a confirmação de e-mail e configure a política de senha (mínimo 8 caracteres ou superior). Configure Site URL com a URL pública completa do site e adicione as URLs de redirecionamento autorizadas, incluindo `http://localhost:8000/` durante o desenvolvimento e a URL publicada (incluindo o nome do repositório quando aplicável). O cadastro usa e-mail como identificador e guarda o nome nos metadados do usuário.
4. Reabra a página; o botão de demonstração desaparece. O SDK Supabase JS v2 é carregado do CDN somente neste modo. Faça um cadastro, confirme o e-mail e entre. A sessão é gerenciada pelo SDK. Para uso público, avalie SMTP próprio para confirmação de e-mail, recuperação de senha, política de privacidade, limitação de tentativas e demais requisitos de produção. A recuperação de senha ainda não faz parte deste protótipo.

Nunca coloque chaves secretas/service_role no HTML ou JS público. A interface não é uma barreira de segurança: qualquer tabela privada futura precisa de políticas RLS no Supabase e autorização no backend. A integração real depende de um projeto Supabase e não foi testada com credenciais reais.

Documentação: https://supabase.com/docs/guides/auth/passwords e https://supabase.com/docs/reference/javascript/initializing

## Hospedar no GitHub Pages

1. Crie um repositório público no GitHub (ou utilize outro host estático).
2. Envie o conteúdo da pasta `ijui-mobilidade` à raiz do repositório, preservando `css/` e `js/`.
3. Em Settings > Pages, selecione Deploy from a branch, branch main, pasta `/ (root)` e salve.
4. Abra a URL que o GitHub Pages informar. Não é preciso servidor Node/PHP. O site estático é público; a autenticação real, se configurada, é externa.
5. Atualize a Site URL e os redirecionamentos do Supabase conforme explicado acima.

Documentação: https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site

## Organização

- `index.html`: marcação semântica das telas, navegação por hash, ícones SVG e elementos traduzíveis.
- `css/style.css`: cores, layout e responsividade.
- `js/translations.js`: dicionários locais. Adicione a mesma chave nos três idiomas.
- `js/app.js`: alternância de telas/idiomas, validação, demonstração e autenticação.
- `js/config.js`: configuração pública da integração.
- `favicon.svg`: ícone provisório.

Para traduzir um texto novo, adicione `data-i18n="minhaChave"` ao elemento e a chave em cada dicionário. Para campos, use `data-i18n-placeholder`; para descrições acessíveis, `data-i18n-aria`. Não coloque textos novos diretamente no código sem a chave correspondente.

## Próxima etapa

Substitua o conteúdo de `.map-placeholder` pelo mapa real (por exemplo, Leaflet com um provedor de mapas adequado), obtenha dados oficiais de pontos e itinerários e decida como calcular trajetos e horários. Os horários previstos e a posição de um ônibus em tempo real são funcionalidades diferentes e exigem fontes de dados diferentes. O protótipo não inventa dados de transporte.
