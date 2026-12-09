import helpIcon from '../assets/ui/help.webp'
import './kit.css'

/**
 * Imagem do "?" de ajuda (REQ-219, D-108), usada dentro dos botões de ajuda.
 * Decorativa: o nome acessível fica no botão.
 */
export function HelpIcon() {
  return <img className="help-icon" src={helpIcon} alt="" draggable={false} />
}
