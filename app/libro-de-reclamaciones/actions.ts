'use server'

import { getBusinessIdentity } from '@/utils/business'
import { complaintCode, parseComplaint, type ComplaintErrors, type ComplaintInput } from '@/utils/complaints'
import { sendComplaintEmails } from '@/utils/email/complaintEmails'
import { sendStaffPush } from '@/utils/push/orderPush'
import { createAdminClient } from '@/utils/supabase/admin'

const MAX_PER_EMAIL_DAY = 5
const MAX_PER_HOUR = 60
const HOUR_MS = 60 * 60 * 1000

export type ComplaintResult =
	| { ok: true; code: string; date: string; emailed: boolean; data: ComplaintInput }
	| { ok: false; message: string; errors?: ComplaintErrors }

export async function submitComplaint(form: FormData): Promise<ComplaintResult> {
	const failed = { ok: false as const, message: 'No pudimos registrar tu hoja. Inténtalo de nuevo o escríbenos a admin@sobraostore.com.' }
	// Campo invisible: una persona no lo ve; los programas que llenan formularios, sí.
	if (String(form.get('website') ?? '')) return failed

	const parsed = parseComplaint(form)
	if ('errors' in parsed) return { ok: false, message: 'Revisa los campos marcados.', errors: parsed.errors }
	const input = parsed.data

	const admin = createAdminClient()
	const [byEmail, lastHour] = await Promise.all([
		admin.from('complaints').select('id', { count: 'exact', head: true }).eq('email', input.email).gte('created_at', new Date(Date.now() - 24 * HOUR_MS).toISOString()),
		admin.from('complaints').select('id', { count: 'exact', head: true }).gte('created_at', new Date(Date.now() - HOUR_MS).toISOString()),
	])
	if (byEmail.error || lastHour.error) return failed
	if ((byEmail.count ?? 0) >= MAX_PER_EMAIL_DAY || (lastHour.count ?? 0) >= MAX_PER_HOUR) {
		return { ok: false, message: 'Recibimos muchas hojas seguidas. Espera un momento o escríbenos a admin@sobraostore.com.' }
	}

	const { data, error } = await admin.from('complaints').insert(input).select('number, created_at').single()
	if (error || !data) {
		console.error('[submitComplaint] no se pudo guardar:', error?.message)
		return failed
	}

	const code = complaintCode(Number(data.number), data.created_at)
	const date = new Date(data.created_at).toLocaleString('es-PE', { timeZone: 'America/Lima', dateStyle: 'long', timeStyle: 'short' })
	// La hoja ya quedó guardada: un fallo al avisar no debe mostrarse como error.
	const [emailed] = await Promise.all([
		getBusinessIdentity().then((business) => sendComplaintEmails(code, date, input, business)).catch(() => false),
		sendStaffPush({ title: `Nuevo ${input.kind === 'reclamo' ? 'reclamo' : 'aviso de queja'}`, body: `${code}. Responde en 15 días hábiles.`, tag: code, url: '/reclamos' }, 24 * 60 * 60).catch(() => undefined),
	])
	return { ok: true, code, date, emailed, data: input }
}
