/** Nada si no hay error. Es un `span` para poder ir dentro de un texto. */
export const MensajeError = ({ texto, className = "" }: { texto: string; className?: string }) =>
  texto ? <span role="alert" className={`block text-red-800 ${className}`}>{texto}</span> : null;
