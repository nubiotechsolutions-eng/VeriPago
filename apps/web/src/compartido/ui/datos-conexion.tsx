import { Copiable } from "./copiable";

/** Lo que se copia en MacroDroid. */
export function DatosConexion({ urlAviso, urlSenal, credencial }: { urlAviso: string; urlSenal: string; credencial: string }) {
  return (
    <>
      <Copiable etiqueta="Dirección para los avisos (POST)" valor={urlAviso} />
      <Copiable etiqueta="Dirección para la señal, cada 5 minutos (POST)" valor={urlSenal} />
      <Copiable etiqueta="Encabezado Authorization" valor={`Bearer ${credencial}`} />
    </>
  );
}
