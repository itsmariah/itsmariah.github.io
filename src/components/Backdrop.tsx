// Fundo decorativo fixo atrás da página: três manchas de aurora, granulação de película e vinheta.
export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <span className="aurora-blob" />
      <span className="aurora-blob" />
      <span className="aurora-blob" />
      <div className="backdrop-grain" />
      <div className="backdrop-vignette" />
    </div>
  );
}
