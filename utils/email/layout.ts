/**
 * Plantilla HTML común de los correos de Sobrao (misma en la tienda y el panel).
 * Tablas y estilos en línea: es lo que respetan Gmail, Outlook y los clientes móviles.
 */

export const STORE_URL = 'https://sobraostore.com'
export const LOGO_URL = `${STORE_URL}/email-logo.png`
export const WHATSAPP_URL = 'https://wa.me/51960714471'
const BRAND_COLOR = '#1f2a9b'

export function escapeHtml(value: string | number | null | undefined): string {
	return String(value ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;')
}

export interface EmailLayoutInput {
	/** Texto corto que se ve junto al asunto en la bandeja. */
	preheader: string
	title: string
	/** HTML ya escapado del cuerpo. */
	body: string
	cta?: { label: string; url: string }
	/** Nota pequeña al pie (HTML ya escapado). */
	footnote?: string
}

export function renderEmail({ preheader, title, body, cta, footnote }: EmailLayoutInput): string {
	const button = cta
		? `<tr><td style="padding:8px 32px 8px">
				<a href="${escapeHtml(cta.url)}" style="display:inline-block;background:${BRAND_COLOR};color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:13px 26px;border-radius:10px">${escapeHtml(cta.label)}</a>
			</td></tr>`
		: ''
	return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f3fb;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f3fb;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
	<tr><td align="center" style="padding:24px 12px">
		<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;font-family:Arial,Helvetica,sans-serif">
			<tr><td align="center" style="background:${BRAND_COLOR};padding:22px 24px">
				<a href="${STORE_URL}"><img src="${LOGO_URL}" width="180" height="55" alt="Sobrao" style="display:block;border:0;width:180px;height:auto"></a>
			</td></tr>
			<tr><td style="padding:28px 32px 8px">
				<h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#0f172a">${escapeHtml(title)}</h1>
				<div style="font-size:15px;line-height:1.6;color:#334155">${body}</div>
			</td></tr>
			${button}
			<tr><td style="padding:16px 32px 28px;font-size:13px;line-height:1.5;color:#64748b">
				${footnote ? `<p style="margin:0 0 10px">${footnote}</p>` : ''}
				<p style="margin:0">¿Dudas? Escríbenos por <a href="${WHATSAPP_URL}" style="color:${BRAND_COLOR}">WhatsApp</a> o responde a este correo.</p>
			</td></tr>
		</table>
		<p style="margin:16px 0 0;font-size:12px;color:#94a3b8">Sobrao Vape Store · <a href="${STORE_URL}" style="color:#94a3b8">sobraostore.com</a></p>
	</td></tr>
</table>
</body>
</html>`
}
