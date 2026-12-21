# Correo del código de acceso

Lukas entra sin contraseña: la API manda un código de 6 dígitos al correo (ADR 0003). En
desarrollo el código sale en la consola. En staging y producción hay dos proveedores detrás del
puerto `Mailer` (`apps/api/src/modules/auth/`), y la API elige así:

1. **SMTP** (`smtp.ts`) si hay `SMTP_USER` y `SMTP_PASSWORD`. Con una cuenta de Gmail y una
   contraseña de aplicación es gratis (unos 500 correos al día) y **entrega a cualquier correo sin
   comprar dominio**. Es la opción recomendada mientras no haya dominio.
2. **Resend** (`mailer.ts`) si hay `RESEND_API_KEY`. Sin dominio propio solo entrega al correo del
   dueño de la cuenta de Resend.
3. Si no hay ninguno, la API se niega a enviar códigos y nadie puede entrar.

`GET /health` dice cuál está activo en el campo `mail` (`smtp`, `resend`, `none` o `console`),
sin mostrar llaves.

## Encenderlo con Gmail (gratis, a cualquier correo)

1. En la cuenta de Google que enviará los códigos (puede ser una nueva solo para Lukas), activa la
   **verificación en dos pasos**: https://myaccount.google.com/signinoptions/two-step-verification
2. Crea una **contraseña de aplicación** en https://myaccount.google.com/apppasswords con el nombre
   `Lukas`. Google muestra 16 letras en grupos de 4; cópialas tal cual (los espacios se quitan
   solos). No la pegues en ningún chat ni archivo.
3. En GitHub, **Settings → Secrets and variables → Actions**:
   - pestaña **Secrets**: `SMTP_PASSWORD` con la contraseña de aplicación;
   - pestaña **Variables**: `SMTP_USER` con la dirección de Gmail completa.
4. Vuelve a desplegar staging (**Actions → Deploy → Run workflow → staging**) o espera al próximo
   merge a `main`. El despliegue guarda la contraseña como secreto del Worker.
5. Abre `https://lukas-api-staging.<subdominio>.workers.dev/health`: debe decir `"mail":"smtp"`.
   Entra a la web de staging con cualquier correo y el código llega desde esa cuenta de Gmail.

Producción toma los mismos valores la próxima vez que se despliegue a mano.

## Encenderlo con Resend

1. Crear una cuenta gratis en https://resend.com (3 000 correos al mes, 100 al día).
2. **API Keys → Create API key** con permiso _Sending access_.
3. Subirla a la API, sin pegarla en ningún chat ni archivo:

   ```sh
   cd apps/api
   npx wrangler secret put RESEND_API_KEY --env staging
   npx wrangler secret put RESEND_API_KEY --env production
   ```

4. Probar: entrar a la web de staging con el correo con el que se creó la cuenta de Resend.

## Sin dominio y con dominio

- **Sin dominio propio** el remitente es `Lukas <onboarding@resend.dev>` y Resend **solo entrega
  al correo del dueño de la cuenta**. Sirve para probar staging, no para la beta.
- **Con dominio** (FIN-501, tiene costo y requiere aprobación): en Resend, **Domains → Add
  domain**, agregar en Cloudflare DNS los registros que pide (SPF, DKIM y, si se quiere, DMARC) y,
  cuando quede verificado, crear en GitHub la variable de repositorio `MAIL_FROM`, por ejemplo
  `Lukas <acceso@tudominio.co>`. El despliegue la pasa a la API; no hay que publicar otra versión.

## Qué no hace

- No registra el destinatario, el código ni la contraseña en los logs. Si Resend falla queda el
  estado HTTP; si SMTP falla, el paso (`AUTH`, `RCPT TO`…) y el código de respuesta.
- Si Gmail responde `535` en `AUTH`, la contraseña de aplicación está mal o se revocó: crea otra.
- No manda correos de marketing: solo el código.
