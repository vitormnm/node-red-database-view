# Node-RED Database View

Plugin para explorar e administrar conexões do `node-red-node-sqlite` no editor do Node-RED.

## Requisitos e instalação

- Node.js 18 ou superior e Node-RED 3.1 ou superior.
- `node-red-node-sqlite` instalado na mesma instância do Node-RED.
- Uma configuração SQLite implantada em um fluxo.

No diretório de usuário do Node-RED, instale o pacote local (ou o arquivo `.tgz` gerado por `npm pack`):

```powershell
npm install --install-links D:\github\node-red-database-view
```

Reinicie o Node-RED e recarregue o editor. Abra a aba **Banco** na barra lateral e escolha uma **Configuração SQLite do Node-RED**. A lista contém os nós de configuração `sqlitedb` já implantados, identificados pelo ID e modo; não é necessário selecionar um arquivo nem criar outra conexão. No Node-RED 5, o painel pode ser movido entre as barras. Use **Atualizar** depois de implantar ou alterar configurações. Somente configurações implantadas aparecem.

## Recursos

- Escolher uma conexão SQLite já configurada, usando a mesma conexão do nó SQLite, inclusive `:memory:`.
- Inspecionar tabelas, views, colunas, chaves primárias, chaves estrangeiras declaradas, índices, triggers e definições SQL.
- Visualizar registros de tabelas e views em páginas de 100.
- Criar tabelas por formulário, incluindo tipos, chave primária simples ou composta, restrições e referências a tabelas existentes. O formulário gera SQL para revisão antes da execução.
- Executar uma instrução SQL por vez, com parâmetros opcionais em JSON (`[1, "texto"]` ou objeto de parâmetros nomeados). INSERT, UPDATE, DELETE, ALTER, CREATE, DROP e outras operações disponíveis no SQLite podem ser executadas pelo editor SQL. As alterações são imediatas e não dependem de deploy.

## Segurança e limites

A inspeção usa a permissão `flows.read`; a execução de qualquer SQL exige `flows.write`. Configure `adminAuth` no Node-RED para controlar o acesso. O modo SQLite configurado no nó continua em vigor; conexões `RO` recusam escrita. SQL arbitrário tem os privilégios do processo e da conexão do Node-RED. Limite o acesso a usuários confiáveis e faça backup antes de alterações.

A conexão é compartilhada com os fluxos: comandos como `BEGIN`, `PRAGMA`, `ATTACH` ou alterações de esquema podem afetar os nós que a utilizam. A aplicação de chaves estrangeiras depende de `PRAGMA foreign_keys` na conexão; o plugin mostra as referências declaradas, mas não altera essa configuração. Para executar várias instruções, execute-as individualmente. Não há diagrama ER gráfico, edição de células, importação/exportação nem suporte a outros tipos de banco nesta versão. O formulário cria referências de uma coluna; relacionamentos compostos e outras opções avançadas podem ser definidos por SQL. Para modificar relacionamentos existentes, siga as limitações de `ALTER TABLE` do SQLite e use SQL apropriado.

Os resultados de consultas SQL são carregados integralmente: use `LIMIT` para conjuntos grandes. SQLite pode criar o arquivo ao abrir uma configuração em modo `RWC`, conforme o comportamento do nó SQLite. Arquivos e bancos só são acessíveis no servidor onde o Node-RED está executando.

## Desenvolvimento

`npm test` executa o teste de integração de rotas usando o SQLite interno do Node.js (Node.js 22.5+). A biblioteca em si não depende desse módulo; usa a conexão disponibilizada pelo nó SQLite.

### Explorador ampliado

Na aba **Banco de Dados**, selecione uma conexão e clique em **Explorador**. A lista à esquerda filtra tabelas e views. Ao selecionar um objeto, o painel mostra grades de colunas, relacionamentos declarados e dados, com navegação de 100 registros por página. O **Editor SQL** permite escrever e executar uma instrução e visualizar o resultado em uma grade no próprio explorador. O botão **Consultar tabela** abre o editor com uma consulta para a tabela selecionada. Atualize a estrutura na barra lateral após alterações de esquema.

O exemplo em `examples/create-test-database.js` cria um banco e um fluxo de demonstração no mesmo diretório em que for executado (Node.js 22.5+). Execute-o somente em uma pasta de teste vazia: o script cria `loja.sqlite` e `flows.json`.

