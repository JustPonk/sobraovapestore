/**
 * Premios por compras acumuladas. Cada S/ 500 es una vuelta y luego vuelve a
 * empezar. Los entrega la base de datos (sync_loyalty_rewards, migración 54 del
 * sistema): si cambian los montos, hay que cambiarlos en los dos lados.
 */
export const LAP_AMOUNT = 500

export type RewardTier = 'envio' | 'cupon' | 'sorpresa'
export const REWARDS: Array<{ tier: RewardTier; amount: number; label: string }> = [
	{ tier: 'envio', amount: 200, label: 'Envío gratis' },
	{ tier: 'cupon', amount: 300, label: 'Cupón S/\u00a010' },
	{ tier: 'sorpresa', amount: 500, label: 'Sorpresa' },
]

/** Un premio ganado, tal como lo ve su dueño en «Mis compras». */
export type EarnedReward = {
	id: string
	lap: number
	tier: RewardTier
	code: string | null
	status: 'disponible' | 'usado' | 'pendiente' | 'entregado'
}

export function lapProgress(spent: number): { lap: number; amount: number } {
	// En céntimos, para que 499.999… no cuente como una vuelta menos.
	const cents = Math.max(0, Math.round(spent * 100))
	const lap = Math.floor(cents / (LAP_AMOUNT * 100))
	return { lap, amount: (cents - lap * LAP_AMOUNT * 100) / 100 }
}
