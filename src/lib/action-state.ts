/** Resultado estándar de una Server Action pensada para useActionState + <AccionBoton>. */
export type ActionState = { success: boolean; message: string | null };

/**
 * Resultado estándar para forms de crear/editar (certificaciones, bancos,
 * preguntas, exámenes, participantes...). `error` se mantiene como el campo
 * histórico para no romper el mensaje inline en rojo que ya mostraban estos
 * forms; `success`/`message`/`redirectTo` son lo que consume useFormToast
 * para el toast global + la navegación tras guardar (la Server Action ya no
 * hace redirect() ella misma, porque eso corta el viaje de vuelta del
 * mensaje de éxito al cliente).
 */
export type FormActionState = {
  error: string | null;
  success?: boolean;
  message?: string | null;
  redirectTo?: string;
};
