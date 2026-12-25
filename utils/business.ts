import 'server-only'

import { createAdminClient } from '@/utils/supabase/admin'

export interface BusinessIdentity {
	name: string
	ruc: string
	address: string
}

/** Datos de la empresa, los mismos que usan las boletas (Ajustes del sistema). */
export async function getBusinessIdentity(): Promise<BusinessIdentity> {
	const { data, error } = await createAdminClient()
		.from('settings')
		.select('key, value')
		.in('key', ['sunat_razon_social', 'sunat_ruc', 'sunat_address'])
	if (error) throw new Error(`No se pudieron leer los datos de la empresa: ${error.message}`)
	const values = new Map((data ?? []).map((row) => [row.key as string, typeof row.value === 'string' ? row.value.trim() : '']))
	return {
		name: values.get('sunat_razon_social') || 'Sobrao Vape Store SAC',
		ruc: values.get('sunat_ruc') || '',
		address: values.get('sunat_address') || 'San Miguel, Lima, Perú',
	}
}
