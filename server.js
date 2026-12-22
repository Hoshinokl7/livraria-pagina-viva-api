const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

// ============================================================
// CONFIGURAÇÃO
// ============================================================
const NOME_PROJETO = 'Livraria Página Viva'; // nome do projeto/grupo (aparece no log)
const PORT = process.env.PORT || 3000;

const LIVROS_FILE = path.join(__dirname, 'data', 'livros.json');
const USUARIOS_FILE = path.join(__dirname, 'data', 'usuarios.json');

const app = express();

// ============================================================
// FUNÇÕES AUXILIARES (leitura/escrita dos JSONs)
// ============================================================
function lerJSON(arquivo) {
  return JSON.parse(fs.readFileSync(arquivo, 'utf-8'));
}

function salvarJSON(arquivo, dados) {
  fs.writeFileSync(arquivo, JSON.stringify(dados, null, 2), 'utf-8');
}

function proximoId(lista) {
  return lista.length ? Math.max(...lista.map((i) => i.id)) + 1 : 1;
}

function textoPreenchido(valor) {
  return typeof valor === 'string' && valor.trim() !== '';
}

// ============================================================
// MIDDLEWARES GLOBAIS: cors, json e log
// ============================================================
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  const horario = new Date().toLocaleString('pt-BR', {
    timeZone: 'America/Fortaleza',
  });
  console.log(`[${NOME_PROJETO}] ${horario} | ${req.method} ${req.originalUrl}`);
  next();
});

// Front-end estático (pasta public/) servido na raiz: http://localhost:3000
app.use(express.static(path.join(__dirname, 'public')));

// ============================================================
// MIDDLEWARES ESPECÍFICOS
// ============================================================

// Checa se o arquivo JSON existe no disco (500 se não existir)
function verificarArquivo(arquivo) {
  return (req, res, next) => {
    if (!fs.existsSync(arquivo)) {
      return res
        .status(500)
        .json({ erro: `Arquivo de dados não encontrado: ${path.basename(arquivo)}` });
    }
    next();
  };
}

// Bloqueia IDs não numéricos (400)
function validarId(req, res, next) {
  if (!/^\d+$/.test(req.params.id)) {
    return res.status(400).json({ erro: 'O ID deve ser numérico.' });
  }
  next();
}

// Validação padrão do item: nome preenchido e preço > 0 (400)
function validarLivro(req, res, next) {
  const { nome, preco } = req.body || {};
  if (!textoPreenchido(nome)) {
    return res.status(400).json({ erro: 'O campo "nome" é obrigatório.' });
  }
  if (typeof preco !== 'number' || !(preco > 0)) {
    return res
      .status(400)
      .json({ erro: 'O campo "preco" é obrigatório e deve ser um número maior que 0.' });
  }
  next();
}

// Regra de negócio EXCLUSIVA do tema (livraria):
// o autor deve ser informado e o ano de publicação deve ser um inteiro
// entre 1450 (invenção da imprensa de Gutenberg) e o ano atual.
function validarAnoPublicacao(req, res, next) {
  const { autor, anoPublicacao } = req.body || {};
  const anoAtual = new Date().getFullYear();

  if (!textoPreenchido(autor)) {
    return res.status(400).json({ erro: 'O campo "autor" é obrigatório.' });
  }
  if (!Number.isInteger(anoPublicacao) || anoPublicacao < 1450 || anoPublicacao > anoAtual) {
    return res.status(400).json({
      erro: `O campo "anoPublicacao" deve ser um número inteiro entre 1450 e ${anoAtual}.`,
    });
  }
  next();
}

// Cadastro de usuário: campos obrigatórios e "@" no e-mail (400)
function validarUsuario(req, res, next) {
  const { nome, email, senha } = req.body || {};
  if (!textoPreenchido(nome) || !textoPreenchido(email) || !textoPreenchido(senha)) {
    return res.status(400).json({ erro: 'Os campos "nome", "email" e "senha" são obrigatórios.' });
  }
  if (!email.includes('@')) {
    return res.status(400).json({ erro: 'O e-mail informado é inválido (falta o "@").' });
  }
  next();
}

