/** Selo "um produto HelpDigital": o HelpClinic é da HelpDigital. */
type Props = {
  /** "branca" para fundo escuro ou colorido; "escura" para fundo claro. */
  variante?: "branca" | "escura";
  className?: string;
};

export function HelpDigitalSelo({ variante = "escura", className = "" }: Props) {
  const src = variante === "branca" ? "/helpdigital-logo-branca.png" : "/helpdigital-logo.png";
  return (
    <a
      href="https://helpdigitalti.com.br"
      target="_blank"
      rel="noopener noreferrer"
      className={`hd-selo ${className}`.trim()}
      title="HelpClinic é um produto HelpDigital"
    >
      <span className="hd-selo-txt">um produto</span>
      <img src={src} alt="HelpDigital" className="hd-selo-logo" height={18} />
    </a>
  );
}
