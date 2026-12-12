export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      banco_items: {
        Row: {
          activo: boolean
          created_at: string
          id_item: number
          opcion_a: string | null
          opcion_b: string | null
          opcion_c: string | null
          opcion_d: string | null
          parent_banco: number
          pregunta: string
          respuesta_correcta: string | null
          tipo: string
        }
        Insert: {
          activo?: boolean
          created_at?: string
          id_item?: never
          opcion_a?: string | null
          opcion_b?: string | null
          opcion_c?: string | null
          opcion_d?: string | null
          parent_banco: number
          pregunta: string
          respuesta_correcta?: string | null
          tipo: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          id_item?: never
          opcion_a?: string | null
          opcion_b?: string | null
          opcion_c?: string | null
          opcion_d?: string | null
          parent_banco?: number
          pregunta?: string
          respuesta_correcta?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "banco_items_parent_banco_fkey"
            columns: ["parent_banco"]
            isOneToOne: false
            referencedRelation: "bancos_preguntas"
            referencedColumns: ["id_banco"]
          },
        ]
      }
      bancos_preguntas: {
        Row: {
          activo: boolean
          created_at: string
          descripcion: string | null
          id_banco: number
          nombre: string
        }
        Insert: {
          activo?: boolean
          created_at?: string
          descripcion?: string | null
          id_banco?: never
          nombre: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          descripcion?: string | null
          id_banco?: never
          nombre?: string
        }
        Relationships: []
      }
      casaruiz_admins: {
        Row: {
          activo: boolean
          created_at: string
          id_admin: number
          nombre: string
          password_hash: string
          updated_at: string
          usuario: string
        }
        Insert: {
          activo?: boolean
          created_at?: string
          id_admin?: never
          nombre: string
          password_hash: string
          updated_at?: string
          usuario: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          id_admin?: never
          nombre?: string
          password_hash?: string
          updated_at?: string
          usuario?: string
        }
        Relationships: []
      }
      casaruiz_config: {
        Row: {
          completar_requiere_guia: boolean
          completar_requiere_password: boolean
          id: number
          unidades_activas: string[]
          updated_at: string
        }
        Insert: {
          completar_requiere_guia?: boolean
          completar_requiere_password?: boolean
          id?: number
          unidades_activas?: string[]
          updated_at?: string
        }
        Update: {
          completar_requiere_guia?: boolean
          completar_requiere_password?: boolean
          id?: number
          unidades_activas?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      casaruiz_login_intentos: {
        Row: {
          bloqueado_hasta: string | null
          intentos_fallidos: number
          ultimo_intento: string
          usuario: string
        }
        Insert: {
          bloqueado_hasta?: string | null
          intentos_fallidos?: number
          ultimo_intento?: string
          usuario: string
        }
        Update: {
          bloqueado_hasta?: string | null
          intentos_fallidos?: number
          ultimo_intento?: string
          usuario?: string
        }
        Relationships: []
      }
      casaruiz_pedidos: {
        Row: {
          contacto: string
          created_at: string
          estado: string
          guia_despacho: string | null
          id_pedido: number
          items: Json
          negocio: string
          nota: string | null
          telefono: string
          updated_at: string
        }
        Insert: {
          contacto: string
          created_at?: string
          estado?: string
          guia_despacho?: string | null
          id_pedido?: never
          items: Json
          negocio: string
          nota?: string | null
          telefono: string
          updated_at?: string
        }
        Update: {
          contacto?: string
          created_at?: string
          estado?: string
          guia_despacho?: string | null
          id_pedido?: never
          items?: Json
          negocio?: string
          nota?: string | null
          telefono?: string
          updated_at?: string
        }
        Relationships: []
      }
      casaruiz_campana_productos: {
        Row: {
          created_at: string
          id_campana: number
          id_producto: number
        }
        Insert: {
          created_at?: string
          id_campana: number
          id_producto: number
        }
        Update: {
          created_at?: string
          id_campana?: number
          id_producto?: number
        }
        Relationships: [
          {
            foreignKeyName: "casaruiz_campana_productos_id_campana_fkey"
            columns: ["id_campana"]
            isOneToOne: false
            referencedRelation: "casaruiz_campanas"
            referencedColumns: ["id_campana"]
          },
          {
            foreignKeyName: "casaruiz_campana_productos_id_producto_fkey"
            columns: ["id_producto"]
            isOneToOne: false
            referencedRelation: "casaruiz_productos"
            referencedColumns: ["id_producto"]
          },
        ]
      }
      casaruiz_campanas: {
        Row: {
          activa: boolean
          created_at: string
          fecha_fin: string
          fecha_inicio: string
          id_campana: number
          imagen_url: string | null
          nombre: string
          updated_at: string
        }
        Insert: {
          activa?: boolean
          created_at?: string
          fecha_fin: string
          fecha_inicio: string
          id_campana?: never
          imagen_url?: string | null
          nombre: string
          updated_at?: string
        }
        Update: {
          activa?: boolean
          created_at?: string
          fecha_fin?: string
          fecha_inicio?: string
          id_campana?: never
          imagen_url?: string | null
          nombre?: string
          updated_at?: string
        }
        Relationships: []
      }
      casaruiz_productos: {
        Row: {
          activo: boolean
          categoria: string
          clasificacion: string
          codigo_barra: string
          created_at: string
          id_producto: number
          imagen_zoom: number
          imagenes: string[]
          nombre: string
          peso: string | null
          precio: number
          sku: string
          unidad_venta: string
          updated_at: string
          volumen: string | null
        }
        Insert: {
          activo?: boolean
          categoria: string
          clasificacion: string
          codigo_barra: string
          created_at?: string
          id_producto?: never
          imagen_zoom?: number
          imagenes?: string[]
          nombre: string
          peso?: string | null
          precio: number
          sku: string
          unidad_venta?: string
          updated_at?: string
          volumen?: string | null
        }
        Update: {
          activo?: boolean
          categoria?: string
          clasificacion?: string
          codigo_barra?: string
          created_at?: string
          id_producto?: never
          imagen_zoom?: number
          imagenes?: string[]
          nombre?: string
          peso?: string | null
          precio?: number
          sku?: string
          unidad_venta?: string
          updated_at?: string
          volumen?: string | null
        }
        Relationships: []
      }
      certificacion_instituciones: {
        Row: {
          created_at: string
          id_institucion: number
          logo_url: string
          nombre: string
          orden: number
          parent_cert: number
        }
        Insert: {
          created_at?: string
          id_institucion?: never
          logo_url: string
          nombre: string
          orden?: number
          parent_cert: number
        }
        Update: {
          created_at?: string
          id_institucion?: never
          logo_url?: string
          nombre?: string
          orden?: number
          parent_cert?: number
        }
        Relationships: [
          {
            foreignKeyName: "certificacion_instituciones_parent_cert_fkey"
            columns: ["parent_cert"]
            isOneToOne: false
            referencedRelation: "certificaciones"
            referencedColumns: ["id_cert"]
          },
        ]
      }
      certificaciones: {
        Row: {
          activo: boolean
          created_at: string
          descripcion: string | null
          id_cert: number
          nombre: string
          prefijo: string
          sede: string
          serie_inicial: number
        }
        Insert: {
          activo?: boolean
          created_at?: string
          descripcion?: string | null
          id_cert?: never
          nombre: string
          prefijo: string
          sede?: string
          serie_inicial?: number
        }
        Update: {
          activo?: boolean
          created_at?: string
          descripcion?: string | null
          id_cert?: never
          nombre?: string
          prefijo?: string
          sede?: string
          serie_inicial?: number
        }
        Relationships: []
      }
      certificado_eventos: {
        Row: {
          anio: number
          created_at: string
          fecha_emision: string
          fecha_vigencia: string
          id_evento: number
          parent_certificado: number
          parent_sesion: number | null
          tipo_evento: string
        }
        Insert: {
          anio: number
          created_at?: string
          fecha_emision?: string
          fecha_vigencia: string
          id_evento?: never
          parent_certificado: number
          parent_sesion?: number | null
          tipo_evento: string
        }
        Update: {
          anio?: number
          created_at?: string
          fecha_emision?: string
          fecha_vigencia?: string
          id_evento?: never
          parent_certificado?: number
          parent_sesion?: number | null
          tipo_evento?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificado_eventos_parent_certificado_fkey"
            columns: ["parent_certificado"]
            isOneToOne: false
            referencedRelation: "certificados"
            referencedColumns: ["id_certificado"]
          },
          {
            foreignKeyName: "certificado_eventos_parent_sesion_fkey"
            columns: ["parent_sesion"]
            isOneToOne: false
            referencedRelation: "exam_sesiones"
            referencedColumns: ["id_sesion"]
          },
        ]
      }
      certificados: {
        Row: {
          codigo_validacion: string
          condicion: boolean
          created_at: string
          email: string
          firma_integridad: string | null
          id_certificado: number
          nombre: string
          numero_serie: number
          parent_cert: number
          parent_participante: number | null
          prefijo: string
          sede: string
          tipo_estudiante: string
        }
        Insert: {
          codigo_validacion?: string
          condicion?: boolean
          created_at?: string
          email: string
          firma_integridad?: string | null
          id_certificado?: never
          nombre: string
          numero_serie: number
          parent_cert: number
          parent_participante?: number | null
          prefijo: string
          sede: string
          tipo_estudiante: string
        }
        Update: {
          codigo_validacion?: string
          condicion?: boolean
          created_at?: string
          email?: string
          firma_integridad?: string | null
          id_certificado?: never
          nombre?: string
          numero_serie?: number
          parent_cert?: number
          parent_participante?: number | null
          prefijo?: string
          sede?: string
          tipo_estudiante?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificados_parent_cert_fkey"
            columns: ["parent_cert"]
            isOneToOne: false
            referencedRelation: "certificaciones"
            referencedColumns: ["id_cert"]
          },
          {
            foreignKeyName: "certificados_parent_participante_fkey"
            columns: ["parent_participante"]
            isOneToOne: false
            referencedRelation: "participantes"
            referencedColumns: ["id_participante"]
          },
        ]
      }
      curso_participantes: {
        Row: {
          created_at: string
          email: string
          id_participante: number
          nombre: string
          notas: string | null
          parent_curso: number
        }
        Insert: {
          created_at?: string
          email: string
          id_participante?: never
          nombre: string
          notas?: string | null
          parent_curso: number
        }
        Update: {
          created_at?: string
          email?: string
          id_participante?: never
          nombre?: string
          notas?: string | null
          parent_curso?: number
        }
        Relationships: [
          {
            foreignKeyName: "curso_participantes_parent_curso_fkey"
            columns: ["parent_curso"]
            isOneToOne: false
            referencedRelation: "cursos"
            referencedColumns: ["id_curso"]
          },
        ]
      }
      cursos: {
        Row: {
          activo: boolean
          created_at: string
          descripcion: string | null
          id_curso: number
          parent_plantilla: number | null
          titulo: string
          validado_por_inaciep: boolean
        }
        Insert: {
          activo?: boolean
          created_at?: string
          descripcion?: string | null
          id_curso?: never
          parent_plantilla?: number | null
          titulo: string
          validado_por_inaciep?: boolean
        }
        Update: {
          activo?: boolean
          created_at?: string
          descripcion?: string | null
          id_curso?: never
          parent_plantilla?: number | null
          titulo?: string
          validado_por_inaciep?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "cursos_parent_plantilla_fkey"
            columns: ["parent_plantilla"]
            isOneToOne: false
            referencedRelation: "plantillas_diploma"
            referencedColumns: ["id_plantilla"]
          },
        ]
      }
      diplomas: {
        Row: {
          codigo_diploma: string
          codigo_validacion: string | null
          emitido_en: string
          firma_integridad: string | null
          id_diploma: number
          nombre_impreso: string
          parent_curso: number
          parent_curso_part: number
          titulo_curso_impreso: string
        }
        Insert: {
          codigo_diploma?: string
          codigo_validacion?: string | null
          emitido_en?: string
          firma_integridad?: string | null
          id_diploma?: never
          nombre_impreso: string
          parent_curso: number
          parent_curso_part: number
          titulo_curso_impreso: string
        }
        Update: {
          codigo_diploma?: string
          codigo_validacion?: string | null
          emitido_en?: string
          firma_integridad?: string | null
          id_diploma?: never
          nombre_impreso?: string
          parent_curso?: number
          parent_curso_part?: number
          titulo_curso_impreso?: string
        }
        Relationships: [
          {
            foreignKeyName: "diplomas_parent_curso_fkey"
            columns: ["parent_curso"]
            isOneToOne: false
            referencedRelation: "cursos"
            referencedColumns: ["id_curso"]
          },
          {
            foreignKeyName: "diplomas_parent_curso_part_fkey"
            columns: ["parent_curso_part"]
            isOneToOne: true
            referencedRelation: "curso_participantes"
            referencedColumns: ["id_participante"]
          },
        ]
      }
      encuesta_preguntas: {
        Row: {
          activa: boolean
          created_at: string
          escala_max: number | null
          id_pregunta: number
          imagen_url: string | null
          opciones: Json | null
          orden: number
          parent_encuesta: number
          requerida: boolean
          texto: string
          tipo: string
        }
        Insert: {
          activa?: boolean
          created_at?: string
          escala_max?: number | null
          id_pregunta?: never
          imagen_url?: string | null
          opciones?: Json | null
          orden?: number
          parent_encuesta: number
          requerida?: boolean
          texto: string
          tipo: string
        }
        Update: {
          activa?: boolean
          created_at?: string
          escala_max?: number | null
          id_pregunta?: never
          imagen_url?: string | null
          opciones?: Json | null
          orden?: number
          parent_encuesta?: number
          requerida?: boolean
          texto?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "encuesta_preguntas_parent_encuesta_fkey"
            columns: ["parent_encuesta"]
            isOneToOne: false
            referencedRelation: "encuestas"
            referencedColumns: ["id_encuesta"]
          },
        ]
      }
      encuesta_respuestas: {
        Row: {
          created_at: string
          id_respuesta: number
          parent_pregunta: number
          parent_sesion: number
          respuesta_escala: number | null
          respuesta_imagen_url: string | null
          respuesta_opcion: string | null
          respuesta_texto: string | null
        }
        Insert: {
          created_at?: string
          id_respuesta?: never
          parent_pregunta: number
          parent_sesion: number
          respuesta_escala?: number | null
          respuesta_imagen_url?: string | null
          respuesta_opcion?: string | null
          respuesta_texto?: string | null
        }
        Update: {
          created_at?: string
          id_respuesta?: never
          parent_pregunta?: number
          parent_sesion?: number
          respuesta_escala?: number | null
          respuesta_imagen_url?: string | null
          respuesta_opcion?: string | null
          respuesta_texto?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "encuesta_respuestas_parent_pregunta_fkey"
            columns: ["parent_pregunta"]
            isOneToOne: false
            referencedRelation: "encuesta_preguntas"
            referencedColumns: ["id_pregunta"]
          },
          {
            foreignKeyName: "encuesta_respuestas_parent_sesion_fkey"
            columns: ["parent_sesion"]
            isOneToOne: false
            referencedRelation: "encuesta_sesiones"
            referencedColumns: ["id_sesion"]
          },
        ]
      }
      encuesta_sesiones: {
        Row: {
          completado_en: string | null
          created_at: string
          id_sesion: number
          iniciado_en: string
          parent_encuesta: number
        }
        Insert: {
          completado_en?: string | null
          created_at?: string
          id_sesion?: never
          iniciado_en?: string
          parent_encuesta: number
        }
        Update: {
          completado_en?: string | null
          created_at?: string
          id_sesion?: never
          iniciado_en?: string
          parent_encuesta?: number
        }
        Relationships: [
          {
            foreignKeyName: "encuesta_sesiones_parent_encuesta_fkey"
            columns: ["parent_encuesta"]
            isOneToOne: false
            referencedRelation: "encuestas"
            referencedColumns: ["id_encuesta"]
          },
        ]
      }
      encuestas: {
        Row: {
          activa: boolean
          created_at: string
          descripcion: string | null
          fecha_fin: string | null
          fecha_inicio: string | null
          id_encuesta: number
          mensaje_fin: string | null
          slug: string
          titulo: string
        }
        Insert: {
          activa?: boolean
          created_at?: string
          descripcion?: string | null
          fecha_fin?: string | null
          fecha_inicio?: string | null
          id_encuesta?: never
          mensaje_fin?: string | null
          slug: string
          titulo: string
        }
        Update: {
          activa?: boolean
          created_at?: string
          descripcion?: string | null
          fecha_fin?: string | null
          fecha_inicio?: string | null
          id_encuesta?: never
          mensaje_fin?: string | null
          slug?: string
          titulo?: string
        }
        Relationships: []
      }
      exam_items: {
        Row: {
          created_at: string
          id_exam_item: number
          parent_exam: number
          parent_item: number
        }
        Insert: {
          created_at?: string
          id_exam_item?: never
          parent_exam: number
          parent_item: number
        }
        Update: {
          created_at?: string
          id_exam_item?: never
          parent_exam?: number
          parent_item?: number
        }
        Relationships: [
          {
            foreignKeyName: "exam_items_parent_exam_fkey"
            columns: ["parent_exam"]
            isOneToOne: false
            referencedRelation: "examenes"
            referencedColumns: ["id_exam"]
          },
          {
            foreignKeyName: "exam_items_parent_item_fkey"
            columns: ["parent_item"]
            isOneToOne: false
            referencedRelation: "banco_items"
            referencedColumns: ["id_item"]
          },
        ]
      }
      exam_respuestas: {
        Row: {
          created_at: string
          es_correcta: boolean | null
          id_respuesta: number
          parent_pregunta: number
          parent_sesion: number
          respuesta: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          es_correcta?: boolean | null
          id_respuesta?: never
          parent_pregunta: number
          parent_sesion: number
          respuesta?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          es_correcta?: boolean | null
          id_respuesta?: never
          parent_pregunta?: number
          parent_sesion?: number
          respuesta?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_respuestas_parent_pregunta_fkey"
            columns: ["parent_pregunta"]
            isOneToOne: false
            referencedRelation: "banco_items"
            referencedColumns: ["id_item"]
          },
          {
            foreignKeyName: "exam_respuestas_parent_sesion_fkey"
            columns: ["parent_sesion"]
            isOneToOne: false
            referencedRelation: "exam_sesiones"
            referencedColumns: ["id_sesion"]
          },
        ]
      }
      exam_sesiones: {
        Row: {
          aprobado: boolean | null
          completado: boolean
          created_at: string
          email_cli: string
          email_enviado: boolean
          email_enviado_en: string | null
          email_visto_count: number
          email_visto_en: string | null
          id_sesion: number
          iniciado_en: string | null
          parent_exam: number
          parent_part: number | null
          password_exam: string
          pregunta_actual: number
          preguntas_json: Json | null
          puntaje: number | null
          resultado_notificado: boolean
          terminado_en: string | null
          tipo_estudiante: string
        }
        Insert: {
          aprobado?: boolean | null
          completado?: boolean
          created_at?: string
          email_cli: string
          email_enviado?: boolean
          email_enviado_en?: string | null
          email_visto_count?: number
          email_visto_en?: string | null
          id_sesion?: never
          iniciado_en?: string | null
          parent_exam: number
          parent_part?: number | null
          password_exam: string
          pregunta_actual?: number
          preguntas_json?: Json | null
          puntaje?: number | null
          resultado_notificado?: boolean
          terminado_en?: string | null
          tipo_estudiante?: string
        }
        Update: {
          aprobado?: boolean | null
          completado?: boolean
          created_at?: string
          email_cli?: string
          email_enviado?: boolean
          email_enviado_en?: string | null
          email_visto_count?: number
          email_visto_en?: string | null
          id_sesion?: never
          iniciado_en?: string | null
          parent_exam?: number
          parent_part?: number | null
          password_exam?: string
          pregunta_actual?: number
          preguntas_json?: Json | null
          puntaje?: number | null
          resultado_notificado?: boolean
          terminado_en?: string | null
          tipo_estudiante?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_sesiones_parent_exam_fkey"
            columns: ["parent_exam"]
            isOneToOne: false
            referencedRelation: "examenes"
            referencedColumns: ["id_exam"]
          },
          {
            foreignKeyName: "exam_sesiones_parent_part_fkey"
            columns: ["parent_part"]
            isOneToOne: false
            referencedRelation: "participantes"
            referencedColumns: ["id_participante"]
          },
        ]
      }
      examenes: {
        Row: {
          activo: boolean
          auto_calificacion: boolean
          cert_descripcion: string | null
          cert_fecha_emision: string | null
          cert_fecha_vigencia: string | null
          created_at: string
          fecha_fin: string
          fecha_inicio: string
          id_exam: number
          imagen_url: string | null
          intentos_max: number
          modo_prueba: boolean
          msg_fin: string | null
          msg_inicio: string | null
          num_preguntas: number
          orden_preguntas: string
          parent_banco: number
          parent_cert: number
          puntaje_min: number
          tiempo_total_min: number
          titulo: string
          token_prueba: string | null
        }
        Insert: {
          activo?: boolean
          auto_calificacion?: boolean
          cert_descripcion?: string | null
          cert_fecha_emision?: string | null
          cert_fecha_vigencia?: string | null
          created_at?: string
          fecha_fin: string
          fecha_inicio: string
          id_exam?: never
          imagen_url?: string | null
          intentos_max?: number
          modo_prueba?: boolean
          msg_fin?: string | null
          msg_inicio?: string | null
          num_preguntas?: number
          orden_preguntas?: string
          parent_banco: number
          parent_cert: number
          puntaje_min?: number
          tiempo_total_min?: number
          titulo: string
          token_prueba?: string | null
        }
        Update: {
          activo?: boolean
          auto_calificacion?: boolean
          cert_descripcion?: string | null
          cert_fecha_emision?: string | null
          cert_fecha_vigencia?: string | null
          created_at?: string
          fecha_fin?: string
          fecha_inicio?: string
          id_exam?: never
          imagen_url?: string | null
          intentos_max?: number
          modo_prueba?: boolean
          msg_fin?: string | null
          msg_inicio?: string | null
          num_preguntas?: number
          orden_preguntas?: string
          parent_banco?: number
          parent_cert?: number
          puntaje_min?: number
          tiempo_total_min?: number
          titulo?: string
          token_prueba?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "examenes_parent_banco_fkey"
            columns: ["parent_banco"]
            isOneToOne: false
            referencedRelation: "bancos_preguntas"
            referencedColumns: ["id_banco"]
          },
          {
            foreignKeyName: "examenes_parent_cert_fkey"
            columns: ["parent_cert"]
            isOneToOne: false
            referencedRelation: "certificaciones"
            referencedColumns: ["id_cert"]
          },
        ]
      }
      participantes: {
        Row: {
          created_at: string
          email: string
          fecha_pago: string | null
          forma_pago: string | null
          id_participante: number
          monto: number | null
          nombre: string
          notas: string | null
          parent_exam: number
          stat_pag: string
          tipo_estudiante: string
        }
        Insert: {
          created_at?: string
          email: string
          fecha_pago?: string | null
          forma_pago?: string | null
          id_participante?: never
          monto?: number | null
          nombre: string
          notas?: string | null
          parent_exam: number
          stat_pag?: string
          tipo_estudiante?: string
        }
        Update: {
          created_at?: string
          email?: string
          fecha_pago?: string | null
          forma_pago?: string | null
          id_participante?: never
          monto?: number | null
          nombre?: string
          notas?: string | null
          parent_exam?: number
          stat_pag?: string
          tipo_estudiante?: string
        }
        Relationships: [
          {
            foreignKeyName: "participantes_parent_exam_fkey"
            columns: ["parent_exam"]
            isOneToOne: false
            referencedRelation: "examenes"
            referencedColumns: ["id_exam"]
          },
        ]
      }
      plantillas_diploma: {
        Row: {
          alto_pt: number
          ancho_pt: number
          caja_fecha: Json | null
          caja_nombre: Json | null
          caja_qr: Json | null
          caja_titulo: Json | null
          cajas_texto: Json
          created_at: string
          fuente: string
          fuente_custom_nombre: string | null
          fuente_custom_url: string | null
          id_plantilla: number
          nombre: string
          pdf_url: string
        }
        Insert: {
          alto_pt: number
          ancho_pt: number
          caja_fecha?: Json | null
          caja_nombre?: Json | null
          caja_qr?: Json | null
          caja_titulo?: Json | null
          cajas_texto?: Json
          created_at?: string
          fuente?: string
          fuente_custom_nombre?: string | null
          fuente_custom_url?: string | null
          id_plantilla?: never
          nombre: string
          pdf_url: string
        }
        Update: {
          alto_pt?: number
          ancho_pt?: number
          caja_fecha?: Json | null
          caja_nombre?: Json | null
          caja_qr?: Json | null
          caja_titulo?: Json | null
          cajas_texto?: Json
          created_at?: string
          fuente?: string
          fuente_custom_nombre?: string | null
          fuente_custom_url?: string | null
          id_plantilla?: never
          nombre?: string
          pdf_url?: string
        }
        Relationships: []
      }
      validacion_otp: {
        Row: {
          codigo: string
          created_at: string
          email: string
          expira_en: string
          id_otp: number
          intentos: number
          usado: boolean
        }
        Insert: {
          codigo: string
          created_at?: string
          email: string
          expira_en: string
          id_otp?: never
          intentos?: number
          usado?: boolean
        }
        Update: {
          codigo?: string
          created_at?: string
          email?: string
          expira_en?: string
          id_otp?: never
          intentos?: number
          usado?: boolean
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
