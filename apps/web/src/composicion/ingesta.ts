import { crearRutaSenal } from "../modulos/dispositivos";
import { crearControlarAcceso } from "../modulos/dispositivos/aplicacion/controlar-acceso";
import { crearDispositivosSupabase } from "../modulos/dispositivos/infraestructura/dispositivos-supabase";
import { crearRutaAvisos, crearRutaMacrodroid, interpreteYape } from "../modulos/pagos";
import { crearRegistrarAviso } from "../modulos/pagos/aplicacion/registrar-aviso";
import { crearAvisosSupabase } from "../modulos/pagos/infraestructura/avisos-supabase";
import { crearRutaVinculacion } from "../modulos/terminales";
import { crearVincularCaja } from "../modulos/terminales/aplicacion/vincular-caja";
import { crearSesionesSupabase, crearVinculacionSupabase } from "../modulos/terminales/infraestructura/terminales-supabase";
import { avisarPago } from "./avisos-push";
import { bloqueos } from "./limites";
import { clienteServidor, crearClientePublico } from "./servidor";

const dispositivos = crearDispositivosSupabase(clienteServidor);
const controlar = crearControlarAcceso(dispositivos, dispositivos);
const avisos = crearAvisosSupabase(clienteServidor);
const registrar = crearRegistrarAviso([interpreteYape], {
  ...avisos,
  async guardarPago(evento, pago) {
    const resultado = await avisos.guardarPago(evento, pago);
    if (resultado === "guardado") avisarPago(evento.dispositivoId, pago);
    return resultado;
  },
});

export const recibirAviso = crearRutaAvisos(controlar, registrar);
export const recibirMacrodroid = crearRutaMacrodroid(controlar, registrar);
export const recibirSenal = crearRutaSenal(controlar, dispositivos);

export const vincularCaja = crearRutaVinculacion(
  dispositivos,
  bloqueos,
  crearVincularCaja(
    crearVinculacionSupabase(clienteServidor),
    crearSesionesSupabase(clienteServidor, crearClientePublico),
  ),
);
