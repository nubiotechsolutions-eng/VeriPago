
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "auditoria": {
                  Row: {
                    "accion": string,"actor_id": string,"creado_en": string,"detalle": NonNullable<Json>,"entidad_id": string | null,"id": number,"negocio_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accion": string,"actor_id": string,"creado_en"?: string,"detalle"?: NonNullable<Json>,"entidad_id"?: string | null,"id"?: never,"negocio_id"?: string | null
                  }
                  Update: {
                    "accion"?: string,"actor_id"?: string,"creado_en"?: string,"detalle"?: NonNullable<Json>,"entidad_id"?: string | null,"id"?: never,"negocio_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "auditoria_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"avisos_no_reconocidos": {
                  Row: {
                    "dispositivo_id": string,"evento_id": string,"id": string,"negocio_id": string,"notificado_en": string | null,"origen": string,"recibido_en": string,"revisado_en": string | null,"sucursal_id": string,"texto": string,"titulo": string,"vence_en": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dispositivo_id": string,"evento_id": string,"id"?: string,"negocio_id": string,"notificado_en"?: string | null,"origen": string,"recibido_en"?: string,"revisado_en"?: string | null,"sucursal_id": string,"texto": string,"titulo": string,"vence_en"?: string
                  }
                  Update: {
                    "dispositivo_id"?: string,"evento_id"?: string,"id"?: string,"negocio_id"?: string,"notificado_en"?: string | null,"origen"?: string,"recibido_en"?: string,"revisado_en"?: string | null,"sucursal_id"?: string,"texto"?: string,"titulo"?: string,"vence_en"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "avisos_no_reconocidos_negocio_id_sucursal_id_dispositivo_i_fkey"
      columns: ["negocio_id","sucursal_id","dispositivo_id"]
isOneToOne: false
      referencedRelation: "dispositivos"
      referencedColumns: ["negocio_id","sucursal_id","id"]
    }
                  ]
                },"codigos_vinculacion": {
                  Row: {
                    "codigo_hash": string,"creado_en": string,"id": string,"negocio_id": string,"nombre": string,"sucursal_id": string,"terminal_id": string | null,"tipo": string,"usado_en": string | null,"vence_en": string
                  }
                  ComputedFields: never
                  Insert: {
                    "codigo_hash": string,"creado_en"?: string,"id"?: string,"negocio_id": string,"nombre": string,"sucursal_id": string,"terminal_id"?: string | null,"tipo": string,"usado_en"?: string | null,"vence_en"?: string
                  }
                  Update: {
                    "codigo_hash"?: string,"creado_en"?: string,"id"?: string,"negocio_id"?: string,"nombre"?: string,"sucursal_id"?: string,"terminal_id"?: string | null,"tipo"?: string,"usado_en"?: string | null,"vence_en"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "codigos_vinculacion_negocio_id_sucursal_id_fkey"
      columns: ["negocio_id","sucursal_id"]
isOneToOne: false
      referencedRelation: "sucursales"
      referencedColumns: ["negocio_id","id"]
    }
                  ]
                },"dispositivos": {
                  Row: {
                    "bateria": number | null,"creado_en": string,"credencial_hash": string,"id": string,"negocio_id": string,"nombre": string,"permiso_notificaciones": boolean | null,"revocado_en": string | null,"sucursal_id": string,"ultima_senal_en": string | null,"ultimo_no_reconocido_en": string | null,"version_app": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bateria"?: number | null,"creado_en"?: string,"credencial_hash": string,"id"?: string,"negocio_id": string,"nombre": string,"permiso_notificaciones"?: boolean | null,"revocado_en"?: string | null,"sucursal_id": string,"ultima_senal_en"?: string | null,"ultimo_no_reconocido_en"?: string | null,"version_app"?: string | null
                  }
                  Update: {
                    "bateria"?: number | null,"creado_en"?: string,"credencial_hash"?: string,"id"?: string,"negocio_id"?: string,"nombre"?: string,"permiso_notificaciones"?: boolean | null,"revocado_en"?: string | null,"sucursal_id"?: string,"ultima_senal_en"?: string | null,"ultimo_no_reconocido_en"?: string | null,"version_app"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "dispositivos_negocio_id_sucursal_id_fkey"
      columns: ["negocio_id","sucursal_id"]
isOneToOne: false
      referencedRelation: "sucursales"
      referencedColumns: ["negocio_id","id"]
    }
                  ]
                },"miembro_sucursales": {
                  Row: {
                    "miembro_id": string,"negocio_id": string,"sucursal_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "miembro_id": string,"negocio_id": string,"sucursal_id": string
                  }
                  Update: {
                    "miembro_id"?: string,"negocio_id"?: string,"sucursal_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "miembro_sucursales_negocio_id_miembro_id_fkey"
      columns: ["negocio_id","miembro_id"]
isOneToOne: false
      referencedRelation: "miembros"
      referencedColumns: ["negocio_id","id"]
    },{
      foreignKeyName: "miembro_sucursales_negocio_id_sucursal_id_fkey"
      columns: ["negocio_id","sucursal_id"]
isOneToOne: false
      referencedRelation: "sucursales"
      referencedColumns: ["negocio_id","id"]
    }
                  ]
                },"miembros": {
                  Row: {
                    "activo": boolean,"creado_en": string,"id": string,"negocio_id": string,"rol": string,"usuario_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"creado_en"?: string,"id"?: string,"negocio_id": string,"rol": string,"usuario_id": string
                  }
                  Update: {
                    "activo"?: boolean,"creado_en"?: string,"id"?: string,"negocio_id"?: string,"rol"?: string,"usuario_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "miembros_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"movimientos_efectivo": {
                  Row: {
                    "anulado_en": string | null,"creado_en": string,"id": string,"monto_centimos": number,"motivo": string | null,"negocio_id": string,"sucursal_id": string,"tipo": string,"turno_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "anulado_en"?: string | null,"creado_en"?: string,"id": string,"monto_centimos": number,"motivo"?: string | null,"negocio_id": string,"sucursal_id": string,"tipo": string,"turno_id": string
                  }
                  Update: {
                    "anulado_en"?: string | null,"creado_en"?: string,"id"?: string,"monto_centimos"?: number,"motivo"?: string | null,"negocio_id"?: string,"sucursal_id"?: string,"tipo"?: string,"turno_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "movimientos_efectivo_negocio_id_sucursal_id_turno_id_fkey"
      columns: ["negocio_id","sucursal_id","turno_id"]
isOneToOne: false
      referencedRelation: "turnos"
      referencedColumns: ["negocio_id","sucursal_id","id"]
    }
                  ]
                },"negocios": {
                  Row: {
                    "creado_en": string,"estado": string,"estado_anterior": string | null,"id": string,"nombre": string,"rubro": string | null,"zona_horaria": string
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"estado"?: string,"estado_anterior"?: string | null,"id"?: string,"nombre": string,"rubro"?: string | null,"zona_horaria"?: string
                  }
                  Update: {
                    "creado_en"?: string,"estado"?: string,"estado_anterior"?: string | null,"id"?: string,"nombre"?: string,"rubro"?: string | null,"zona_horaria"?: string
                  }
                  Relationships: [
                    
                  ]
                },"suscripciones_push": {
                  Row: {
                    "clave": string,"creado_en": string,"destino": string,"id": string,"secreto": string,"sesion_id": string,"usuario_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "clave": string,"creado_en"?: string,"destino": string,"id"?: string,"secreto": string,"sesion_id": string,"usuario_id": string
                  }
                  Update: {
                    "clave"?: string,"creado_en"?: string,"destino"?: string,"id"?: string,"secreto"?: string,"sesion_id"?: string,"usuario_id"?: string
                  }
                  Relationships: []
                },"pagos": {
                  Row: {
                    "atendido_en": string | null,"atendido_por": string | null,"atendido_por_dueno": boolean,"codigo": string | null,"dispositivo_id": string,"estado": string,"evento_id": string,"foto_en": string | null,"id": string,"monto_centimos": number,"negocio_id": string,"notificado_en": string | null,"origen": string,"pagador": string,"recibido_en": string,"sucursal_id": string,"turno_id": string | null,"validacion_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "atendido_en"?: string | null,"atendido_por"?: string | null,"atendido_por_dueno"?: boolean,"codigo"?: string | null,"dispositivo_id": string,"estado"?: string,"evento_id": string,"foto_en"?: string | null,"id"?: string,"monto_centimos": number,"negocio_id": string,"notificado_en"?: string | null,"origen": string,"pagador": string,"recibido_en"?: string,"sucursal_id": string,"turno_id"?: string | null,"validacion_id"?: string | null
                  }
                  Update: {
                    "atendido_en"?: string | null,"atendido_por"?: string | null,"atendido_por_dueno"?: boolean,"codigo"?: string | null,"dispositivo_id"?: string,"estado"?: string,"evento_id"?: string,"foto_en"?: string | null,"id"?: string,"monto_centimos"?: number,"negocio_id"?: string,"notificado_en"?: string | null,"origen"?: string,"pagador"?: string,"recibido_en"?: string,"sucursal_id"?: string,"turno_id"?: string | null,"validacion_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pagos_negocio_id_sucursal_id_atendido_por_fkey"
      columns: ["negocio_id","sucursal_id","atendido_por"]
isOneToOne: false
      referencedRelation: "terminales"
      referencedColumns: ["negocio_id","sucursal_id","id"]
    },{
      foreignKeyName: "pagos_negocio_id_sucursal_id_dispositivo_id_fkey"
      columns: ["negocio_id","sucursal_id","dispositivo_id"]
isOneToOne: false
      referencedRelation: "dispositivos"
      referencedColumns: ["negocio_id","sucursal_id","id"]
    },{
      foreignKeyName: "pagos_negocio_id_sucursal_id_turno_id_fkey"
      columns: ["negocio_id","sucursal_id","turno_id"]
isOneToOne: false
      referencedRelation: "turnos"
      referencedColumns: ["negocio_id","sucursal_id","id"]
    }
                  ]
                },"sucursales": {
                  Row: {
                    "activa": boolean,"creado_en": string,"direccion": string | null,"id": string,"negocio_id": string,"nombre": string,"nombre_yape": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activa"?: boolean,"creado_en"?: string,"direccion"?: string | null,"id"?: string,"negocio_id": string,"nombre": string,"nombre_yape"?: string | null
                  }
                  Update: {
                    "activa"?: boolean,"creado_en"?: string,"direccion"?: string | null,"id"?: string,"negocio_id"?: string,"nombre"?: string,"nombre_yape"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sucursales_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"superadmins": {
                  Row: {
                    "activo": boolean,"creado_en": string,"usuario_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"creado_en"?: string,"usuario_id": string
                  }
                  Update: {
                    "activo"?: boolean,"creado_en"?: string,"usuario_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"terminales": {
                  Row: {
                    "auth_user_id": string | null,"creado_en": string,"id": string,"negocio_id": string,"nombre": string,"revocado_en": string | null,"sucursal_id": string,"ultimo_uso_en": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "auth_user_id"?: string | null,"creado_en"?: string,"id"?: string,"negocio_id": string,"nombre": string,"revocado_en"?: string | null,"sucursal_id": string,"ultimo_uso_en"?: string | null
                  }
                  Update: {
                    "auth_user_id"?: string | null,"creado_en"?: string,"id"?: string,"negocio_id"?: string,"nombre"?: string,"revocado_en"?: string | null,"sucursal_id"?: string,"ultimo_uso_en"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "terminales_negocio_id_sucursal_id_fkey"
      columns: ["negocio_id","sucursal_id"]
isOneToOne: false
      referencedRelation: "sucursales"
      referencedColumns: ["negocio_id","id"]
    }
                  ]
                },"turnos": {
                  Row: {
                    "abierto_en": string,"cerrado_en": string | null,"cerrado_por": string | null,"contado_centimos": number | null,"diferencia_centimos": number | null,"digitales_centimos": number | null,"esperado_centimos": number | null,"fondo_centimos": number,"id": string,"negocio_id": string,"observacion": string | null,"primer_conteo_centimos": number | null,"sucursal_id": string,"terminal_id": string,"vendedor": string,"vendedor_id": string | null,"ventas_centimos": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "abierto_en"?: string,"cerrado_en"?: string | null,"cerrado_por"?: string | null,"contado_centimos"?: number | null,"diferencia_centimos"?: never,"digitales_centimos"?: number | null,"esperado_centimos"?: number | null,"fondo_centimos": number,"id"?: string,"negocio_id": string,"observacion"?: string | null,"primer_conteo_centimos"?: number | null,"sucursal_id": string,"terminal_id": string,"vendedor": string,"vendedor_id"?: string | null,"ventas_centimos"?: number | null
                  }
                  Update: {
                    "abierto_en"?: string,"cerrado_en"?: string | null,"cerrado_por"?: string | null,"contado_centimos"?: number | null,"diferencia_centimos"?: never,"digitales_centimos"?: number | null,"esperado_centimos"?: number | null,"fondo_centimos"?: number,"id"?: string,"negocio_id"?: string,"observacion"?: string | null,"primer_conteo_centimos"?: number | null,"sucursal_id"?: string,"terminal_id"?: string,"vendedor"?: string,"vendedor_id"?: string | null,"ventas_centimos"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "turnos_negocio_id_sucursal_id_terminal_id_fkey"
      columns: ["negocio_id","sucursal_id","terminal_id"]
isOneToOne: false
      referencedRelation: "terminales"
      referencedColumns: ["negocio_id","sucursal_id","id"]
    },{
      foreignKeyName: "turnos_negocio_id_sucursal_id_vendedor_id_fkey"
      columns: ["negocio_id","sucursal_id","vendedor_id"]
isOneToOne: false
      referencedRelation: "vendedores"
      referencedColumns: ["negocio_id","sucursal_id","id"]
    }
                  ]
                },"vendedores": {
                  Row: {
                    "activo": boolean,"creado_en": string,"id": string,"negocio_id": string,"nombre": string,"sucursal_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"creado_en"?: string,"id"?: string,"negocio_id": string,"nombre": string,"sucursal_id": string
                  }
                  Update: {
                    "activo"?: boolean,"creado_en"?: string,"id"?: string,"negocio_id"?: string,"nombre"?: string,"sucursal_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "vendedores_negocio_id_sucursal_id_fkey"
      columns: ["negocio_id","sucursal_id"]
isOneToOne: false
      referencedRelation: "sucursales"
      referencedColumns: ["negocio_id","id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "abrir_turno":
{ Args: { "p_fondo": number,"p_vendedor_id": string }; Returns: string
                           },
"accesos_negocio":
{ Args: { "p_actor": string,"p_id": string }; Returns: Json
                           },
"anotar_fallo":
{ Args: { "p_clave": string,"p_correo"?: string,"p_tipo": string }; Returns: number
                           },
"anular_codigo":
{ Args: { "p_actor": string,"p_id": string }; Returns: undefined
                           },
"cambiar_codigo":
{ Args: { "p_actor": string,"p_hash": string,"p_nuevo_id": string,"p_terminal_id": string }; Returns: undefined
                           },
"anular_movimiento":
{ Args: { "p_id": string }; Returns: undefined
                           },
"autorizar_nueva_clave":
{ Args: { "p_actor": string,"p_dueno_id": string,"p_negocio_id": string }; Returns: undefined
                           },
"buscar_pagos":
{ Args: { "p_busqueda"?: string,"p_desde": string,"p_estado"?: string,"p_hasta": string,"p_limite"?: number,"p_salto"?: number,"p_sucursal_id"?: string }; Returns: Json
                           },
"canjear_codigo_caja":
{ Args: { "p_auth_user_id": string,"p_hash": string }; Returns: boolean
                           },
"cerrar_turno":
{ Args: { "p_contado": number,"p_observacion": string,"p_turno_id": string }; Returns: Json
                           },
"cerrar_turno_sin_conteo":
{ Args: { "p_actor": string,"p_id": string,"p_observacion": string }; Returns: undefined
                           },
"confirmar_pago":
{ Args: { "p_actor": string,"p_id": string }; Returns: boolean
                           },
"guardar_suscripcion":
{ Args: { "p_clave": string,"p_destino": string,"p_secreto": string }; Returns: undefined
                           },
"destinatarios_push":
{ Args: { "p_dispositivo_id": string }; Returns: { "clave": string,"destino": string,"es_vendedor": boolean,"id": string,"secreto": string,"sucursal": string | null }[]
                           },
"guardar_nombre_yape":
{ Args: { "p_actor": string,"p_nombre": string,"p_sucursal_id": string }; Returns: undefined
                           },
"consumir_solicitud":
{ Args: { "p_clave": string,"p_limite": number,"p_ventana_segundos": number }; Returns: boolean
                           },
"crear_negocio":
{ Args: { "p_actor": string,"p_dueno_id": string,"p_nombre": string,"p_rubro": string,"p_sucursal": string }; Returns: string
                           },
"crear_sucursal":
{ Args: { "p_actor": string,"p_direccion": string,"p_negocio_id": string,"p_nombre": string }; Returns: string
                           },
"crear_vendedor":
{ Args: { "p_actor": string,"p_nombre": string,"p_sucursal_id": string }; Returns: string
                           },
"desactivar_negocio":
{ Args: { "p_actor": string,"p_id": string,"p_motivo": string }; Returns: undefined
                           },
"desbloquear":
{ Args: { "p_actor": string,"p_id": string }; Returns: undefined
                           },
"eliminar_negocio":
{ Args: { "p_actor": string,"p_id": string,"p_motivo": string,"p_nombre": string }; Returns: number
                           },
"es_superadmin":
{ Args: { "p_usuario_id": string }; Returns: boolean
                           },
"guardar_aviso_no_reconocido":
{ Args: { "p_dispositivo_id": string,"p_evento_id": string,"p_notificado_en": string,"p_origen": string,"p_texto": string,"p_titulo": string,"p_ventana_segundos"?: number }; Returns: string
                           },
"guardar_pago":
{ Args: { "p_codigo": string,"p_dispositivo_id": string,"p_evento_id": string,"p_monto_centimos": number,"p_notificado_en": string,"p_origen": string,"p_pagador": string,"p_ventana_segundos"?: number }; Returns: string
                           },
"leer_caja":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"validar_pago":
{ Args: { "p_codigo": string,"p_intento": string,"p_monto_centimos": number }; Returns: Json
                           },
"leer_turno":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"listar_bloqueos":
{ Args: { "p_actor": string }; Returns: Json
                           },
"listar_negocios":
{ Args: { "p_actor": string }; Returns: Json
                           },
"negocios_desactivados":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"quitar_vendedor":
{ Args: { "p_actor": string,"p_id": string }; Returns: undefined
                           },
"reactivar_negocio":
{ Args: { "p_actor": string,"p_id": string,"p_motivo": string }; Returns: undefined
                           },
"registrar_movimiento":
{ Args: { "p_id": string,"p_monto": number,"p_motivo": string,"p_tipo": string }; Returns: undefined
                           },
"registrar_senal":
{ Args: { "p_bateria"?: number,"p_dispositivo_id": string,"p_permiso_notificaciones"?: boolean,"p_version_app"?: string }; Returns: boolean
                           },
"revocar_caja":
{ Args: { "p_actor": string,"p_id": string }; Returns: undefined
                           },
"revocar_lector":
{ Args: { "p_actor": string,"p_id": string }; Returns: undefined
                           },
"segundos_bloqueo":
{ Args: { "p_clave": string }; Returns: number
                           },
"usuario_por_correo":
{ Args: { "p_correo": string }; Returns: string
                           },
"vincular_lector":
{ Args: { "p_actor": string,"p_hash": string,"p_nombre": string,"p_sucursal_id": string }; Returns: string
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
