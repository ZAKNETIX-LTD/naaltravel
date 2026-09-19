import type { PassengerType } from '../types/flight'

function ageAtDate(dob: string, onDate: string) {
  const birth = new Date(`${dob}T12:00:00`)
  const ref = new Date(`${onDate}T12:00:00`)
  if (Number.isNaN(birth.getTime()) || Number.isNaN(ref.getTime())) return -1
  let years = ref.getFullYear() - birth.getFullYear()
  const monthDiff = ref.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && ref.getDate() < birth.getDate())) years -= 1
  return years
}

export function validateDobForTravel(dob: string, departureDate: string, type: PassengerType) {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return 'Enter a valid date of birth'
  const today = new Date()
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  if (dob > todayIso) return 'Date of birth cannot be in the future'
  const depart = departureDate?.slice(0, 10) || todayIso
  if (dob > depart) return 'Date of birth must be before the departure date'
  const age = ageAtDate(dob, depart)
  if (type === 'infant' && age >= 2) return 'Infant must be under 2 on the departure date'
  if (type === 'child' && (age < 2 || age >= 12)) return 'Child must be aged 2–11 on the departure date'
  if (type === 'adult' && age < 12) return 'Adult must be at least 12 on the departure date'
  return null
}