// Login: exige email e senha (400)
function validarLogin(req, res, next) {
  const { email, senha } = req.body || {};
  if (!textoPreenchido(email) || !textoPreenchido(senha)) {
    return res.status(400).json({ erro: 'Os campos "email" e "senha" são obrigatórios.' });
  }
  next();
}

// ============================================================
// ROTAS: /livros
// ============================================================

// 2) Listagem
app.get('/livros', verificarArquivo(LIVROS_FILE), (req, res) => {
  res.status(200).json(lerJSON(LIVROS_FILE));
});

// 3) Busca por ID
app.get('/livros/:id', validarId, verificarArquivo(LIVROS_FILE), (req, res) => {
  const livro = lerJSON(LIVROS_FILE).find((l) => l.id === Number(req.params.id));
  if (!livro) return res.status(404).json({ erro: 'Livro não encontrado.' });
  res.status(200).json(livro);
});

// 4) Cadastro
app.post(
  '/livros',
  verificarArquivo(LIVROS_FILE),
  validarLivro,
  validarAnoPublicacao,
  (req, res) => {
    const livros = lerJSON(LIVROS_FILE);
    const { nome, preco, autor, anoPublicacao } = req.body;
    const novo = {
      id: proximoId(livros),
      nome: nome.trim(),
      preco,
      autor: autor.trim(),
      anoPublicacao,
    };
    livros.push(novo);
    salvarJSON(LIVROS_FILE, livros);
    res.status(201).json(novo);
  }
);

// 5) Edição
app.put(
  '/livros/:id',
  validarId,
  verificarArquivo(LIVROS_FILE),
  validarLivro,
  validarAnoPublicacao,
  (req, res) => {
    const livros = lerJSON(LIVROS_FILE);
    const indice = livros.findIndex((l) => l.id === Number(req.params.id));
    if (indice === -1) return res.status(404).json({ erro: 'Livro não encontrado.' });

    const { nome, preco, autor, anoPublicacao } = req.body;
    livros[indice] = {
      id: livros[indice].id,
      nome: nome.trim(),
      preco,
      autor: autor.trim(),
      anoPublicacao,
    };
    salvarJSON(LIVROS_FILE, livros);
    res.status(200).json(livros[indice]);
  }
);

// 6) Exclusão
app.delete('/livros/:id', validarId, verificarArquivo(LIVROS_FILE), (req, res) => {
  const livros = lerJSON(LIVROS_FILE);
  const indice = livros.findIndex((l) => l.id === Number(req.params.id));
  if (indice === -1) return res.status(404).json({ erro: 'Livro não encontrado.' });

  livros.splice(indice, 1);
  salvarJSON(LIVROS_FILE, livros);
  res.status(204).send();
});

// ============================================================
// ROTAS: /usuarios e /login
// ============================================================

// 7) Cadastro de usuários
app.post('/usuarios', validarUsuario, verificarArquivo(USUARIOS_FILE), (req, res) => {
  const usuarios = lerJSON(USUARIOS_FILE);
  const { nome, email, senha } = req.body;

  const duplicado = usuarios.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (duplicado) return res.status(409).json({ erro: 'E-mail já cadastrado.' });

  const novo = { id: proximoId(usuarios), nome: nome.trim(), email: email.trim(), senha };
  usuarios.push(novo);
  salvarJSON(USUARIOS_FILE, usuarios);

  const { senha: _omitida, ...semSenha } = novo;
  res.status(201).json(semSenha);
});

// 8) Login
app.post('/login', validarLogin, verificarArquivo(USUARIOS_FILE), (req, res) => {
  const { email, senha } = req.body;
  const usuario = lerJSON(USUARIOS_FILE).find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.senha === senha
  );
  if (!usuario) return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });

  const { senha: _omitida, ...semSenha } = usuario;
  res.status(200).json({ mensagem: 'Login realizado com sucesso.', usuario: semSenha });
});

// ============================================================
// TRATAMENTO DE ERROS (JSON malformado, rota inexistente)
// ============================================================
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido no corpo da requisição.' });
  }
  console.error(err);
  res.status(500).json({ erro: 'Erro interno do servidor.' });
});

app.use((req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada.' });
});

app.listen(PORT, () => {
  console.log(`[${NOME_PROJETO}] Servidor rodando em http://localhost:${PORT}`);
});
