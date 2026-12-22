# Livraria Página Viva — API REST

Atividade Final de **Desenvolvimento WEB** — UEPB, Campus V — Tecnologia em Análise e Desenvolvimento de Sistemas.
Professor: Prof. Dr. Gabriel de Sá.

## Tema

**Livraria** — recurso principal `/livros` (arquivo `data/livros.json`).

Campos específicos do tema (além de `id`, `nome` e `preco`):

- `autor`
- `anoPublicacao`

## Integrantes

> Substituir pelos nomes completos do grupo (e cadastrar os mesmos em `data/usuarios.json`).

 Graziele da Silva Nunes 
 
 Carlos Eduardo Santos Nascimento
 
 Pâmella Evínllyn De Matos Cabral 
 
 Kleber Henrique Hoshino Aires 
 
 Jamily Benício da Silva
 
Matheus Nascimento da Cruz 

## Como rodar

```bash
npm install
npm start
```

O servidor sobe em `http://localhost:3000` (ou na porta definida em `PORT`).

## Front-end

Um front-end básico (HTML/CSS/JS puro, pasta `public/`) é servido pelo próprio Express.
Com o servidor rodando, abra `http://localhost:3000` no navegador para listar, buscar por ID,
cadastrar, editar e excluir livros, além de criar conta e fazer login.

O terminal exibe um log como: `[Livraria Página Viva] 07/12/2026 10:00:00 | GET /livros`.

## Rotas e middlewares

| Rota | Middleware(s) | Respostas |
| --- | --- | --- |
| Todas | `cors`, `express.json`, log global (com nome do projeto) | — |
| `GET /livros` | `verificarArquivo` | 200 / 500 |
| `GET /livros/:id` | `validarId` | 200 / 400 / 404 |
| `POST /livros` | `validarLivro` + `validarAnoPublicacao` (tema) | 201 / 400 |
| `PUT /livros/:id` | `validarId` + `validarLivro` + `validarAnoPublicacao` (tema) | 200 / 400 / 404 |
| `DELETE /livros/:id` | `validarId` | 204 / 400 / 404 |
| `POST /usuarios` | `validarUsuario` | 201 / 400 / 409 |
| `POST /login` | `validarLogin` | 200 / 400 / 401 |

**Middleware exclusivo do tema — `validarAnoPublicacao`:** exige `autor` preenchido e `anoPublicacao` inteiro entre 1450 (imprensa de Gutenberg) e o ano atual.

## Exemplos de corpo (JSON)

`POST /livros`

```json
{ "nome": "Memórias Póstumas de Brás Cubas", "preco": 42.0, "autor": "Machado de Assis", "anoPublicacao": 1881 }
```

`POST /usuarios`

```json
{ "nome": "Maria Silva", "email": "maria@email.com", "senha": "123456" }
```

`POST /login`

```json
{ "email": "maria@email.com", "senha": "123456" }
```

## Prints de testes

Adicionar na pasta `prints/` (ou abaixo) as capturas do Thunder Client/Postman: sucessos (200/201), bloqueios 400 (incluindo `validarAnoPublicacao`), login inválido (401) e o terminal com o log do grupo.
