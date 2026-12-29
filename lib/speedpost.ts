export type SpeedPostZone = 'local' | 'within_circle' | 'national' | 'far'

export interface SpeedPostEstimate {
  shippingCost: number
  totalWeightGrams: number
  zone: SpeedPostZone
  estimatedDays: string
}

/**
 * Determine a rough India Post Speed Post distance zone from 6-digit Indian pincodes.
 * - First 3 digits match -> local / same sorting hub
 * - First 2 digits match -> within state / postal circle
 * - First 1 digit matches  -> nearby region
 * - Otherwise            -> national / far
 */
export function getSpeedPostZone(originPincode: string, destinationPincode: string): SpeedPostZone {
  const origin = (originPincode || '').replace(/\D/g, '')
  const dest = (destinationPincode || '').replace(/\D/g, '')

  if (origin.length !== 6 || dest.length !== 6) {
    return 'national'
  }
  if (origin.slice(0, 3) === dest.slice(0, 3)) {
    return 'local'
  }
  if (origin.slice(0, 2) === dest.slice(0, 2)) {
    return 'within_circle'
  }
  if (origin.slice(0, 1) === dest.slice(0, 1)) {
    return 'national'
  }
  return 'far'
}

/**
 * Calculate estimated India Post Speed Post tariff (INR, incl. 18% GST).
 * Based on published Speed Post weight slabs:
 *   <= 50g, 51–200g, 201–500g, then each additional 500g (or part thereof).
 */
export function calculateSpeedPostRate(
  totalWeightGrams: number,
  destinationPincode: string,
  originPincode: string = process.env.CLIENT_ORIGIN_PINCODE || ''
): SpeedPostEstimate {
  const safeWeight = Math.max(50, Math.round(totalWeightGrams || 200))
  const zone = getSpeedPostZone(originPincode, destinationPincode)

  let baseRate = 0

  if (zone === 'local') {
    if (safeWeight <= 50) baseRate = 15
    else if (safeWeight <= 200) baseRate = 25
    else if (safeWeight <= 500) baseRate = 30
    else baseRate = 30 + Math.ceil((safeWeight - 500) / 500) * 10
  } else if (zone === 'within_circle') {
    if (safeWeight <= 50) baseRate = 35
    else if (safeWeight <= 200) baseRate = 35
    else if (safeWeight <= 500) baseRate = 50
    else baseRate = 50 + Math.ceil((safeWeight - 500) / 500) * 15
  } else if (zone === 'national') {
    if (safeWeight <= 50) baseRate = 35
    else if (safeWeight <= 200) baseRate = 40
    else if (safeWeight <= 500) baseRate = 60
    else baseRate = 60 + Math.ceil((safeWeight - 500) / 500) * 30
  } else {
    // far / cross-country
    if (safeWeight <= 50) baseRate = 35
    else if (safeWeight <= 200) baseRate = 70
    else if (safeWeight <= 500) baseRate = 90
    else baseRate = 90 + Math.ceil((safeWeight - 500) / 500) * 50
  }

  // Apply 18% GST and round to nearest rupee
  const shippingCost = Math.round(baseRate * 1.18)

  const estimatedDaysMap: Record<SpeedPostZone, string> = {
    local: '2–3 business days',
    within_circle: '3–4 business days',
    national: '4–6 business days',
    far: '5–8 business days',
  }

  return {
    shippingCost,
    totalWeightGrams: safeWeight,
    zone,
    estimatedDays: estimatedDaysMap[zone],
  }
}
