import type { UmrahPackage } from '../types/umrah'
import type { DeskUmrahPackage } from './types'

export function deskPackageToPublic(pack: DeskUmrahPackage): UmrahPackage {
  return {
    id: pack.id,
    name: pack.title,
    kind: pack.description || pack.location,
    nights: pack.nights as UmrahPackage['nights'],
    makkahNights: pack.makkahNights,
    madinahNights: pack.madinahNights,
    stars: pack.stars as UmrahPackage['stars'],
    origins: pack.origins,
    basePrice: pack.price,
    image: pack.image,
    includes: pack.includes,
  }
}
