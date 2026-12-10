export function Carregador({ texto = 'A carregar…' }: { texto?: string }) {
  return (
    <div className="carregador" role="status" aria-live="polite">
      <span className="carregador__barra" />
      <span className="carregador__texto">{texto}</span>
    </div>
  );
}

export function Aviso({ mensagem, aoRepetir }: { mensagem: string; aoRepetir?: () => void }) {
  return (
    <div className="aviso" role="alert">
      <p>{mensagem}</p>
      {aoRepetir && (
        <button type="button" className="botao botao--contorno botao--pequeno" onClick={aoRepetir}>
          Tentar novamente
        </button>
      )}
    </div>
  );
}

export function Vazio({ titulo, texto }: { titulo: string; texto?: string }) {
  return (
    <div className="vazio">
      <strong>{titulo}</strong>
      {texto && <p>{texto}</p>}
    </div>
  );
}
