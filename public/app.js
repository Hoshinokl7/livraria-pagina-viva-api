const $ = (id) => document.getElementById(id);

function mostrarMsg(id, texto, ok) {
  const el = $(id);
  el.textContent = texto;
  el.className = 'msg ' + (ok ? 'ok' : 'erro');
}

async function requisitar(url, opcoes = {}) {
  const resp = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...opcoes,
  });
  let dados = null;
  if (resp.status !== 204) {
    try { dados = await resp.json(); } catch (e) { /* sem corpo */ }
  }
  return { ok: resp.ok, status: resp.status, dados };
}

function formatarPreco(valor) {
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}


function renderizarLivros(livros) {
  const tbody = $('tbody');
  tbody.innerHTML = '';

  if (!livros.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 6;
    td.textContent = 'Nenhum livro encontrado.';
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  livros.forEach((livro) => {
    const tr = document.createElement('tr');
    [livro.id, livro.nome, livro.autor, livro.anoPublicacao, formatarPreco(livro.preco)]
      .forEach((valor) => {
        const td = document.createElement('td');
        td.textContent = valor;
        tr.appendChild(td);
      });

    const tdAcoes = document.createElement('td');
    tdAcoes.className = 'acoes';

    const btnEditar = document.createElement('button');
    btnEditar.textContent = 'Editar';
    btnEditar.className = 'sec pequeno';
    btnEditar.onclick = () => iniciarEdicao(livro);

    const btnExcluir = document.createElement('button');
    btnExcluir.textContent = 'Excluir';
    btnExcluir.className = 'perigo pequeno';
    btnExcluir.onclick = () => excluirLivro(livro);

    tdAcoes.append(btnEditar, btnExcluir);
    tr.appendChild(tdAcoes);
    tbody.appendChild(tr);
  });
}

async function carregarLivros() {
  const r = await requisitar('/livros');
  if (!r.ok) return mostrarMsg('msg-livros', r.dados?.erro || 'Erro ao listar livros.', false);
  renderizarLivros(r.dados);
  mostrarMsg('msg-livros', '', true);
}


$('form-busca').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = $('busca-id').value.trim();
  if (!id) return carregarLivros();

  const r = await requisitar('/livros/' + encodeURIComponent(id));
  if (!r.ok) {
    renderizarLivros([]);
    return mostrarMsg('msg-livros', `${r.status}: ${r.dados?.erro || 'Erro na busca.'}`, false);
  }
  renderizarLivros([r.dados]);
  mostrarMsg('msg-livros', 'Livro encontrado.', true);
});

$('btn-todos').addEventListener('click', () => {
  $('busca-id').value = '';
  carregarLivros();
});


function limparFormulario() {
  $('form-livro').reset();
  $('livro-id').value = '';
  $('titulo-form').textContent = 'Novo livro';
  $('btn-salvar').textContent = 'Cadastrar';
  $('btn-cancelar').hidden = true;
}

function iniciarEdicao(livro) {
  $('livro-id').value = livro.id;
  $('nome').value = livro.nome;
  $('autor').value = livro.autor;
  $('ano').value = livro.anoPublicacao;
  $('preco').value = livro.preco;
  $('titulo-form').textContent = 'Editando livro #' + livro.id;
  $('btn-salvar').textContent = 'Salvar alterações';
  $('btn-cancelar').hidden = false;
  mostrarMsg('msg-form', '', true);
  $('sec-form').scrollIntoView({ behavior: 'smooth' });
}

$('btn-cancelar').addEventListener('click', () => {
  limparFormulario();
  mostrarMsg('msg-form', '', true);
});

$('form-livro').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = $('livro-id').value;


  const preco = $('preco').value.trim().replace(',', '.');
  const ano = $('ano').value.trim();
  const corpo = {
    nome: $('nome').value,
    autor: $('autor').value,
    anoPublicacao: ano === '' ? null : Number(ano),
    preco: preco === '' ? null : Number(preco),
  };

  const r = await requisitar(id ? '/livros/' + id : '/livros', {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify(corpo),
  });

  if (!r.ok) return mostrarMsg('msg-form', `${r.status}: ${r.dados?.erro || 'Erro ao salvar.'}`, false);

  mostrarMsg('msg-form', id ? 'Livro atualizado!' : 'Livro cadastrado!', true);
  limparFormulario();
  carregarLivros();
});


async function excluirLivro(livro) {
  if (!confirm(`Excluir "${livro.nome}"?`)) return;
  const r = await requisitar('/livros/' + livro.id, { method: 'DELETE' });
  if (!r.ok) return mostrarMsg('msg-livros', `${r.status}: ${r.dados?.erro || 'Erro ao excluir.'}`, false);
  mostrarMsg('msg-livros', 'Livro excluído.', true);
  carregarLivros();
}

$('form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const r = await requisitar('/login', {
    method: 'POST',
    body: JSON.stringify({ email: $('login-email').value, senha: $('login-senha').value }),
  });

  if (!r.ok) return mostrarMsg('msg-login', `${r.status}: ${r.dados?.erro || 'Erro no login.'}`, false);

  $('saudacao').textContent = 'Olá, ' + r.dados.usuario.nome + '!';
  mostrarMsg('msg-login', r.dados.mensagem, true);
  $('form-login').reset();
});


$('form-usuario').addEventListener('submit', async (e) => {
  e.preventDefault();
  const r = await requisitar('/usuarios', {
    method: 'POST',
    body: JSON.stringify({
      nome: $('user-nome').value,
      email: $('user-email').value,
      senha: $('user-senha').value,
    }),
  });

  if (!r.ok) return mostrarMsg('msg-usuario', `${r.status}: ${r.dados?.erro || 'Erro no cadastro.'}`, false);

  mostrarMsg('msg-usuario', `Usuário ${r.dados.nome} cadastrado!`, true);
  $('form-usuario').reset();
});

carregarLivros();
