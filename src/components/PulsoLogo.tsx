import React from "react";

interface PulsoLogoProps {
  size?: number;
}

/**
 * Marca do SaudeGest.
 * `size` é o tamanho do antigo ícone; o mascote sai um pouco maior para ler bem.
 */
export const PulsoLogo: React.FC<PulsoLogoProps> = ({ size = 22 }) => {
  const px = Math.round(size * 1.75);
  return <img className="pulso-mascote" src="/saudegest-logo.svg" width={px} height={px} alt="" aria-hidden="true" draggable={false} />;
};
