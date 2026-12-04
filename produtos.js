// Este arquivo é a "base de dados" da sua wishlist.
// Você pode editá-lo à mão ou gerá-lo pelo modo admin (abra o site com #admin no final do endereço).
// prioridade: 3 = quero muito, 2 = quero, 1 = seria legal
window.WISHLIST = {
  titulo: "Wishlist do Edgar",
  subtitulo: "Ideias de presentes que eu adoraria ganhar. Clique em um item para ver onde comprar.",
  produtos: [
    {
      id: "exemplo-1",
      nome: "Item de exemplo: Fone de ouvido sem fio",
      url: "https://www.exemplo.com/fone",
      imagem: "",
      preco: 399.9,
      categoria: "Tecnologia",
      prioridade: 3,
      nota: "Exemplo. Apague e adicione os seus pelo modo admin.",
      ganhou: false
    },
    {
      id: "exemplo-2",
      nome: "Item de exemplo: Livro",
      url: "https://www.exemplo.com/livro",
      imagem: "",
      preco: 79,
      categoria: "Livros",
      prioridade: 2,
      nota: "",
      ganhou: false
    },
    {
      id: "exemplo-3",
      nome: "Item de exemplo: Camisa preta",
      url: "https://www.exemplo.com/camisa",
      imagem: "",
      preco: 149.5,
      categoria: "Roupas",
      prioridade: 1,
      nota: "Tamanho M",
      ganhou: true
    }
  ]
};
